import { BadRequestException,ConflictException,Injectable, UnauthorizedException} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from 'src/prisma/prisma.service';
import { RegisterDto } from './dto/Register.dto';
import { LoginDto } from './dto/Login.dto';
import { JwtService } from '@nestjs/jwt';
import { ErrorCode } from 'src/common/errors/error-codes.enum';


@Injectable()

export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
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

        return {
            message: 'Login successful',
            data:{
                user: safeUser,
                accessToken,
            }    
        };
    }

}