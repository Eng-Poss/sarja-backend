import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from 'src/prisma/prisma.service';
import { SupabaseStorageService } from 'src/storage/supabase-storage.service';
import { WhatsappService } from 'src/whatsapp/whatsapp.service';
import { AuthService } from './auth.service';

describe('AuthService security fixes', () => {
  let service: AuthService;
  let prismaMock: {
    user: { findFirst: jest.Mock; findUnique: jest.Mock };
    passwordResetOtp: {
      findFirst: jest.Mock;
      deleteMany: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      user: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
      },
      passwordResetOtp: {
        findFirst: jest.fn(),
        deleteMany: jest.fn(),
        update: jest.fn(),
      },
    };

    const jwtMock = {
      signAsync: jest.fn().mockResolvedValue('mock.jwt.token'),
    } as unknown as JwtService;
    const whatsappMock = {
      sendMessage: jest.fn().mockResolvedValue({ success: true }),
    } as unknown as WhatsappService;
    const storageMock = {
      deleteImage: jest.fn().mockResolvedValue(undefined),
    } as unknown as SupabaseStorageService;

    service = new AuthService(
      prismaMock as unknown as PrismaService,
      jwtMock,
      whatsappMock,
      storageMock,
    );
  });

  it('blocks suspended users from logging in', async () => {
    const hashedPassword = await bcrypt.hash('Password123', 10);
    prismaMock.user.findFirst.mockResolvedValue({
      id: 'user-1',
      phone: '0999123456',
      password: hashedPassword,
      isVerified: true,
      status: UserStatus.suspended,
      role: UserRole.user,
      tokenVersion: 1,
    });

    await expect(
      service.login({ phone: '0999123456', password: 'Password123' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('invalidates OTP after 5 failed verification attempts', async () => {
    prismaMock.passwordResetOtp.findFirst.mockResolvedValue({
      id: 'otp-1',
      phone: '0999123456',
      code: '654321',
      expiresAt: new Date(Date.now() + 60_000),
      verified: false,
      purpose: 'RESET_PASSWORD',
    });
    prismaMock.passwordResetOtp.deleteMany.mockResolvedValue({ count: 1 });

    for (let i = 0; i < 4; i++) {
      await expect(
        service.verifyResetCode({ phone: '0999123456', code: '000000' }),
      ).rejects.toThrow('Invalid verification code');
    }

    await expect(
      service.verifyResetCode({ phone: '0999123456', code: '000000' }),
    ).rejects.toThrow(BadRequestException);
    expect(prismaMock.passwordResetOtp.deleteMany).toHaveBeenCalledWith({
      where: {
        phone: '0999123456',
        purpose: 'RESET_PASSWORD',
        verified: false,
      },
    });
  });

  it('returns uniform message on forgotPassword when user does not exist', async () => {
    prismaMock.user.findFirst.mockResolvedValue(null);
    const res = await service.forgotPassword({ phone: '0999000000' });
    expect(res).toEqual({
      message: 'If the phone exists, a verification code has been sent',
      data: {},
    });
  });
});
