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

  async sendRegistrationOtp(phone: string) {
    const existingUser = await this.prisma.user.findUnique({
      where: { phone },
    });
    if (existingUser) {
      throw new ConflictException({
        code: ErrorCode.PHONE_NUMBER_ALREADY_EXISTS,
        message: 'This phone number is already registered. Please log in.', 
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
      throw new BadRequestException(
        'Please wait 5 minutes before requesting a new code.',
      ); 
    }

    const code = randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

    await this.prisma.passwordResetOtp.create({
      data: { phone, code, expiresAt, purpose: 'REGISTRATION' },
    });

    await this.whatsappService.sendMessage(
      phone,
      `مرحباً بك في سرجة! رمز التحقق لتسجيل حسابك هو: ${code}\nهذا الرمز صالح  لمدة دقيقتين فقط .`,
    );

    return {
      message: 'Verification code sent successfully',
      data: process.env.NODE_ENV === 'development' ? { devCode: code } : {},
    };
  }

  async verifyRegistrationCode(phone: string, code: string) {
    const record = await this.prisma.passwordResetOtp.findFirst({
      where: { phone, code, verified: false, purpose: 'REGISTRATION' },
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
      message: 'Phone number verified successfully', // ✅ Dev: English
      data: { phone },
    };
  }

  async resendRegistrationOtp(phone: string) {
    const existingOtp = await this.prisma.passwordResetOtp.findFirst({
      where: { phone, purpose: 'REGISTRATION', verified: false },
      orderBy: { createdAt: 'desc' },
    });

    if (!existingOtp) {
      throw new BadRequestException(
        'No pending code found. Please request a new one.',
      ); 
    }

    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
    if (existingOtp.createdAt > oneMinuteAgo) {
      throw new BadRequestException('Please wait 1 minute before resending.'); // ✅ Dev: English
    }

    const newCode = randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

    await this.prisma.$transaction([
      this.prisma.passwordResetOtp.delete({ where: { id: existingOtp.id } }),
      this.prisma.passwordResetOtp.create({
        data: { phone, code: newCode, expiresAt, purpose: 'REGISTRATION' },
      }),
    ]);

    await this.whatsappService.sendMessage(
      phone,
     `رمز التحقق الجديد هو: ${newCode}\nهذا الرمز صالح لمدة دقيقتين فقط.`,
    );

    return {
      message: 'Verification code resent successfully',
      data: process.env.NODE_ENV === 'development' ? { devCode: newCode } : {},
    };
  }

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
      throw new BadRequestException('Invalid or unverified code'); 
    }

    if (record.expiresAt < new Date()) {
      throw new BadRequestException('Verification code has expired');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });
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

    await this.prisma.passwordResetOtp.delete({ where: { id: record.id } });

    const payload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };
    const accessToken = await this.jwtService.signAsync(payload);
    const { password, ...safeUser } = user;

    return {
      message: 'Account created successfully', 
      data: { user: safeUser, accessToken },
    };
  }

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
        message: 'Please verify your phone number first', 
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
      data: { user: safeUser, accessToken },
    };
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });

    this.logger.log(`User logged out and token revoked | User ID: ${userId}`); 

    return { message: 'Logged out successfully' }; 
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });
    const mockResponse = {
      message: 'If the phone exists, a verification code has been sent', 
      data: process.env.NODE_ENV === 'development' ? { devCode: '123456' } : {},
    };

    if (!user) {
      return {
        message: 'If the phone exists, a verification code has been sent',
        data: {},
      };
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
      throw new BadRequestException(
        'Please wait 5 minutes before requesting a new code.',
      ); 
    }

    const code = randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

    await this.prisma.passwordResetOtp.create({
      data: { phone: dto.phone, code, expiresAt, purpose: 'RESET_PASSWORD' },
    });

    await this.whatsappService.sendMessage(
      dto.phone,
    `رمز إعادة تعيين كلمة المرور هو: ${code}\nهذا الرمز صالح لمدة دقيقتين فقط.`,
    );

    return {
      message: 'Verification code generated', 
      data: process.env.NODE_ENV === 'development' ? { devCode: code } : {},
    };
  }

  async resendResetPasswordOtp(phone: string) {
    const user = await this.prisma.user.findUnique({ where: { phone } });
    if (!user) {
      throw new BadRequestException(
        'No pending code found. Please request a new one.',
      ); 
    }

    const existingOtp = await this.prisma.passwordResetOtp.findFirst({
      where: { phone, purpose: 'RESET_PASSWORD', verified: false },
      orderBy: { createdAt: 'desc' },
    });

    if (!existingOtp) {
      throw new BadRequestException(
        'No pending code found. Please request a new one.',
      ); 
    }

    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
    if (existingOtp.createdAt > oneMinuteAgo) {
      throw new BadRequestException('Please wait 1 minute before resending.'); 
    }

    const newCode = randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

    await this.prisma.$transaction([
      this.prisma.passwordResetOtp.delete({ where: { id: existingOtp.id } }),
      this.prisma.passwordResetOtp.create({
        data: { phone, code: newCode, expiresAt, purpose: 'RESET_PASSWORD' },
      }),
    ]);

    await this.whatsappService.sendMessage(
      phone,
      `رمز إعادة تعيين كلمة المرور الجديد هو: ${newCode}\nهذا الرمز صالح لمدة دقيقتين فقط.`,
    );

    return {
      message: 'Verification code resent successfully',
      data: process.env.NODE_ENV === 'development' ? { devCode: newCode } : {},
    };
  }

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

    if (!record) throw new BadRequestException('Invalid verification code'); 
    if (record.expiresAt < new Date())
      throw new BadRequestException('Verification code has expired'); 

    await this.prisma.passwordResetOtp.update({
      where: { id: record.id },
      data: { verified: true },
    });

    return { message: 'Code verified successfully', data: {} }; 
  }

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
        data: {
          password: hashedPassword,
          tokenVersion: { increment: 1 },
        },
      }),
      this.prisma.passwordResetOtp.deleteMany({ where: { phone: dto.phone } }),
    ]);

    return { message: 'Password reset successfully', data: {} }; 
  }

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
  async deleteAccount(userId: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        _count: {
          select: {
            workerFuelTxs: true,
            verifierRedemptions: true,
          },
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException({
        code: ErrorCode.USER_NOT_FOUND,
        message: 'User not found',
      });
    }
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_PASSWORD,
        message: 'Incorrect password',
      });
    }
    if (user._count.workerFuelTxs > 0 || user._count.verifierRedemptions > 0) {
      throw new BadRequestException({
        code: ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: 'Worker account with transaction history cannot be permanently deleted',
      });
    }
    await this.prisma.$transaction(async (tx) => {
      const userListings = await tx.listing.findMany({
        where: { userId },
        select: { id: true },
      });
      const listingIds = userListings.map((l) => l.id);
      if (listingIds.length > 0) {
        const carDetails = await tx.carDetail.findMany({
          where: { listingId: { in: listingIds } },
          select: { id: true },
        });
        const carDetailIds = carDetails.map((c) => c.id);
        if (carDetailIds.length > 0) {
          await tx.carPart.deleteMany({
            where: { carDetailId: { in: carDetailIds } },
          });
          await tx.carDetail.deleteMany({
            where: { id: { in: carDetailIds } },
          });
        }
        await tx.realEstateDetail.deleteMany({
          where: { listingId: { in: listingIds } },
        });
        await tx.listingImage.deleteMany({
          where: { listingId: { in: listingIds } },
        });
        await tx.review.deleteMany({
          where: { listingId: { in: listingIds } },
        });
        await tx.listing.deleteMany({ where: { id: { in: listingIds } } });
      }
      const pointsBalance = await tx.pointsBalance.findUnique({
        where: { userId },
        select: { id: true },
      });
      if (pointsBalance) {
        await tx.rewardRedemption.deleteMany({
          where: { balanceId: pointsBalance.id },
        });
        await tx.pointTransaction.deleteMany({
          where: { balanceId: pointsBalance.id },
        });
        await tx.pointsBalance.delete({ where: { id: pointsBalance.id } });
      }
      await tx.fuelTransaction.updateMany({
        where: { customerId: userId },
        data: { customerId: null },
      });
      await tx.passwordResetOtp.deleteMany({ where: { phone: user.phone } });
      await tx.review.deleteMany({ where: { userId } });
      await tx.office.deleteMany({ where: { userId } });
      await tx.user.delete({ where: { id: userId } });
    });
    this.logger.log(`Account deleted permanently | User ID: ${userId}`);
    return { message: 'Account permanently deleted' };
  }
}
