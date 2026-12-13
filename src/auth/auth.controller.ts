import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { RateLimit } from 'src/common/guards/rate-limit.guard';
import { getClientIp, getUserAgent } from 'src/common/utils/request.util';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { Roles } from './decorators/roles.decorator';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/Login.dto';
import { RegisterDto } from './dto/Register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyRegistrationCodeDto } from './dto/verify-registration-code.dto';
import { VerifyResetCodeDto } from './dto/verify-reset-code.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Post('send-register-otp')
  @RateLimit({ limit: 5, windowSeconds: 300, includePhone: true })
  @ApiOperation({ summary: 'Step 1: Request registration verification code' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { phone: { type: 'string', example: '0999123456' } },
      required: ['phone'],
      example: { phone: '0999123456' },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Code sent successfully',
    schema: {
      example: { message: 'Verification code sent successfully', data: {} },
    },
  })
  @ApiResponse({
    status: 409,
    description: 'Phone already registered',
    schema: {
      example: {
        statusCode: 409,
        message: 'This phone number is already registered. Please log in.',
      },
    },
  })
  async sendRegisterOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendRegistrationOtp(dto.phone);
  }

  @Post('verify-registration-code')
  @RateLimit({ limit: 8, windowSeconds: 300, includePhone: true })
  @ApiOperation({ summary: 'Step 2: Verify the registration code' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        phone: { type: 'string', example: '0999123456' },
        code: { type: 'string', example: '123456' },
      },
      required: ['phone', 'code'],
      example: { phone: '0999123456', code: '123456' },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Code verified successfully',
    schema: {
      example: {
        message: 'Phone number verified successfully',
        data: { phone: '0999123456' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or expired code',
    schema: {
      example: { statusCode: 400, message: 'Invalid verification code' },
    },
  })
  async verifyRegistrationCode(@Body() dto: VerifyRegistrationCodeDto) {
    return this.authService.verifyRegistrationCode(dto.phone, dto.code);
  }

  @Post('resend-register-otp')
  @RateLimit({ limit: 5, windowSeconds: 300, includePhone: true })
  @ApiOperation({ summary: 'Resend registration verification code' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { phone: { type: 'string', example: '0999123456' } },
      required: ['phone'],
      example: { phone: '0999123456' },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Code resent successfully',
    schema: {
      example: { message: 'Verification code resent successfully', data: {} },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Rate limit or no pending code',
    schema: {
      example: {
        statusCode: 400,
        message: 'Please wait 1 minute before resending.',
      },
    },
  })
  async resendRegisterOtp(@Body() dto: SendOtpDto) {
    return this.authService.resendRegistrationOtp(dto.phone);
  }

  @Post('register')
  @RateLimit({ limit: 10, windowSeconds: 300, includePhone: true })
  @ApiOperation({ summary: 'Step 3: Complete registration and create account' })
  @ApiBody({
    schema: {
      example: {
        firstName: 'Saeed',
        middleName: 'Ahmad',
        lastName: 'Ali',
        phone: '0999123456',
        code: '123456',
        location: 'Swaida',
        email: 'saeed@example.com',
        password: 'Password123',
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Account created successfully',
    schema: {
      example: {
        message: 'Account created successfully',
        data: {
          user: {
            id: '7b2f5e9a-xxxx',
            firstName: 'Saeed',
            phone: '0999123456',
            role: 'user',
          },
          accessToken: 'jwt_token_here',
        },
      },
    },
  })
  @ApiResponse({
    status: 409,
    description: 'Phone or email already exists',
    schema: {
      example: {
        error: {
          code: 'USER_ALREADY_EXISTS',
          message: 'Phone number already exists',
          statusCode: 409,
        },
      },
    },
  })
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    const result = await this.authService.register(dto);
    const ip = getClientIp(req);
    this.logger.log(
      `NEW USER REGISTERED | ID: ${result.data.user.id} | IP: ${ip}`,
    );
    return result;
  }

  @Post('login')
  @RateLimit({ limit: 10, windowSeconds: 60, includePhone: true })
  @ApiOperation({ summary: 'Login and receive JWT token' })
  @ApiBody({
    schema: { example: { phone: '0999123456', password: 'Password123' } },
  })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
    schema: {
      example: {
        message: 'Login successful',
        data: {
          user: { id: '7b2f5e9a-xxxx', firstName: 'Saeed', role: 'user' },
          accessToken: 'jwt_token_here',
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials or unverified account',
    schema: {
      example: {
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid credentials',
          statusCode: 401,
        },
      },
    },
  })
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    const result = await this.authService.login(dto);
    const ip = getClientIp(req);
    const userAgent = getUserAgent(req);
    const userId = result.data.user.id;
    this.logger.log(
      `LOGIN SUCCESS | User ID: ${userId} | IP: ${ip} | Agent: ${userAgent}`,
    );
    return result;
  }

  @Post('forgot-password')
  @RateLimit({ limit: 5, windowSeconds: 300, includePhone: true })
  @ApiOperation({ summary: 'Request password reset code' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { phone: { type: 'string', example: '0999123456' } },
      required: ['phone'],
      example: { phone: '0999123456' },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Code generated',
    schema: { example: { message: 'Verification code generated', data: {} } },
  })
  @ApiResponse({
    status: 400,
    description: 'Rate limit',
    schema: {
      example: {
        statusCode: 400,
        message: 'Please wait 5 minutes before requesting a new code.',
      },
    },
  })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post('verify-reset-code')
  @RateLimit({ limit: 8, windowSeconds: 300, includePhone: true })
  @ApiOperation({ summary: 'Verify password reset code' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        phone: { type: 'string', example: '0999123456' },
        code: { type: 'string', example: '123456' },
      },
      required: ['phone', 'code'],
      example: { phone: '0999123456', code: '123456' },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Code verified',
    schema: { example: { message: 'Code verified successfully', data: {} } },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or expired code',
    schema: {
      example: { statusCode: 400, message: 'Invalid verification code' },
    },
  })
  verifyResetCode(@Body() dto: VerifyResetCodeDto) {
    return this.authService.verifyResetCode(dto);
  }

  @Post('reset-password')
  @RateLimit({ limit: 5, windowSeconds: 300, includePhone: true })
  @ApiOperation({ summary: 'Set new password' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        phone: { type: 'string', example: '0999123456' },
        newPassword: { type: 'string', example: 'NewSecurePassword123!' },
      },
      required: ['phone', 'newPassword'],
      example: { phone: '0999123456', newPassword: 'NewSecurePassword123!' },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset successfully',
    schema: { example: { message: 'Password reset successfully', data: {} } },
  })
  @ApiResponse({
    status: 400,
    description: 'Verification required',
    schema: {
      example: {
        statusCode: 400,
        message: 'Verification required before resetting password',
      },
    },
  })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Post('resend-reset-password-otp')
  @RateLimit({ limit: 5, windowSeconds: 300, includePhone: true })
  @ApiOperation({ summary: 'Resend password reset code' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { phone: { type: 'string', example: '0999123456' } },
      required: ['phone'],
      example: { phone: '0999123456' },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Code resent successfully',
    schema: {
      example: { message: 'Verification code resent successfully', data: {} },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Rate limit or no pending code',
    schema: {
      example: {
        statusCode: 400,
        message: 'Please wait 1 minute before resending.',
      },
    },
  })
  async resendResetPasswordOtp(@Body() dto: SendOtpDto) {
    return this.authService.resendResetPasswordOtp(dto.phone);
  }

  @Get('admin/dashboard-stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get admin dashboard statistics' })
  @ApiResponse({
    status: 200,
    description: 'Stats retrieved',
    schema: {
      example: {
        message: 'Dashboard stats retrieved successfully',
        data: {
          total: 150,
          pending: 10,
          approved: 130,
          featured: 5,
          archived: 5,
        },
      },
    },
  })
  async getDashboardStats() {
    const stats = await this.authService.getAdminDashboardStats();
    return { message: 'Dashboard stats retrieved successfully', data: stats };
  }

  @Delete('account')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Permanently delete user account' })
  @ApiBody({
    type: DeleteAccountDto,
    schema: { example: { password: 'Password123' } },
  })
  @ApiResponse({
    status: 200,
    description: 'Account deleted',
    schema: { example: { message: 'Account permanently deleted' } },
  })
  @ApiResponse({
    status: 400,
    description: 'Wrong password',
    schema: { example: { statusCode: 400, message: 'Incorrect password' } },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
    schema: { example: { statusCode: 401, message: 'Unauthorized' } },
  })
  async deleteAccount(
    @CurrentUser('sub') userId: string,
    @Body() dto: DeleteAccountDto,
  ) {
    return this.authService.deleteAccount(userId, dto.password);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Logout and revoke current JWT tokens' })
  @ApiResponse({ status: 200, description: 'Logged out successfully' })
  logout(@CurrentUser('sub') userId: string) {
    return this.authService.logout(userId);
  }
}
