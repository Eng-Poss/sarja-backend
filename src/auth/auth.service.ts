import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import {
  getPhoneLookupCandidates,
  normalizePhone,
} from 'src/common/utils/phone.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { SupabaseStorageService } from 'src/storage/supabase-storage.service';
import { WhatsappService } from 'src/whatsapp/whatsapp.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/Login.dto';
import { RegisterDto } from './dto/Register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyResetCodeDto } from './dto/verify-reset-code.dto';

const MAX_OTP_ATTEMPTS = 5;
const OTP_TTL_MS = 2 * 60 * 1000;
const OTP_REQUEST_COOLDOWN_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly otpFailedAttempts = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly whatsappService: WhatsappService,
    private readonly storageService: SupabaseStorageService,
  ) {}

  private toSafeUser(user: User) {
    return {
      id: user.id,
      firstName: user.firstName,
      middleName: user.middleName,
      lastName: user.lastName,
      phone: user.phone,
      location: user.location,
      email: user.email,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      isVerified: user.isVerified,
      tokenVersion: user.tokenVersion,
    };
  }

  private async findUserByPhone(rawPhone: string) {
    const candidates = getPhoneLookupCandidates(rawPhone);
    return this.prisma.user.findFirst({
      where: { phone: { in: candidates } },
    });
  }

  private async recordOtpFailureAndMaybeInvalidate(
    purpose: 'REGISTRATION' | 'RESET_PASSWORD',
    phone: string,
  ): Promise<void> {
    const key = `${purpose}:${phone}`;
    const count = (this.otpFailedAttempts.get(key) ?? 0) + 1;
    this.otpFailedAttempts.set(key, count);

    if (count >= MAX_OTP_ATTEMPTS) {
      this.otpFailedAttempts.delete(key);
      await this.prisma.passwordResetOtp.deleteMany({
        where: { phone, purpose, verified: false },
      });
      throw new BadRequestException(
        'Too many invalid attempts. Please request a new verification code.',
      );
    }
  }

  private clearOtpFailures(
    purpose: 'REGISTRATION' | 'RESET_PASSWORD',
    phone: string,
  ): void {
    this.otpFailedAttempts.delete(`${purpose}:${phone}`);
  }

  async sendRegistrationOtp(rawPhone: string) {
    const phone = normalizePhone(rawPhone);
    const existingUser = await this.findUserByPhone(phone);
    if (existingUser) {
      throw new ConflictException({
        code: ErrorCode.PHONE_NUMBER_ALREADY_EXISTS,
        message: 'This phone number is already registered. Please log in.',
      });
    }

    const cooldownCutoff = new Date(Date.now() - OTP_REQUEST_COOLDOWN_MS);
    const recentOtp = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone,
        purpose: 'REGISTRATION',
        createdAt: { gte: cooldownCutoff },
        verified: false,
      },
    });

    if (recentOtp) {
      throw new BadRequestException(
        'Please wait 5 minutes before requesting a new code.',
      );
    }

    const code = randomInt(100000, 1_000_000).toString();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await this.prisma.passwordResetOtp.create({
      data: { phone, code, expiresAt, purpose: 'REGISTRATION' },
    });
    this.clearOtpFailures('REGISTRATION', phone);

    await this.whatsappService.sendMessage(
      phone,
      `مرحباً بك في سرجة! رمز التحقق لتسجيل حسابك هو: ${code}\nهذا الرمز صالح  لمدة دقيقتين فقط .`,
    );

    return {
      message: 'Verification code sent successfully',
      data: process.env.NODE_ENV === 'development' ? { devCode: code } : {},
    };
  }

  async verifyRegistrationCode(rawPhone: string, code: string) {
    const phone = normalizePhone(rawPhone);
    const record = await this.prisma.passwordResetOtp.findFirst({
      where: { phone, verified: false, purpose: 'REGISTRATION' },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.code !== code) {
      if (record) {
        await this.recordOtpFailureAndMaybeInvalidate('REGISTRATION', phone);
      }
      throw new BadRequestException('Invalid verification code');
    }

    if (record.expiresAt < new Date()) {
      throw new BadRequestException('Verification code has expired');
    }

    this.clearOtpFailures('REGISTRATION', phone);
    await this.prisma.passwordResetOtp.update({
      where: { id: record.id },
      data: { verified: true },
    });

    return {
      message: 'Phone number verified successfully',
      data: { phone },
    };
  }

  async resendRegistrationOtp(rawPhone: string) {
    const phone = normalizePhone(rawPhone);
    const existingOtp = await this.prisma.passwordResetOtp.findFirst({
      where: { phone, purpose: 'REGISTRATION', verified: false },
      orderBy: { createdAt: 'desc' },
    });

    if (!existingOtp) {
      throw new BadRequestException(
        'No pending code found. Please request a new one.',
      );
    }

    const oneMinuteAgo = new Date(Date.now() - OTP_RESEND_COOLDOWN_MS);
    if (existingOtp.createdAt > oneMinuteAgo) {
      throw new BadRequestException('Please wait 1 minute before resending.');
    }

    const newCode = randomInt(100000, 1_000_000).toString();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await this.prisma.$transaction([
      this.prisma.passwordResetOtp.delete({ where: { id: existingOtp.id } }),
      this.prisma.passwordResetOtp.create({
        data: { phone, code: newCode, expiresAt, purpose: 'REGISTRATION' },
      }),
    ]);
    this.clearOtpFailures('REGISTRATION', phone);

    await this.whatsappService.sendMessage(
      phone,
      `رمز التحقق الجديد هو: ${newCode}\nهذا الرمز صالح لمدة دقيقتين فقط.`,
    );

    return {
      message: 'Verification code resent successfully',
      data: process.env.NODE_ENV === 'development' ? { devCode: newCode } : {},
    };
  }

  async register(dto: RegisterDto) {
    const phone = normalizePhone(dto.phone);
    const email = dto.email?.trim() ? dto.email.trim().toLowerCase() : null;

    const record = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone,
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

    const existingUser = await this.findUserByPhone(phone);
    if (existingUser) {
      throw new ConflictException({
        code: ErrorCode.PHONE_NUMBER_ALREADY_EXISTS,
        message: 'Phone number already exists',
      });
    }

    if (email) {
      const existingEmail = await this.prisma.user.findUnique({
        where: { email },
      });
      if (existingEmail) {
        throw new ConflictException({
          code: ErrorCode.EMAIL_ALREADY_EXISTS,
          message: 'Email already exists',
        });
      }
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          firstName: dto.firstName.trim(),
          middleName: dto.middleName?.trim() || null,
          lastName: dto.lastName.trim(),
          phone,
          location: dto.location.trim(),
          email,
          password: hashedPassword,
          isVerified: true,
          tokenVersion: 1,
        },
      });
      await tx.passwordResetOtp.deleteMany({
        where: { phone, purpose: 'REGISTRATION' },
      });
      return created;
    });

    const payload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      message: 'Account created successfully',
      data: { user: this.toSafeUser(user), accessToken },
    };
  }

  async login(dto: LoginDto) {
    const user = await this.findUserByPhone(dto.phone);

    if (!user) {
      throw new UnauthorizedException({
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Invalid credentials',
      });
    }

    if (!user.isVerified) {
      throw new UnauthorizedException({
        code: ErrorCode.ACCOUNT_NOT_VERIFIED,
        message: 'Please verify your phone number first',
      });
    }

    if (user.status === UserStatus.suspended) {
      throw new UnauthorizedException({
        code: ErrorCode.USER_NOT_ACTIVE,
        message: 'User account is suspended',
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

    return {
      message: 'Login successful',
      data: { user: this.toSafeUser(user), accessToken },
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
    const phone = normalizePhone(dto.phone);
    const user = await this.findUserByPhone(phone);

    if (!user) {
      return {
        message: 'If the phone exists, a verification code has been sent',
        data: {},
      };
    }

    const targetPhone = user.phone;
    const cooldownCutoff = new Date(Date.now() - OTP_REQUEST_COOLDOWN_MS);
    const recentOtp = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone: targetPhone,
        purpose: 'RESET_PASSWORD',
        createdAt: { gte: cooldownCutoff },
        verified: false,
      },
    });

    if (recentOtp) {
      throw new BadRequestException(
        'Please wait 5 minutes before requesting a new code.',
      );
    }

    const code = randomInt(100000, 1_000_000).toString();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await this.prisma.passwordResetOtp.create({
      data: {
        phone: targetPhone,
        code,
        expiresAt,
        purpose: 'RESET_PASSWORD',
      },
    });
    this.clearOtpFailures('RESET_PASSWORD', targetPhone);

    await this.whatsappService.sendMessage(
      targetPhone,
      `رمز إعادة تعيين كلمة المرور هو: ${code}\nهذا الرمز صالح لمدة دقيقتين فقط.`,
    );

    return {
      message: 'If the phone exists, a verification code has been sent',
      data: process.env.NODE_ENV === 'development' ? { devCode: code } : {},
    };
  }

  async resendResetPasswordOtp(rawPhone: string) {
    const user = await this.findUserByPhone(rawPhone);
    if (!user) {
      throw new BadRequestException(
        'No pending code found. Please request a new one.',
      );
    }

    const targetPhone = user.phone;
    const existingOtp = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone: targetPhone,
        purpose: 'RESET_PASSWORD',
        verified: false,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!existingOtp) {
      throw new BadRequestException(
        'No pending code found. Please request a new one.',
      );
    }

    const oneMinuteAgo = new Date(Date.now() - OTP_RESEND_COOLDOWN_MS);
    if (existingOtp.createdAt > oneMinuteAgo) {
      throw new BadRequestException('Please wait 1 minute before resending.');
    }

    const newCode = randomInt(100000, 1_000_000).toString();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await this.prisma.$transaction([
      this.prisma.passwordResetOtp.delete({ where: { id: existingOtp.id } }),
      this.prisma.passwordResetOtp.create({
        data: {
          phone: targetPhone,
          code: newCode,
          expiresAt,
          purpose: 'RESET_PASSWORD',
        },
      }),
    ]);
    this.clearOtpFailures('RESET_PASSWORD', targetPhone);

    await this.whatsappService.sendMessage(
      targetPhone,
      `رمز إعادة تعيين كلمة المرور الجديد هو: ${newCode}\nهذا الرمز صالح لمدة دقيقتين فقط.`,
    );

    return {
      message: 'Verification code resent successfully',
      data: process.env.NODE_ENV === 'development' ? { devCode: newCode } : {},
    };
  }

  async verifyResetCode(dto: VerifyResetCodeDto) {
    const candidates = getPhoneLookupCandidates(dto.phone);
    const record = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone: { in: candidates },
        verified: false,
        purpose: 'RESET_PASSWORD',
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.code !== dto.code) {
      if (record) {
        await this.recordOtpFailureAndMaybeInvalidate(
          'RESET_PASSWORD',
          record.phone,
        );
      }
      throw new BadRequestException('Invalid verification code');
    }

    if (record.expiresAt < new Date()) {
      throw new BadRequestException('Verification code has expired');
    }

    this.clearOtpFailures('RESET_PASSWORD', record.phone);
    await this.prisma.passwordResetOtp.update({
      where: { id: record.id },
      data: { verified: true },
    });

    return { message: 'Code verified successfully', data: {} };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.findUserByPhone(dto.phone);
    if (!user) {
      throw new BadRequestException(
        'Verification required before resetting password',
      );
    }

    const record = await this.prisma.passwordResetOtp.findFirst({
      where: {
        phone: user.phone,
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
        where: { id: user.id },
        data: {
          password: hashedPassword,
          tokenVersion: { increment: 1 },
        },
      }),
      this.prisma.passwordResetOtp.deleteMany({
        where: { phone: user.phone },
      }),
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
        message:
          'Worker account with transaction history cannot be permanently deleted',
      });
    }

    let imageUrlsToDelete: string[] = [];

    await this.prisma.$transaction(async (tx) => {
      const userListings = await tx.listing.findMany({
        where: {
          OR: [{ userId }, { office: { userId } }],
        },
        select: { id: true },
      });
      const listingIds = userListings.map((l) => l.id);
      if (listingIds.length > 0) {
        const images = await tx.listingImage.findMany({
          where: { listingId: { in: listingIds } },
          select: { imageUrl: true },
        });
        imageUrlsToDelete = images.map((img) => img.imageUrl);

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

    if (imageUrlsToDelete.length > 0) {
      await Promise.allSettled(
        imageUrlsToDelete.map((url) =>
          this.storageService.deleteImage(url).catch((err: unknown) => {
            this.logger.warn(
              `Failed to delete image during account deletion: ${url} | ${err instanceof Error ? err.message : String(err)}`,
            );
          }),
        ),
      );
    }

    this.logger.log(`Account deleted permanently | User ID: ${userId}`);
    return { message: 'Account permanently deleted' };
  }
}
