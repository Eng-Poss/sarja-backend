import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  OutletType,
  PointTransactionType,
  RedemptionStatus,
  RewardCategory,
  TransactionStatus,
  UserRole,
  UserStatus,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { ClaimFuelQrDto } from '../dto/claim-fuel-qr.dto';
import { CreateWorkerDto } from '../dto/create-worker.dto';
import { UpdateWorkerDto } from '../dto/update-worker.dto';
import {
  calcPoints,
  deriveRedeemKey,
  parseFuelQr,
  parseRedeemQr,
  verifyHmac,
} from '../dto/qr.util';
// ==========================================
// ⏱️ إعدادات الوقت وصلاحية الـ QR
// ==========================================
const FUEL_QR_TTL = 1 * 3600;           // ساعة واحدة: وقت كافٍ للزبون للوصول من بيته أو عمله إلى الكازية
const REDEEM_QR_TTL = 5 * 60;           // 5 دقائق فقط: الزبون يفتح التطبيق للعامل مباشرة، يمنع تماماً استخدام "لقطة شاشة"
const FUTURE_SKEW = 300;                // 5 دقائق: هامش سماح لاختلاف توقيت هواتف الأندرويد الرخيصة عن توقيت السيرفر
const MAX_LITERS_PER_QR = 200;          // أقصى كمية في التعبئة الواحدة (يكفي لسيارة عائلية كبيرة + جالون احتياطي)

// ==========================================
// 🛡️ حدود منع الغش (مضبوطة على الواقع السوري)
// ==========================================

// 1. حدود الزبون اليومية
const MAX_CLAIMS_PER_DAY = 5;           // 5 عمليات يومياً (كافي لسيارته، سيارة زوجته، وجالون مازوت)
const MAX_REDEMPTIONS_PER_DAY = 3;      // 3 استبدالات يومياً (يمنع استنزاف المكافآت بشكل آلي أو متعمد)

// 2. حدود البنزين (للسيارات الخاصة والنقل الخفيف)
// متوسط خزان السيارة 40-60 لتر. 200 لتر تعني تعبئة 3-4 سيارات يومياً، وهو حد واقعي وآمن.
const MAX_LITERS_GASOLINE_PER_DAY = 200;      
const MAX_POINTS_GASOLINE_PER_DAY = 2000;     // (200 لتر × 10 نقاط)

// 3. حدود المازوت/الديزل (للشاحنات الصغيرة "دينا"، والمولدات الكهربائية)
// 300 لتر حد منطقي يمنع التلاعب الضخم، ويغطي حاجة مولد أو شاحنة صغيرة ليوم واحد.
const MAX_LITERS_DIESEL_PER_DAY = 300;        
const MAX_POINTS_DIESEL_PER_DAY = 3000;       // (300 لتر × 10 نقاط)

// 4. حدود العامل (لمنع التلاعب أو استخدام السكربتات من داخل الكازية)
// العامل النشيط يخدم سيارة كل 1.5 - 2 دقيقة (حوالي 30-40 سيارة بالساعة كحد أقصى واقعي).
const MAX_QR_PER_HOUR_PER_WORKER = 40;        
// في وردة عمل كاملة (10-12 ساعة)، قد يخدم العامل 100-150 سيارة. 5000 لتر حد منطقي جداً للكازية المزدحمة.
const MAX_LITERS_PER_DAY_PER_WORKER = 5000;   

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;// ✅ حساب لتر الهدية: كل 100 لتر = 2 لتر هدية

function calculateGiftLiters(liters: number): number {
  return Math.floor(liters / 100) * 2;
}

@Injectable()
export class LoyaltyService {
  private readonly logger = new Logger(LoyaltyService.name);
  constructor(private readonly prisma: PrismaService) {}

  private get master() {
    const m = process.env.REDEEM_MASTER_SECRET;
    if (!m) throw new Error('REDEEM_MASTER_SECRET is not set');
    return m;
  }

  private async activeWorker(userId: string) {
    const w = await this.prisma.outletWorker.findUnique({
      where: { userId },
      include: { outlet: true },
    });
    if (!w || !w.isActive || !w.outlet.isActive) {
      throw new ForbiddenException('Not an active worker');
    }
    return w;
  }

  // ================= العامل =================
  async workerProfile(userId: string) {
    const w = await this.activeWorker(userId);
    return {
      userId,
      outletId: w.outletId,
      outletName: w.outlet.name,
      outletType: w.outlet.type,
      signingKey: w.signingKey,
    };
  }

  async reportFuelQr(workerUserId: string, qrCodeData: string) {
    const w = await this.activeWorker(workerUserId);
    const qr = parseFuelQr(qrCodeData);

    if (qr.workerId !== workerUserId)
      throw new ForbiddenException('Not your QR');
    if (!verifyHmac(qr.canonical, qr.signature, w.signingKey)) {
      throw new ForbiddenException('Invalid signature');
    }
    if (qr.generatedAt > Math.floor(Date.now() / 1000) + FUTURE_SKEW) {
      throw new BadRequestException('Invalid timestamp');
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (qr.generatedAt + FUEL_QR_TTL < nowSec) {
      throw new BadRequestException('QR expired before reporting');
    }
    const litersNum = Number(qr.liters);
    if (litersNum <= 0 || litersNum > MAX_LITERS_PER_QR) {
      throw new BadRequestException('Liters out of allowed range');
    }

    // إعادة إرسال نفس البلاغ آمنة ولا تدخل في حساب الحدود
    const existing = await this.prisma.fuelTransaction.findUnique({
      where: { qrId: qr.qrId },
    });
    if (existing) {
      if (existing.qrCodeData !== qrCodeData) {
        throw new ConflictException('QR id reused with different data');
      }
      return { ok: true };
    }

    // حدود العامل: النافذة بوقت توليد الـ QR وليس بوقت وصول البلاغ
    const genAt = new Date(qr.generatedAt * 1000);
    const [lastHour, lastDay] = await Promise.all([
      this.prisma.fuelTransaction.count({
        where: {
          workerId: workerUserId,
          generatedAt: { gt: new Date(genAt.getTime() - HOUR_MS), lte: genAt },
        },
      }),
      this.prisma.fuelTransaction.aggregate({
        where: {
          workerId: workerUserId,
          generatedAt: { gt: new Date(genAt.getTime() - DAY_MS), lte: genAt },
        },
        _sum: { liters: true },
      }),
    ]);
    if (
      lastHour >= MAX_QR_PER_HOUR_PER_WORKER ||
      Number(lastDay._sum.liters ?? 0) + litersNum >
        MAX_LITERS_PER_DAY_PER_WORKER
    ) {
      this.logger.warn(
        `Worker limit hit: worker=${workerUserId} qr=${qr.qrId}`,
      );
      throw new HttpException(
        'Worker QR limit exceeded',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    try {
      await this.prisma.fuelTransaction.create({
        data: {
          qrId: qr.qrId,
          qrCodeData,
          signature: qr.signature,
          fuelType: qr.fuelType,
          liters: qr.liters,
          pointsEarned: calcPoints(qr.fuelType, qr.liters),
          giftLiters: calculateGiftLiters(Number(qr.liters)),
          giftPoints: calculateGiftLiters(Number(qr.liters)) * 10,
          generatedAt: genAt,
          expiresAt: new Date((qr.generatedAt + FUEL_QR_TTL) * 1000),
          outletId: w.outletId,
          workerId: workerUserId,
        },
      });
    } catch (e) {
      const ex = await this.prisma.fuelTransaction.findUnique({
        where: { qrId: qr.qrId },
      });
      if (!ex) throw e;
      if (ex.qrCodeData !== qrCodeData) {
        throw new ConflictException('QR id reused with different data');
      }
    }
    return { ok: true };
  }

  // العامل يمسح QR الزبون، والباك إند يتحقق ويخصم لحظتها
  async verifyRedemption(workerUserId: string, qrCodeData: string) {
    const w = await this.activeWorker(workerUserId);
    const qr = parseRedeemQr(qrCodeData);

    if (qr.userId === workerUserId) {
      throw new ForbiddenException('Worker cannot verify own redemption');
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      qr.createdAt > nowSec + FUTURE_SKEW ||
      nowSec - qr.createdAt > REDEEM_QR_TTL
    ) {
      throw new BadRequestException('Redeem QR expired');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: qr.userId },
      select: { id: true, tokenVersion: true, status: true },
    });
    if (!user || user.status !== UserStatus.active) {
      throw new ForbiddenException('Customer account not available');
    }
    const key = deriveRedeemKey(user.id, user.tokenVersion, this.master);
    if (!verifyHmac(qr.canonical, qr.signature, key)) {
      throw new ForbiddenException('Invalid signature');
    }

    const answerExisting = (ex: {
      id: string;
      qrCodeData: string;
      verifiedById: string | null;
      status: RedemptionStatus;
      pointsUsed: number;
    }) => {
      if (ex.qrCodeData !== qrCodeData || ex.verifiedById !== workerUserId) {
        throw new ConflictException('QR already used');
      }
      return {
        redemptionId: ex.id,
        status: ex.status,
        pointsUsed: ex.pointsUsed,
        repeated: true,
      };
    };
    const prev = await this.prisma.rewardRedemption.findUnique({
      where: { id: qr.redeemId },
    });
    if (prev) return answerExisting(prev);

    const reward = await this.prisma.reward.findUnique({
      where: { id: qr.rewardId },
    });
    if (!reward || !reward.isActive)
      throw new NotFoundException('Reward not available');

    // مكافآت الوقود تُسلَّم في الكازية، ومكافآت البقالة في الكشك
    const needType =
      reward.category === RewardCategory.fuel
        ? OutletType.gas_station
        : OutletType.grocery_store;
    if (w.outlet.type !== needType) {
      throw new ForbiddenException('Reward not available at this outlet');
    }

    try {
      return await this.prisma.$transaction(async (db) => {
        const bal = await db.pointsBalance.findUnique({
          where: { userId: user.id },
        });
        if (!bal) throw new BadRequestException('Insufficient points');

        // قفل صف الرصيد: يمنع طلبين متزامنين من تجاوز الحد اليومي
        await db.$queryRaw`SELECT id FROM points_balances WHERE id = ${bal.id} FOR UPDATE`;
        const todayCount = await db.rewardRedemption.count({
          where: {
            balanceId: bal.id,
            status: { not: RedemptionStatus.cancelled },
            verifiedAt: { gte: new Date(Date.now() - DAY_MS) },
          },
        });
        if (todayCount >= MAX_REDEMPTIONS_PER_DAY) {
          this.logger.warn(`Redeem daily limit: user=${user.id}`);
          throw new HttpException(
            'Daily redeem limit reached',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }

        const dec = await db.pointsBalance.updateMany({
          where: { id: bal.id, balance: { gte: reward.pointsCost } },
          data: {
            balance: { decrement: reward.pointsCost },
            totalRedeemed: { increment: reward.pointsCost },
          },
        });
        if (dec.count === 0)
          throw new BadRequestException('Insufficient points');

        if (reward.stock !== null) {
          const s = await db.reward.updateMany({
            where: { id: reward.id, stock: { gt: 0 } },
            data: { stock: { decrement: 1 } },
          });
          if (s.count === 0) throw new BadRequestException('Out of stock');
        }

        const r = await db.rewardRedemption.create({
          data: {
            id: qr.redeemId,
            balanceId: bal.id,
            rewardId: reward.id,
            pointsUsed: reward.pointsCost,
            qrCodeData,
            signature: qr.signature,
            status: RedemptionStatus.verified,
            outletId: w.outletId,
            verifiedById: workerUserId,
            verifiedAt: new Date(),
          },
        });
        await db.pointTransaction.create({
          data: {
            balanceId: bal.id,
            type: PointTransactionType.redeemed,
            points: -reward.pointsCost,
            description: `استبدال: ${reward.title}`,
            referenceId: r.id,
            referenceType: 'reward_redemption',
          },
        });
        return {
          redemptionId: r.id,
          status: r.status,
          pointsUsed: reward.pointsCost,
          reward: {
            id: reward.id,
            title: reward.title,
            category: reward.category,
          },
        };
      });
    } catch (e) {
      const ex = await this.prisma.rewardRedemption.findUnique({
        where: { id: qr.redeemId },
      });
      if (ex) return answerExisting(ex);
      throw e;
    }
  }

  // ================= الزبون =================
  // ================= الزبون =================
  async claimFuelQr(customerId: string, dto: ClaimFuelQrDto) {
    const qr = parseFuelQr(dto.qrCodeData);
    const tx = await this.prisma.fuelTransaction.findUnique({
      where: { qrId: qr.qrId },
    });

    // العامل لم يبلّغ بعد: نتحقق من التوقيع ونشاط العامل والصلاحية حتى لا يبقى QR مزوَّر عالقًا في طابور الزبون
    if (!tx) {
      if (qr.workerId === customerId) {
        throw new ForbiddenException('Worker cannot claim own QR');
      }
      const nowSec = Math.floor(Date.now() / 1000);
      if (qr.generatedAt > nowSec + FUTURE_SKEW) {
        throw new BadRequestException('Invalid timestamp');
      }
      if (qr.generatedAt + FUEL_QR_TTL < nowSec) {
        throw new BadRequestException('QR expired');
      }
      const signer = await this.prisma.outletWorker.findUnique({
        where: { userId: qr.workerId },
        include: { outlet: true },
      });
      if (
        !signer ||
        !signer.isActive ||
        !signer.outlet.isActive ||
        !verifyHmac(qr.canonical, qr.signature, signer.signingKey)
      ) {
        throw new ForbiddenException('Invalid signature');
      }
      return { status: 'awaiting_report' as const };
    }

    if (tx.qrCodeData !== dto.qrCodeData) {
      this.logger.warn(`QR tamper attempt: user=${customerId} qr=${qr.qrId}`);
      throw new ForbiddenException('QR data mismatch');
    }
    if (tx.workerId === customerId)
      throw new ForbiddenException('Worker cannot claim own QR');

    if (tx.status === TransactionStatus.claimed) {
      if (tx.customerId === customerId) {
        return { status: 'claimed' as const, points: tx.pointsEarned };
      }
      throw new ConflictException('QR already claimed');
    }
    if (tx.expiresAt < new Date()) throw new BadRequestException('QR expired');

    return this.prisma.$transaction(async (db) => {
      // 1. قفل صف الرصيد: يمنع طلبين متزامنين من تجاوز الحد اليومي
      await db.pointsBalance.upsert({
        where: { userId: customerId },
        create: { userId: customerId },
        update: {},
      });
      await db.$queryRaw`SELECT id FROM points_balances WHERE user_id = ${customerId} FOR UPDATE`;

      // ✅ ✅ ✅ بداية التعديل الجديد: فحص الحدود حسب نوع الوقود ✅ ✅ ✅

      // أ. فحص عدد العمليات الكلي (ينطبق على البنزين والديزل معاً)
      const todayTotal = await db.fuelTransaction.aggregate({
        where: {
          customerId,
          status: TransactionStatus.claimed,
          claimedAt: { gte: new Date(Date.now() - DAY_MS) },
        },
        _count: { _all: true },
      });

      // ب. فحص إحصائيات البنزين اليوم
      const todayGasoline = await db.fuelTransaction.aggregate({
        where: {
          customerId,
          status: TransactionStatus.claimed,
          fuelType: 'gasoline',
          claimedAt: { gte: new Date(Date.now() - DAY_MS) },
        },
        _sum: { liters: true, pointsEarned: true },
      });

      // ج. فحص إحصائيات الديزل اليوم
      const todayDiesel = await db.fuelTransaction.aggregate({
        where: {
          customerId,
          status: TransactionStatus.claimed,
          fuelType: 'diesel',
          claimedAt: { gte: new Date(Date.now() - DAY_MS) },
        },
        _sum: { liters: true, pointsEarned: true },
      });

      // د. تحديد الحدود بناءً على نوع الوقود الحالي في هذا الـ QR
      const isDiesel = tx.fuelType === 'diesel';
      const maxLiters = isDiesel
        ? MAX_LITERS_DIESEL_PER_DAY
        : MAX_LITERS_GASOLINE_PER_DAY;
      const maxPoints = isDiesel
        ? MAX_POINTS_DIESEL_PER_DAY
        : MAX_POINTS_GASOLINE_PER_DAY;

      const todayLiters = Number(
        (isDiesel ? todayDiesel._sum.liters : todayGasoline._sum.liters) ?? 0,
      );
      const todayPoints = Number(
        (isDiesel
          ? todayDiesel._sum.pointsEarned
          : todayGasoline._sum.pointsEarned) ?? 0,
      );

      // هـ. التحقق النهائي من الحدود الثلاثة
      if (
        todayTotal._count._all >= MAX_CLAIMS_PER_DAY ||
        todayLiters + Number(tx.liters) > maxLiters ||
        todayPoints + tx.pointsEarned > maxPoints
      ) {
        this.logger.warn(
          `Claim daily limit: user=${customerId} fuel=${tx.fuelType} qr=${qr.qrId}`,
        );
        throw new HttpException(
          'Daily claim limit reached',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      // ✅ ✅ ✅ نهاية التعديل الجديد ✅ ✅ ✅

      // 2. الحرق الذرّي: طلبان متزامنان لا ينجح منهما إلا واحد
      const burn = await db.fuelTransaction.updateMany({
        where: { id: tx.id, status: TransactionStatus.pending },
        data: {
          status: TransactionStatus.claimed,
          customerId,
          claimedAt: new Date(),
          scannedAt: dto.scannedAt ? new Date(dto.scannedAt * 1000) : null,
        },
      });
      if (burn.count === 0) throw new ConflictException('QR already claimed');

// حساب الهدايا ديناميكياً (كل 100 لتر = 2 لتر هدية = 20 نقطة)
const giftLiters = Math.floor(Number(tx.liters) / 100) * 2;
const giftPoints = giftLiters * 10;
const totalPoints = tx.pointsEarned + giftPoints;
const bal = await db.pointsBalance.update({
  where: { userId: customerId },
  data: {
    balance: { increment: totalPoints },
    totalEarned: { increment: totalPoints },
  },
});

  // تسجيل المعاملة
  await db.pointTransaction.create({
    data: {
    balanceId: bal.id,
    type: PointTransactionType.earned,
    points: totalPoints,
    description: `تعبئة ${Number(tx.liters)} لتر + ${Number(tx.giftLiters)} لتر هدية`,
    referenceId: tx.id,
    referenceType: 'fuel_transaction',
  },
});
    return { 
      status: 'claimed' as const, 
      points: totalPoints,  // بدلاً من tx.pointsEarned
      giftPoints: giftPoints,
      giftLiters: giftLiters
    };
    });
  }

  async myBalance(userId: string) {
    const b = await this.prisma.pointsBalance.findUnique({ where: { userId } });
    return {
      balance: b?.balance ?? 0,
      totalEarned: b?.totalEarned ?? 0,
      totalRedeemed: b?.totalRedeemed ?? 0,
    };
  }

  async myRedeemKey(userId: string) {
    const u = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { tokenVersion: true },
    });
    return { redeemKey: deriveRedeemKey(userId, u.tokenVersion, this.master) };
  }

  async listRewards(userId: string, onlyAffordable = false) {
    const { balance } = await this.myBalance(userId);
    const rows = await this.prisma.reward.findMany({
      where: { isActive: true, OR: [{ stock: null }, { stock: { gt: 0 } }] },
      orderBy: { pointsCost: 'asc' },
    });
    const rewards = rows
      .map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        imageUrl: r.imageUrl,
        category: r.category,
        pointsCost: r.pointsCost,
        affordable: r.pointsCost <= balance,
        missingPoints: Math.max(0, r.pointsCost - balance),
      }))
      .filter((r) => !onlyAffordable || r.affordable);
    return { balance, rewards, updatedAt: new Date().toISOString() };
  }

  // ================= الأدمن =================
  async listWorkers() {
    const rows = await this.prisma.outletWorker.findMany({
      include: {
        user: { select: { phone: true, firstName: true, lastName: true } },
        outlet: { select: { id: true, name: true, type: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((w) => ({
      workerId: w.id,
      userId: w.userId,
      phone: w.user.phone,
      firstName: w.user.firstName,
      lastName: w.user.lastName,
      isActive: w.isActive,
      outlet: w.outlet,
    }));
  }

  async createWorker(dto: CreateWorkerDto) {
    const type = dto.outletType ?? OutletType.gas_station;
    const outlet = await this.prisma.outlet.findFirst({
      where: { type, isActive: true },
    });
    if (!outlet) throw new BadRequestException('No active outlet of this type');
    if (await this.prisma.user.findUnique({ where: { phone: dto.phone } })) {
      throw new ConflictException('Phone already in use');
    }

    const password = await bcrypt.hash(dto.password, 10);
    return this.prisma.$transaction(async (db) => {
      const user = await db.user.create({
        data: {
          firstName: dto.firstName ?? 'عامل',
          lastName: dto.lastName ?? outlet.name,
          phone: dto.phone,
          location: outlet.address ?? outlet.name,
          password,
          role: UserRole.worker,
          isVerified: true, // الأدمن هو الضامن، بلا OTP
        },
      });
      const worker = await db.outletWorker.create({
        data: {
          userId: user.id,
          outletId: outlet.id,
          signingKey: randomBytes(32).toString('hex'),
        },
      });
      return { workerId: worker.id, userId: user.id, phone: user.phone };
    });
  }

  async updateWorker(workerId: string, dto: UpdateWorkerDto) {
    const w = await this.prisma.outletWorker.findUnique({
      where: { id: workerId },
    });
    if (!w) throw new NotFoundException('Worker not found');

    await this.prisma.$transaction(async (db) => {
      await db.outletWorker.update({
        where: { id: w.id },
        data: {
          isActive: dto.isActive,
          ...(dto.isActive === true &&
            w.isActive === false && {
              signingKey: randomBytes(32).toString('hex'),
            }),
        },
      });
      await db.user.update({
        where: { id: w.userId },
        data: {
          status: dto.isActive ? UserStatus.active : UserStatus.suspended,
          tokenVersion: { increment: 1 }, // يُسقط الجلسات الحالية فورًا
        },
      });
    });
    return { workerId, isActive: dto.isActive };
  }

  // تقرير كشف الغش: لترات كل عامل، وأزواج (عامل، زبون) الأكثر تكرارًا
  async fraudReport(days = 7) {
    const since = new Date(Date.now() - days * DAY_MS);

    const [pairs, workers] = await Promise.all([
      this.prisma.fuelTransaction.groupBy({
        by: ['workerId', 'customerId'],
        where: { status: TransactionStatus.claimed, claimedAt: { gte: since } },
        _count: { _all: true },
        _sum: { liters: true, pointsEarned: true },
        orderBy: { _count: { id: 'desc' } },
        take: 20,
      }),
      this.prisma.fuelTransaction.groupBy({
        by: ['workerId'],
        where: { generatedAt: { gte: since } },
        _count: { _all: true },
        _sum: { liters: true },
      }),
    ]);

    const ids = new Set<string>();
    pairs.forEach((p) => {
      ids.add(p.workerId);
      if (p.customerId) ids.add(p.customerId);
    });
    workers.forEach((x) => ids.add(x.workerId));
    const users = await this.prisma.user.findMany({
      where: { id: { in: [...ids] } },
      select: { id: true, phone: true },
    });
    const phone = new Map(users.map((u) => [u.id, u.phone]));

    return {
      sinceDays: days,
      workers: workers.map((x) => ({
        workerPhone: phone.get(x.workerId),
        qrCount: x._count._all,
        liters: Number(x._sum.liters ?? 0),
      })),
      suspiciousPairs: pairs.map((p) => ({
        workerPhone: phone.get(p.workerId),
        customerPhone: p.customerId ? phone.get(p.customerId) : null,
        claims: p._count._all,
        liters: Number(p._sum.liters ?? 0),
        points: p._sum.pointsEarned ?? 0,
      })),
    };
  }
}
