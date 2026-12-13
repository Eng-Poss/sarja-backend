import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import {
  getPhoneLookupCandidates,
  normalizePhone,
} from 'src/common/utils/phone.util';
import { ListingValidationHelper } from 'src/listing/helpers/listing-validation.helper';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validationHelper: ListingValidationHelper,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        phone: true,
        location: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException({
        code: ErrorCode.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    return {
      message: 'Profile retrieved successfully',
      data: { user },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    await this.validationHelper.validateUser(userId);

    let normalizedPhone: string | undefined;
    if (dto.phone !== undefined && dto.phone.trim().length > 0) {
      normalizedPhone = normalizePhone(dto.phone);
      const candidates = getPhoneLookupCandidates(dto.phone);
      const existingPhone = await this.prisma.user.findFirst({
        where: { phone: { in: candidates }, NOT: { id: userId } },
      });
      if (existingPhone) {
        throw new ConflictException({
          code: ErrorCode.PHONE_NUMBER_ALREADY_EXISTS,
          message: 'Phone number already in use',
        });
      }
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.firstName !== undefined && { firstName: dto.firstName.trim() }),
        ...(dto.middleName !== undefined && {
          middleName: dto.middleName.trim(),
        }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName.trim() }),
        ...(normalizedPhone !== undefined && { phone: normalizedPhone }),
        ...(dto.location !== undefined && { location: dto.location.trim() }),
      },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        phone: true,
        location: true,
        email: true,
        role: true,
        status: true,
        updatedAt: true,
      },
    });

    return {
      message: 'Profile updated successfully',
      data: { user },
    };
  }

  async getAllUsers() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        phone: true,
        location: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Users retrieved successfully',
      data: { users },
    };
  }

  async getUserById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        phone: true,
        location: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException({
        code: ErrorCode.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    return {
      message: 'User retrieved successfully',
      data: { user },
    };
  }

  async updateUserStatus(id: string, dto: UpdateUserStatusDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException({
        code: ErrorCode.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: { status: dto.status },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        status: true,
      },
    });

    return {
      message: 'User status updated successfully',
      data: { user },
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new NotFoundException({
        code: ErrorCode.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    const isMatch = await bcrypt.compare(dto.currentPassword, user.password);

    if (!isMatch) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_PASSWORD,
        message: 'Current password is incorrect',
      });
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        password: hashedPassword,
        tokenVersion: { increment: 1 },
      },
    });

    return {
      message: 'Password changed successfully',
    };
  }
}
