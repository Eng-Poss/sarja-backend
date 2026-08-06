import { BadRequestException,ConflictException,Injectable, UnauthorizedException} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from 'src/prisma/prisma.service';
import { RegisterDto } from './dto/Register.dto';
import { LoginDto } from './dto/Login.dto';
import { JwtService } from '@nestjs/jwt';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { WhatsappService } from 'src/whatsapp/whatsapp.service';
import { randomInt } from 'crypto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyResetCodeDto } from './dto/verify-reset-code.dto';




@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
        private readonly whatsappService: WhatsappService,
    ){}
    

    async register(dto: RegisterDto) {
        if(dto.email){
            const existingEmail = await this.prisma.user.findUnique({
                where: {
                    email: dto.email,
                },
            })
                if (existingEmail){
                    throw new ConflictException({
                        code: ErrorCode.EMAIL_ALREADY_EXISTS,
                        message: 'Email already exists',
                    });
                }
            }

            const existingPhone = await this.prisma.user.findUnique({
                where: {
                    phone: dto.phone,
                },
            })
                if (existingPhone){
                    throw new ConflictException({
                        code : ErrorCode.PHONE_NUMBER_ALREADY_EXISTS,
                        message: 'Phone number already exists',
                    });
                }

                const hashedPassword = await bcrypt.hash(dto.password, 10);

                const user = await this.prisma.user.create({

                    data: {
                        firstName: dto.firstName,
                        middleName: dto.middleName,
                        lastName: dto.lastName,
                        phone: dto.phone,
                        location: dto.location,
                        email: dto.email,
                        password: hashedPassword,
                    },
                });
                const {password , ...safeUser } = user;
            return{
                message:'User registered successfully',
                data :{
                    user: safeUser,
                }
            };
            }
        
    
    async login(dto: LoginDto) {
        
        const user = await this.prisma.user.findUnique({
            where: {
                phone: dto.phone,
                },
        });

        if (!user) {
            throw new UnauthorizedException({
                code : ErrorCode.INVALID_CREDENTIALS,
                message : 'Invalid credentials'
            });

        }

        const passwordMatch = await bcrypt.compare(dto.password, user.password);

        if (!passwordMatch) {
            throw new UnauthorizedException({
                code : ErrorCode.INVALID_CREDENTIALS,
                message : 'Invalid credentials'
            });
        }

        const payload = { sub: user.id, phone: user.phone , role: user.role };

        const accessToken =await this.jwtService.signAsync(payload);

        const{ password, ...safeUser} = user;

        let dashboard: { total: number; pending: number; approved: number; featured: number; archived: number } | null = null;

        if(user.role === 'admin'){
            const counts = await this.prisma.listing.groupBy({
                by:['status'],
                _count: {status:true}
            })

            const featuredCount = await this.prisma.listing.count({
                where: { isFeatured: true },
            });
            const state = {
                total: 0,
                pending: 0,
                approved: 0,
                featured: featuredCount,
                archived: 0,
            }

            counts.forEach((item)=>{
                    if(item.status === 'pending') state.pending = item._count.status;
                    else if (item.status === 'approved') state.approved = item._count.status;
                    else if (item.status === 'archived') state.archived = item._count.status;

                    state.total +=item._count.status;
            });
            dashboard = state;
        }
        return {
            message: 'Login successful',
            data:{
                user: safeUser,
                accessToken,
                ...(dashboard && { dashboardStats: dashboard }),
            }    
        };
    }
    
    async forgotPassword(dto: ForgotPasswordDto) {
        // 1. البحث عن المستخدم
        const user = await this.prisma.user.findUnique({
            where: { phone: dto.phone },
        });
    
        // رسالة موحدة للأمان (حتى لو الرقم غير موجود)
        const mockResponse = {
            message: 'If the phone exists, a verification code has been sent',
            data: process.env.NODE_ENV === 'development' ? { devCode: '123456' } : {},
        };

        if (!user) {
            return mockResponse;
        }
    
        // 🔥 البديل الذكي للـ Rate Limiting:
        // التحقق مما إذا كان هناك كود غير مُستخدم تم إنشاؤه خلال آخر 5 دقائق
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const recentOtp = await this.prisma.passwordResetOtp.findFirst({
            where: {
                phone: dto.phone,
                createdAt: { gte: fiveMinutesAgo },
                verified: false,
            },
        });

        if (recentOtp) {
            throw new BadRequestException('يرجى الانتظار 5 دقائق قبل طلب كود جديد');
        }
    
        // 2. توليد الكود ووقت الانتهاء (10 دقائق)
        const code = randomInt(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    
        // 3. حفظ الكود في قاعدة البيانات
        await this.prisma.passwordResetOtp.create({
            data: {
                phone: dto.phone,
                code,
                expiresAt,
            },
        });
    
        // 4. إرسال الكود عبر الواتساب
        await this.whatsappService.sendMessage(
            dto.phone,
            `رمز إعادة تعيين كلمة المرور هو: ${code}\nهذا الرمز صالح لمدة 10 دقائق فقط.`,
        );
    
        // 5. إرجاع الرد (مع إخفاء الكود في الإنتاج)
        return {
            message: 'Verification code generated',
            data: process.env.NODE_ENV === 'development' ? { devCode: code } : {},
        };
    }

        
        async verifyResetCode(dto: VerifyResetCodeDto) {
            const record = await this.prisma.passwordResetOtp.findFirst({
            where: {
                phone: dto.phone,
                code: dto.code,
                verified: false,
            },
            orderBy: { createdAt: 'desc' },
            });
        
            if (!record) {
            throw new BadRequestException('Invalid verification code');
            }
        
            if (record.expiresAt < new Date()) {
            throw new BadRequestException('Verification code has expired');
            }
        
            await this.prisma.passwordResetOtp.update({
            where: { id: record.id },
            data: { verified: true },
            });
        
            return {
            message: 'Code verified successfully',
            data: {},
            };
        }
        
        async resetPassword(dto: ResetPasswordDto) {
            const record = await this.prisma.passwordResetOtp.findFirst({
            where: {
                phone: dto.phone,
                verified: true,
                expiresAt: { gt: new Date() },
            },
            orderBy: { createdAt: 'desc' },
            });
        
            if (!record) {
            throw new BadRequestException(
                'Verification required before resetting password',
            );
            }
        
            const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
        
            await this.prisma.$transaction([
            this.prisma.user.update({
                where: { phone: dto.phone },
                data: { password: hashedPassword },
            }),
        
            this.prisma.passwordResetOtp.deleteMany({
                where: { phone: dto.phone },
            }),
            ]);
        
            return {
            message: 'Password reset successfully',
            data: {},
            };
        }
}