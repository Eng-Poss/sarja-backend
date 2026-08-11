import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { ListingValidationHelper } from 'src/listing/helpers/listing-validation.helper';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {

    constructor(
        private readonly prisma:PrismaService,
        private readonly validationHelper: ListingValidationHelper
    ) {}


    async findAll() {
        return this.prisma.user.findMany();
    }

    async getProfile(userId: string) {

        const user = await this.prisma.user.findUnique({
            where: {
                id: userId,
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
            message:"Profile retrieved successfully",
            data: {
                user,
            },
        };
    }

    async updateProfile(
        userId: string,
        dto: UpdateProfileDto,
    ) {
    
        await this.validationHelper.validateUser(userId);
    
        const user = await this.prisma.user.update({
            where: {
                id: userId,
            },
            data: {
                ...dto,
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
            data: {
                user,
            },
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
            orderBy: {
                createdAt: 'desc',
            },
        });
    
        return {
            message:"Users retrieved successfully",
            data: {
                users,
            },
        };
    }

    async getUserById(id: string) {

        const user = await this.prisma.user.findUnique({
            where: {
                id,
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
            message:"User retrieved successfully",
            data: {
                user,
            },
        };
    }

    async updateUserStatus(
        id: string,
        dto: UpdateUserStatusDto,
    ) {
        // 1. نتأكد فقط من أن المستخدم موجود (بدون التحقق من حالته)
        const existingUser = await this.prisma.user.findUnique({
            where: { id },
        });

        if (!existingUser) {
            throw new NotFoundException({
                code: ErrorCode.USER_NOT_FOUND,
                message: 'User not found',
            });
        }

        // 2. نسمح للأدمن بتحديث الحالة إلى أي قيمة (active أو suspended)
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
    
    async changePassword(userId:string,dto:ChangePasswordDto){
        const user = await this.prisma.user.findUnique({
            where:{
                id:userId,
            }
        });
        if(!user){
            throw new NotFoundException({
                code:ErrorCode.USER_NOT_FOUND,
                message: 'User not found',
            });
        }

        const isMatch = await bcrypt.compare(
            dto.currentPassword,
            user.password,
        );
    
        if (!isMatch) {
            throw new BadRequestException({
            code: ErrorCode.INVALID_PASSWORD,
            message: 'Current password is incorrect',
            });
        }

        const hashedPassword = await bcrypt.hash(
            dto.newPassword,
            10,
        );
    
        await this.prisma.user.update({
            where: {
            id: userId,
            },
            data: {
            password: hashedPassword,
            },
        });
    
        return {
            message: 'Password changed successfully',

        };
    }
}
