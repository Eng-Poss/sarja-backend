import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard'; // لاحظ المسافة في اسم الملف
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { LoyaltyService } from './loyalty.service';
import { ClaimFuelQrDto } from '../dto/claim-fuel-qr.dto';
import { ReportFuelQrDto } from '../dto/generate-fuel-qr.dto';
import { VerifyRedemptionDto } from '../dto/verify-redemption.dto';
import { CreateWorkerDto } from '../dto/create-worker.dto';
import { UpdateWorkerDto } from '../dto/update-worker.dto';

const SIG = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
const UUID_EX = '7b2f5e9a-1c3d-4e5f-8a9b-0c1d2e3f4a5b';
const FUEL_QR = `v1|qrId|workerId|gasoline|150.00|timestamp|signature`;
const REDEEM_QR = `v1 | redeemId | userId | rewardId | timestamp | signature`;
const REWARD_ID = 'c9d8e7f6-aaaa-4bbb-8ccc-ddddeeeeffff';
const REDEMPTION_ID = 'a1b2c3d4-1111-4222-8333-444455556666';
const OUTLET_ID = 'e1f2a3b4-1111-4222-8333-444455556666';
const WORKER_ID = 'd4d4d4d4-1111-4222-8333-444455556666';

@ApiTags('Loyalty')
@ApiBearerAuth('access-token')
@Controller('loyalty')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LoyaltyController {
  constructor(private readonly loyalty: LoyaltyService) {}

  // ======================= الزبون =======================

  @Get('me/balance')
  @Roles(UserRole.user)
  @ApiResponse({
    status: 200,
    schema: { example: { balance: 120, totalEarned: 200, totalRedeemed: 80 } },
  })
  balance(@CurrentUser('sub') id: string) {
    return this.loyalty.myBalance(id);
  }

  @Get('me/redeem-key')
  @Roles(UserRole.user)
  @ApiResponse({ status: 200, schema: { example: { redeemKey: SIG } } })
  redeemKey(@CurrentUser('sub') id: string) {
    return this.loyalty.myRedeemKey(id);
  }

  @Get('rewards')
  @Roles(UserRole.user)
  @ApiQuery({ name: 'affordable', required: false, example: 'true' })
  @ApiResponse({
    status: 200,
    schema: {
      example: {
        balance: 120,
        rewards: [
          {
            id: REWARD_ID,
            title: '5 لتر بنزين',
            description: 'تعبئة مجانية',
            imageUrl: null,
            category: 'fuel',
            pointsCost: 50,
            affordable: true,
            missingPoints: 0,
          },
        ],
        updatedAt: '2026-10-19T10:00:00.000Z',
      },
    },
  })
  rewards(
    @CurrentUser('sub') id: string,
    @Query('affordable') affordable?: string,
  ) {
    return this.loyalty.listRewards(id, affordable === 'true');
  }

  @Post('fuel/claim')
  @Roles(UserRole.user)
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        qrCodeData: { type: 'string' },
        scannedAt: { type: 'number' },
      },
      required: ['qrCodeData'],
      example: { qrCodeData: FUEL_QR },
    },
  })
  @ApiResponse({
    status: 201,
    schema: { 
      example: { 
        status: 'claimed', 
        points: 1520, 
        giftPoints: 20, 
        giftLiters: 2 
      } 
    },
  })
  @ApiResponse({
    status: 400,
    schema: { example: { statusCode: 400, message: 'QR expired' } },
  })
  @ApiResponse({
    status: 403,
    schema: { example: { statusCode: 403, message: 'QR data mismatch' } },
  })
  @ApiResponse({
    status: 409,
    schema: { example: { statusCode: 409, message: 'QR already claimed' } },
  })
  @ApiResponse({
    status: 429,
    schema: {
      example: { statusCode: 429, message: 'Daily claim limit reached' },
    },
  })
  claim(@CurrentUser('sub') id: string, @Body() dto: ClaimFuelQrDto) {
    return this.loyalty.claimFuelQr(id, dto);
  }

  // ======================= العامل =======================

  @Get('worker/me')
  @Roles(UserRole.worker)
  @ApiResponse({
    status: 200,
    schema: {
      example: {
        userId: UUID_EX,
        outletId: OUTLET_ID,
        outletName: 'كازية سرجة',
        outletType: 'gas_station',
        signingKey: SIG,
      },
    },
  })
  workerMe(@CurrentUser('sub') id: string) {
    return this.loyalty.workerProfile(id);
  }

  @Post('fuel/report')
  @Roles(UserRole.worker)
  @ApiBody({
    schema: {
      type: 'object',
      properties: { qrCodeData: { type: 'string' } },
      required: ['qrCodeData'],
      example: { qrCodeData: FUEL_QR },
    },
  })
  @ApiResponse({ status: 201, schema: { example: { ok: true } } })
  @ApiResponse({
    status: 400,
    schema: {
      example: { statusCode: 400, message: 'Liters out of allowed range' },
    },
  })
  @ApiResponse({
    status: 403,
    schema: { example: { statusCode: 403, message: 'Invalid signature' } },
  })
  @ApiResponse({
    status: 409,
    schema: {
      example: { statusCode: 409, message: 'QR id reused with different data' },
    },
  })
  @ApiResponse({
    status: 422,
    schema: {
      example: { statusCode: 422, message: 'Worker QR limit exceeded' },
    },
  })
  report(@CurrentUser('sub') id: string, @Body() dto: ReportFuelQrDto) {
    return this.loyalty.reportFuelQr(id, dto.qrCodeData);
  }

  @Post('redemptions/verify')
  @Roles(UserRole.worker)
  @ApiBody({
    schema: {
      type: 'object',
      properties: { qrCodeData: { type: 'string' } },
      required: ['qrCodeData'],
      example: { qrCodeData: REDEEM_QR },
    },
  })
  @ApiResponse({
    status: 201,
    schema: {
      example: {
        redemptionId: REDEMPTION_ID,
        status: 'verified',
        pointsUsed: 50,
        reward: { id: REWARD_ID, title: '5 لتر بنزين', category: 'fuel' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    schema: { example: { statusCode: 400, message: 'Insufficient points' } },
  })
  @ApiResponse({
    status: 403,
    schema: { example: { statusCode: 403, message: 'Invalid signature' } },
  })
  @ApiResponse({
    status: 409,
    schema: { example: { statusCode: 409, message: 'QR already used' } },
  })
  @ApiResponse({
    status: 429,
    schema: {
      example: { statusCode: 429, message: 'Daily redeem limit reached' },
    },
  })
  verify(@CurrentUser('sub') id: string, @Body() dto: VerifyRedemptionDto) {
    return this.loyalty.verifyRedemption(id, dto.qrCodeData);
  }

  // ======================= الأدمن =======================

  @Get('admin/workers')
  @Roles(UserRole.admin)
  @ApiResponse({
    status: 200,
    schema: {
      example: [
        {
          workerId: WORKER_ID,
          userId: UUID_EX,
          phone: '0988000111',
          firstName: 'أحمد',
          lastName: 'العامل',
          isActive: true,
          outlet: { id: OUTLET_ID, name: 'كازية سرجة', type: 'gas_station' },
        },
      ],
    },
  })
  workers() {
    return this.loyalty.listWorkers();
  }

  @Post('admin/workers')
  @Roles(UserRole.admin)
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        phone: { type: 'string' },
        password: { type: 'string', minLength: 8 },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        outletType: { type: 'string', enum: ['gas_station', 'grocery_store'] },
      },
      required: ['phone', 'password'],
      example: {
        phone: '0988000111',
        password: 'Worker@1234',
        firstName: 'أحمد',
        lastName: 'العامل',
      },
    },
  })
  @ApiResponse({
    status: 201,
    schema: {
      example: { workerId: WORKER_ID, userId: UUID_EX, phone: '0988000111' },
    },
  })
  @ApiResponse({
    status: 409,
    schema: { example: { statusCode: 409, message: 'Phone already in use' } },
  })
  createWorker(@Body() dto: CreateWorkerDto) {
    return this.loyalty.createWorker(dto);
  }

  @Patch('admin/workers/:id')
  @Roles(UserRole.admin)
  @ApiBody({
    schema: {
      type: 'object',
      properties: { isActive: { type: 'boolean' } },
      required: ['isActive'],
      example: { isActive: false },
    },
  })
  @ApiResponse({
    status: 200,
    schema: { example: { workerId: WORKER_ID, isActive: false } },
  })
  updateWorker(
    @Param('id', ParseUUIDPipe) wid: string,
    @Body() dto: UpdateWorkerDto,
  ) {
    return this.loyalty.updateWorker(wid, dto);
  }

  @Get('admin/fraud-report')
  @Roles(UserRole.admin)
  fraudReport(@Query('days') days?: string) {
    return this.loyalty.fraudReport(
      Math.min(Math.max(Number(days) || 7, 1), 90),
    );
  }
}
