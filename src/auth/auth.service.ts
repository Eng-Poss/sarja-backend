import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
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
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly whatsappService: WhatsappService,
  ) {}

  // ============================================
  //   إرسال كود التحقق للتسجيل
  // ============================================
  async sendRegistrationOtp(phone: string) {
    const existingUser = await this.prisma.user.findUnique({ where: { phone } });
    if (existingUser) {
      throw new ConflictException({
        code: ErrorCode.PHONE_NUMBER_ALREADY_EXISTS,
        message: 'هذا الرقم مسجل مسبقاً، يرجى تسجيل الدخول',
      });
    }

    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const recentOtp = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone,
        purpose: 'REGISTRATION',
        createdAt: { gte: fiveMinutesAgo },
        verified: false,
      },
    });

    if (recentOtp) {
      throw new BadRequestException('يرجى الانتظار 5 دقائق قبل طلب كود جديد');
    }

    const code = randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.passwordResetOtp.create({
      data: {
        phone,
        code,
        expiresAt,
        purpose: 'REGISTRATION',
      },
    });

    await this.whatsappService.sendMessage(
      phone,
      `مرحباً بك في سرجة! رمز التحقق لتسجيل حسابك هو: ${code}\nهذا الرمز صالح لمدة 10 دقائق.`,
    );

    return {
      message: 'تم إرسال كود التحقق إلى رقم هاتفك',
      data: process.env.NODE_ENV === 'development' ? { devCode: code } : {},
    };
  }

  // ============================================
  //  التحقق من كود التسجيل
  // ============================================
  async verifyRegistrationCode(phone: string, code: string) {
    const record = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone,
        code,
        verified: false,
        purpose: 'REGISTRATION',
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new BadRequestException('كود التحقق غير صحيح');
    }

    if (record.expiresAt < new Date()) {
      throw new BadRequestException('انتهت صلاحية كود التحقق');
    }

    await this.prisma.passwordResetOtp.update({
      where: { id: record.id },
      data: { verified: true },
    });

    return {
      message: 'تم التحقق من الرقم بنجاح. يمكنك الآن إكمال التسجيل.',
      data: { phone },
    };
  }

  // ============================================
  // ============================================
  async register(dto: RegisterDto & { code: string }) {
    const record = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone: dto.phone,
        code: dto.code,
        verified: true,
        purpose: 'REGISTRATION',
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new BadRequestException('كود التحقق غير صحيح أو لم يتم التحقق منه');
    }

    if (record.expiresAt < new Date()) {
      throw new BadRequestException('انتهت صلاحية كود التحقق');
    }

    const existingUser = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
    if (existingUser) {
      throw new ConflictException({
        code: ErrorCode.PHONE_NUMBER_ALREADY_EXISTS,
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
        isVerified: true, 
        tokenVersion: 1, 
      },
    });

    await this.prisma.passwordResetOtp.delete({
      where: { id: record.id },
    });

    const payload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };
    const accessToken = await this.jwtService.signAsync(payload);

    const { password, ...safeUser } = user;

    return {
      message: 'تم إنشاء الحساب بنجاح',
      data: {
        user: safeUser,
        accessToken,
      },
    };
  }

  // ============================================
  // ============================================
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Invalid credentials',
      });
    }

    if (!user.isVerified) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_NOT_VERIFIED',
        message: 'يجب التحقق من رقم هاتفك أولاً',
      });
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) {
      throw new UnauthorizedException({
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Invalid credentials',
      });
    }

    const payload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };

    const accessToken = await this.jwtService.signAsync(payload);
    const { password, ...safeUser } = user;

    return {
      message: 'Login successful',
      data: {
        user: safeUser,
        accessToken,
      },
    };
  }

  // ============================================
  // ============================================
  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });

    this.logger.log(`User logged out and token revoked | User ID: ${userId}`);

    return {
      message: 'Logged out successfully',
    };
  }

  // ============================================
  // forgotPassword
  // ============================================
  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    const mockResponse = {
      message: 'If the phone exists, a verification code has been sent',
      data: process.env.NODE_ENV === 'development' ? { devCode: '123456' } : {},
    };

    if (!user) {
      return mockResponse;
    }

    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const recentOtp = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone: dto.phone,
        purpose: 'RESET_PASSWORD', 
        createdAt: { gte: fiveMinutesAgo },
        verified: false,
      },
    });

    if (recentOtp) {
      throw new BadRequestException('يرجى الانتظار 5 دقائق قبل طلب كود جديد');
    }

    const code = randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.passwordResetOtp.create({
      data: {
        phone: dto.phone,
        code,
        expiresAt,
        purpose: 'RESET_PASSWORD',
      },
    });

    await this.whatsappService.sendMessage(
      dto.phone,
      `رمز إعادة تعيين كلمة المرور هو: ${code}\nهذا الرمز صالح لمدة 10 دقائق فقط.`,
    );

    return {
      message: 'Verification code generated',
      data: process.env.NODE_ENV === 'development' ? { devCode: code } : {},
    };
  }

  // ============================================
  // verifyResetCode 
  // ============================================
  async verifyResetCode(dto: VerifyResetCodeDto) {
    const record = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone: dto.phone,
        code: dto.code,
        verified: false,
        purpose: 'RESET_PASSWORD', 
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

  // ============================================
  //resetPassword 
  // ============================================
  async resetPassword(dto: ResetPasswordDto) {
    const record = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone: dto.phone,
        verified: true,
        purpose: 'RESET_PASSWORD',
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

  // ============================================
  //   إحصائيات الأدمن 
  // ============================================
  async getAdminDashboardStats() {
    const counts = await this.prisma.listing.groupBy({
      by: ['status'],
      _count: { status: true },
    });

    const featuredCount = await this.prisma.listing.count({
      where: { isFeatured: true },
    });

    const state = {
      total: 0,
      pending: 0,
      approved: 0,
      featured: featuredCount,
      archived: 0,
    };

    counts.forEach((item) => {
      if (item.status === 'pending') state.pending = item._count.status;
      else if (item.status === 'approved') state.approved = item._count.status;
      else if (item.status === 'archived') state.archived = item._count.status;
      state.total += item._count.status;
    });

    return state;
  }



  // ============================================
  //  دالة جديدة: حذف الحساب نهائياً
  // ============================================
  async deleteAccount(userId: string, password: string) {
    // 1. جلب المستخدم للتحقق من كلمة المرور
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // 2. التحقق من كلمة المرور
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      throw new BadRequestException({
        code: 'INVALID_PASSWORD',
        message: 'كلمة المرور غير صحيحة',
      });
    }

    // 3. حذف جميع البيانات المرتبطة بالمستخدم في Transaction
    await this.prisma.$transaction([
      // حذف أكواد OTP المرتبطة
      this.prisma.passwordResetOtp.deleteMany({
        where: { phone: user.phone },
      }),

      // حذف المراجعات التي كتبها المستخدم
      this.prisma.review.deleteMany({
        where: { userId },
      }),

      // حذف الإعلانات التابعة للمستخدم
      this.prisma.listing.deleteMany({
        where: { userId },
      }),

      // حذف المكتب المرتبط (إن وجد)
      this.prisma.office.deleteMany({
        where: { userId },
      }),

      // حذف المستخدم نفسه (يجب أن يكون آخر عملية)
      this.prisma.user.delete({
        where: { id: userId },
      }),
    ]);

    this.logger.log(`Account deleted permanently | User ID: ${userId}`);

    return {
      message: 'تم حذف الحساب نهائياً',
    };
  }
}