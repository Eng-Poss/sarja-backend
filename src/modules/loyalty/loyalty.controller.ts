import {
  Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/ roles.guard'; // لاحظ المسافة في اسم الملف
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { LoyaltyService } from './loyalty.service';
import { ClaimFuelQrDto } from '../dto/claim-fuel-qr.dto';
import { ReportFuelQrDto } from '../dto/generate-fuel-qr.dto';
import { VerifyRedemptionDto } from '../dto/verify-redemption.dto';
import { CreateWorkerDto } from '../dto/create-worker.dto';
import { UpdateWorkerDto } from '../dto/update-worker.dto';

const SIG = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
const FUEL_QR = `v1|3f2b8c1e-5a7d-4e9a-8b3c-1d2e3f4a5b6c|7b2f5e9a-1c3d-4e5f-8a9b-0c1d2e3f4a5b|gasoline|12.50|1760780000|${SIG}`;
const REDEEM_QR = `v1|redeem|a1b2c3d4-1111-4222-8333-444455556666|7b2f5e9a-1c3d-4e5f-8a9b-0c1d2e3f4a5b|c9d8e7f6-aaaa-4bbb-8ccc-ddddeeeeffff|1760790000|${SIG}`;
const UUID_EX = '7b2f5e9a-1c3d-4e5f-8a9b-0c1d2e3f4a5b';
const REWARD_ID = 'c9d8e7f6-aaaa-4bbb-8ccc-ddddeeeeffff';
const REDEMPTION_ID = 'a1b2c3d4-1111-4222-8333-444455556666';
const OUTLET_ID = 'e1f2a3b4-1111-4222-8333-444455556666';
const WORKER_ID = 'd4d4d4d4-1111-4222-8333-444455556666';

@ApiTags('Loyalty')
@ApiBearerAuth()
@Controller('loyalty')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LoyaltyController {
  constructor(private readonly loyalty: LoyaltyService) {}

  // ======================= الزبون (role: user) =======================

  @Get('me/balance') @Roles(UserRole.user)
  @ApiResponse({
    status: 200, description: 'الرصيد المؤكد',
    schema: { example: { balance: 120, totalEarned: 200, totalRedeemed: 80 } },
  })
  balance(@CurrentUser('sub') id: string) { return this.loyalty.myBalance(id); }

  @Get('me/redeem-key') @Roles(UserRole.user)
  @ApiResponse({
    status: 200, description: 'مفتاح توقيع QR الاستبدال. يُجلب عند كل تسجيل دخول ويُخزَّن في Secure Storage',
    schema: { example: { redeemKey: SIG } },
  })
  redeemKey(@CurrentUser('sub') id: string) { return this.loyalty.myRedeemKey(id); }

  @Get('rewards') @Roles(UserRole.user)
  @ApiQuery({ name: 'affordable', required: false, example: 'true', description: 'true = المكافآت التي يكفيها رصيده فقط' })
  @ApiResponse({
    status: 200,
    description: 'خزّنه محليًا. Offline يعرض التطبيق المخزَّن ويحسب القابل للاستبدال من آخر رصيد معروف، ويعرض updatedAt',
    schema: {
      example: {
        balance: 120,
        rewards: [
          { id: REWARD_ID, title: '5 لتر بنزين', description: 'تعبئة مجانية', imageUrl: null, category: 'fuel', pointsCost: 50, affordable: true, missingPoints: 0 },
          { id: 'f0f0f0f0-aaaa-4bbb-8ccc-ddddeeeeffff', title: 'قهوة', description: null, imageUrl: null, category: 'grocery', pointsCost: 200, affordable: false, missingPoints: 80 },
        ],
        updatedAt: '2026-10-19T10:00:00.000Z',
      },
    },
  })
  rewards(@CurrentUser('sub') id: string, @Query('affordable') affordable?: string) {
    return this.loyalty.listRewards(id, affordable === 'true');
  }

  @Post('fuel/claim') @Roles(UserRole.user)
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        qrCodeData: { type: 'string', description: 'نص الـ QR كما مُسح بدون أي تعديل' },
        scannedAt: { type: 'number', description: 'وقت المسح بالثواني (اختياري)' },
      },
      required: ['qrCodeData'],
      example: { qrCodeData: FUEL_QR, scannedAt: 1760790000 },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'claimed = تمت المطالبة. أو { "status": "awaiting_report" } = العامل لم يبلّغ بعد، أبقِه في الطابور وأعد المحاولة لاحقًا (ليس خطأ)',
    schema: { example: { status: 'claimed', points: 12 } },
  })
  @ApiResponse({ status: 400, description: 'QR expired أو Bad QR format: احذفه من الطابور', schema: { example: { statusCode: 400, message: 'QR expired' } } })
  @ApiResponse({ status: 403, description: 'Invalid signature أو QR data mismatch: احذفه من الطابور', schema: { example: { statusCode: 403, message: 'QR data mismatch' } } })
  @ApiResponse({ status: 409, description: 'استلمه غيرك: احذفه من الطابور', schema: { example: { statusCode: 409, message: 'QR already claimed' } } })
  claim(@CurrentUser('sub') id: string, @Body() dto: ClaimFuelQrDto) {
    return this.loyalty.claimFuelQr(id, dto);
  }

  // ======================= العامل (role: worker) =======================

  @Get('worker/me') @Roles(UserRole.worker)
  @ApiResponse({
    status: 200, description: 'بيانات العامل. signingKey يُخزَّن في Secure Storage بعد الدخول',
    schema: { example: { userId: UUID_EX, outletId: OUTLET_ID, outletName: 'كازية سرجة', outletType: 'gas_station', signingKey: SIG } },
  })
  workerMe(@CurrentUser('sub') id: string) { return this.loyalty.workerProfile(id); }

  @Post('fuel/report') @Roles(UserRole.worker)
  @ApiBody({
    schema: {
      type: 'object',
      properties: { qrCodeData: { type: 'string', description: 'v1|qrId|workerUserId|fuelType|liters|generatedAt|signature' } },
      required: ['qrCodeData'],
      example: { qrCodeData: FUEL_QR },
    },
  })
  @ApiResponse({ status: 201, description: 'تم التسجيل. آمن للتكرار', schema: { example: { ok: true } } })
  @ApiResponse({ status: 400, description: 'Bad QR format أو Liters out of allowed range', schema: { example: { statusCode: 400, message: 'Liters out of allowed range' } } })
  @ApiResponse({ status: 403, description: 'Invalid signature أو Not your QR', schema: { example: { statusCode: 403, message: 'Invalid signature' } } })
  @ApiResponse({ status: 409, description: 'نفس qrId بنص مختلف', schema: { example: { statusCode: 409, message: 'QR id reused with different data' } } })
  report(@CurrentUser('sub') id: string, @Body() dto: ReportFuelQrDto) {
    return this.loyalty.reportFuelQr(id, dto.qrCodeData);
  }

  @Post('redemptions/verify') @Roles(UserRole.worker)
  @ApiBody({
    schema: {
      type: 'object',
      properties: { qrCodeData: { type: 'string', description: 'v1|redeem|redeemId|userId|rewardId|createdAt|signature' } },
      required: ['qrCodeData'],
      example: { qrCodeData: REDEEM_QR },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'يحتاج اتصالًا بالنت. سلّم المكافأة عند هذا الرد فقط. repeated:true تعني أن الطلب أُعيد ولم يُخصم ثانية',
    schema: {
      example: {
        redemptionId: REDEMPTION_ID, status: 'verified', pointsUsed: 50,
        reward: { id: REWARD_ID, title: '5 لتر بنزين', category: 'fuel' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'لا تسلّم: Insufficient points أو Out of stock أو Redeem QR expired', schema: { example: { statusCode: 400, message: 'Insufficient points' } } })
  @ApiResponse({ status: 403, description: 'لا تسلّم: Invalid signature أو Reward not available at this outlet', schema: { example: { statusCode: 403, message: 'Reward not available at this outlet' } } })
  @ApiResponse({ status: 409, description: 'لا تسلّم: استُخدم من قبل', schema: { example: { statusCode: 409, message: 'QR already used' } } })
  verify(@CurrentUser('sub') id: string, @Body() dto: VerifyRedemptionDto) {
    return this.loyalty.verifyRedemption(id, dto.qrCodeData);
  }

  @Post('redemptions/:id/complete') @Roles(UserRole.worker)
  @ApiResponse({
    status: 201, description: 'المعرّف هو redemptionId من رد verify',
    schema: { example: { redemptionId: REDEMPTION_ID, status: 'completed' } },
  })
  @ApiResponse({ status: 409, description: 'لا يمكن إكمالها', schema: { example: { statusCode: 409, message: 'Redemption cannot be completed' } } })
  complete(@CurrentUser('sub') id: string, @Param('id', ParseUUIDPipe) rid: string) {
    return this.loyalty.completeRedemption(id, rid);
  }

  // ======================= الأدمن (role: admin) =======================

  @Get('admin/workers') @Roles(UserRole.admin)
  @ApiResponse({
    status: 200, description: 'قائمة العمال',
    schema: {
      example: [{
        workerId: WORKER_ID, userId: UUID_EX, phone: '0988000111', firstName: 'أحمد', lastName: 'العامل',
        isActive: true, outlet: { id: OUTLET_ID, name: 'كازية سرجة', type: 'gas_station' },
      }],
    },
  })
  workers() { return this.loyalty.listWorkers(); }

  @Post('admin/workers') @Roles(UserRole.admin)
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        phone: { type: 'string' },
        password: { type: 'string', minLength: 8 },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        outletType: { type: 'string', enum: ['gas_station', 'grocery_store'], description: 'اختياري. الافتراضي gas_station' },
      },
      required: ['phone', 'password'],
      example: { phone: '0988000111', password: 'Worker@1234', firstName: 'أحمد', lastName: 'العامل' },
    },
  })
  @ApiResponse({ status: 201, description: 'تم الإنشاء. لا تُعاد كلمة المرور', schema: { example: { workerId: WORKER_ID, userId: UUID_EX, phone: '0988000111' } } })
  @ApiResponse({ status: 409, description: 'الرقم مستخدم', schema: { example: { statusCode: 409, message: 'Phone already in use' } } })
  createWorker(@Body() dto: CreateWorkerDto) {
    return this.loyalty.createWorker(dto);
  }
  @Patch('admin/workers/:id') @Roles(UserRole.admin)
  @ApiBody({
    schema: {
      type: 'object',
      properties: { isActive: { type: 'boolean' } },
      required: ['isActive'],
      example: { isActive: false },
    },
  })
  @ApiResponse({
    status: 200, description: 'المعرّف هو workerId. التعطيل يُسقط جلسات العامل فورًا، والتفعيل يتطلب منه تسجيل دخول جديد',
    schema: { example: { workerId: WORKER_ID, isActive: false } },
  })
  updateWorker(@Param('id', ParseUUIDPipe) wid: string, @Body() dto: UpdateWorkerDto) {
    return this.loyalty.updateWorker(wid, dto);
  }
}