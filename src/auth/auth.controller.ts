import { Body, Controller, Post, Logger, Req, Get, UseGuards,Delete } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/Register.dto';
import { LoginDto } from './dto/Login.dto';
import { ApiOperation, ApiResponse, ApiTags, ApiBody } from '@nestjs/swagger';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyResetCodeDto } from './dto/verify-reset-code.dto';
import { UserRole } from '@prisma/client';
import { Roles } from './decorators/roles.decorator';
import { RolesGuard } from './guards/ roles.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { DeleteAccountDto } from './dto/delete-account.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Post('send-register-otp')
  // @ApiBody({
  //   schema: {
  //     type: 'object',
  //     properties: {
  //       phone: { type: 'string', example: '0999123456' }
  //     },
  //     required: ['phone'],
  //     example: { phone: '0999123456' }
  //   }
  // })
  // @ApiResponse({
  //   status: 200,
  //   description: 'تم إرسال الكود',
  //   schema: { example: { message: 'تم إرسال كود التحقق إلى رقم هاتفك', data: {} } }
  // // })
  // @ApiResponse({
  //   status: 409,
  //   description: 'الرقم مسجل مسبقاً',
  //   schema: { example: { statusCode: 409, message: 'هذا الرقم مسجل مسبقاً' } }
  // })
  async sendRegisterOtp(@Body('phone') phone: string) {
    return this.authService.sendRegistrationOtp(phone);
  }

  @Post('verify-registration-code')
  // @ApiBody({
  //   schema: {
  //     type: 'object',
  //     properties: {
  //       phone: { type: 'string', example: '0999123456' },
  //       code: { type: 'string', example: '123456' }
  //     },
  //     required: ['phone', 'code'],
  //     example: { phone: '0999123456', code: '123456' }
  //   }
  // })
  // @ApiResponse({
  //   status: 200,
  //   description: 'تم التحقق بنجاح',
  //   schema: { example: { message: 'تم التحقق من الرقم بنجاح', data: { phone: '0999123456' } } }
  // })
  async verifyRegistrationCode(@Body() body: { phone: string; code: string }) {
    return this.authService.verifyRegistrationCode(body.phone, body.code);
  }

  @Post('register')
  @ApiOperation({
    summary: 'Create new user account',
  })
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
    description: 'User registered successfully',
    schema: {
      example: {
        message: 'User registered successfully',
        data: {
          user: {
            id: '7b2f5e9a-xxxx',
            firstName: 'Saeed',
            lastName: 'Ali',
            phone: '0999123456',
            email: 'saeed@example.com',
            role: 'user',
          },
          accessToken: 'jwt_token_here',
        },
      },
    },
  })
  @ApiResponse({
    status: 409,
    description: 'Email or phone already exists',
    schema: {
      example: {
        error: {
          code: 'USER_ALREADY_EXISTS',
          message: 'Email or phone already exists',
          statusCode: 409,
        },
      },
    },
  })
  async register(@Body()dto: RegisterDto & { code: string },  @Req() req: any) {
    const result = await this.authService.register(dto);

    const ip = (req.headers['x-forwarded-for'] ||
      req.socket.remoteAddress) as string;
    this.logger.log(
      ` NEW USER REGISTERED | ID: ${result.data.user.id} | Phone: ${dto.phone} | IP: ${ip}`,
    );

    return result;
  }

  @Post('login')
  @ApiOperation({
    summary: 'Login user and receive JWT token',
  })
  @ApiBody({
    schema: {
      example: {
        phone: '0999123456',
        password: 'Password123',
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Just Admin',
    schema: {
      example: {
        message: 'Login successful',
        data: {
          user: {
            id: '7b2f5e9a-xxxx',
            firstName: 'Admin',
            lastName: 'Sarja',
            phone: '0999999999',
            role: 'admin',
          },
          accessToken: 'jwt_token_here',

          dashboardStats: {
            total: 2,
            pending: 2,
            approved: 0,
            featured: 0,
            archived: 0,
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
    schema: {
      example: {
        message: 'Login successful',
        data: {
          user: {
            id: '7b2f5e9a-xxxx',
            firstName: 'Saeed',
            lastName: 'Ali',
            role: 'user',
          },
          accessToken: 'jwt_token_here',
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials',
    schema: {
      example: {
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid phone or password',
          statusCode: 401,
        },
      },
    },
  })
  async login(@Body() dto: LoginDto, @Req() req: any) {
    const result = await this.authService.login(dto);

    const ip = (req.headers['x-forwarded-for'] ||
      req.socket.remoteAddress) as string;
    const userAgent = req.headers['user-agent'] || 'Unknown Device';
    const userId = result.data?.user?.id || 'unknown';
    const identifier = (dto as any).email || (dto as any).phone || 'unknown';

    this.logger.log(
      `LOGIN SUCCESS | User ID: ${userId} | Identifier: ${identifier} | IP: ${ip} | Agent: ${userAgent}`,
    );

    return result;
  }

  @Post('forgot-password')
  @ApiBody({ 
    schema: {
      type: 'object',
      properties: {
        phone: { type: 'string', example: '0999123456'}
      },
      required: ['phone'],
      example: {
        phone: '0999123456'
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'تم إنشاء الكود وإرساله',
    schema: {
      example: {
        message: 'Verification code generated',
        data: {} 
      }
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'تم طلب كود مؤخراً، يرجى الانتظار',
    schema: {
      example: {
        statusCode: 400,
        message: 'يرجى الانتظار 5 دقائق قبل طلب كود جديد'
      }
    }
  })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post('verify-reset-code')
  @ApiBody({ 
    schema: {
      type: 'object',
      properties: {
        phone: { type: 'string', example: '0999123456' },
        code: { type: 'string', example: '123456'}
      },
      required: ['phone', 'code'],
      example: {
        phone: '0999123456',
        code: '123456'
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'تم التحقق من الكود بنجاح',
    schema: {
      example: {
        message: 'Code verified successfully',
        data: {}
      }
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'كود غير صحيح أو منتهي الصلاحية',
    schema: {
      example: {
        statusCode: 400,
        message: 'Invalid verification code' 
      }
    }
  })
  verifyResetCode(@Body() dto: VerifyResetCodeDto) {
    return this.authService.verifyResetCode(dto);
  }

  @Post('reset-password')
  @ApiBody({ 
    schema: {
      type: 'object',
      properties: {
        phone: { type: 'string', example: '0999123456' },
        newPassword: { type: 'string', example: 'NewSecurePassword123!'}
      },
      required: ['phone', 'newPassword'],
      example: {
        phone: '0999123456',
        newPassword: 'NewSecurePassword123!'
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'تم تغيير كلمة المرور بنجاح',
    schema: {
      example: {
        message: 'Password reset successfully',
        data: {}
      }
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'لم يتم التحقق من الكود أولاً',
    schema: {
      example: {
        statusCode: 400,
        message: 'Verification required before resetting password'
      }
    }
  })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }
  



  @Get('admin/dashboard-stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiResponse({
    status: 200,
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
    return {
      message: 'Dashboard stats retrieved successfully',
      data: stats,
    };
  }

  @Delete('account')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'حذف الحساب نهائياً',
    description: 'يقوم بحذف الحساب وجميع البيانات المرتبطة به (الإعلانات، المراجعات، المكتب). يتطلب تأكيد كلمة المرور الحالية.',
  })
  @ApiBody({
    type: DeleteAccountDto,
    schema: {
      example: {
        password: 'Password123',
      },
    },
  })
  @ApiResponse({
    status: 200,
    schema: {
      example: {
        message: 'تم حذف الحساب نهائياً',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'كلمة المرور غير صحيحة',
    schema: {
      example: {
        statusCode: 400,
        message: 'كلمة المرور غير صحيحة',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'غير مصرح (التوكن غير صالح)',
  })
  async deleteAccount(
    @Req() req: any,
    @Body() dto: DeleteAccountDto,
  ) {
    return this.authService.deleteAccount(req.user.userId, dto.password);
  }
}
