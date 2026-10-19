import {
  BadRequestException, ConflictException, ForbiddenException,
  Injectable, Logger, NotFoundException,
} from '@nestjs/common';
import {
  OutletType, PointTransactionType, RedemptionStatus, RewardCategory,
  TransactionStatus, UserRole, UserStatus,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { ClaimFuelQrDto } from '../dto/claim-fuel-qr.dto';
import { CreateWorkerDto } from '../dto/create-worker.dto';
import { UpdateWorkerDto } from '../dto/update-worker.dto';
import {
  calcPoints, deriveRedeemKey, parseFuelQr, parseRedeemQr, verifyHmac,
} from '../dto/qr.util';

const FUEL_QR_TTL = 30 * 86400;   // الزبون غالبًا Offline، فالمدة طويلة
const REDEEM_QR_TTL = 86400;
const FUTURE_SKEW = 300;
const MAX_LITERS_PER_QR = 200;    // عدّله حسب أكبر خزان عندكم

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
      where: { userId }, include: { outlet: true },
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
      userId, outletId: w.outletId, outletName: w.outlet.name,
      outletType: w.outlet.type, signingKey: w.signingKey,
    };
  }

  // بلاغ العامل عن QR ولّده (يُرسل عند توفر النت)
  async reportFuelQr(workerUserId: string, qrCodeData: string) {
    const w = await this.activeWorker(workerUserId);
    const qr = parseFuelQr(qrCodeData);

    if (qr.workerId !== workerUserId) throw new ForbiddenException('Not your QR');
    if (!verifyHmac(qr.canonical, qr.signature, w.signingKey)) {
      throw new ForbiddenException('Invalid signature');
    }
    if (qr.generatedAt > Math.floor(Date.now() / 1000) + FUTURE_SKEW) {
      throw new BadRequestException('Invalid timestamp');
    }

    const litersNum = Number(qr.liters);
    if (litersNum <= 0 || litersNum > MAX_LITERS_PER_QR) {
      throw new BadRequestException('Liters out of allowed range');
    }

    try {
      await this.prisma.fuelTransaction.create({
        data: {
          qrId: qr.qrId, qrCodeData, signature: qr.signature,
          fuelType: qr.fuelType, liters: qr.liters,
          pointsEarned: calcPoints(qr.fuelType, qr.liters), // تُثبَّت لحظة البلاغ
          generatedAt: new Date(qr.generatedAt * 1000),
          expiresAt: new Date((qr.generatedAt + FUEL_QR_TTL) * 1000),
          outletId: w.outletId, workerId: workerUserId,
        },
      });
    } catch (e) {
      const ex = await this.prisma.fuelTransaction.findUnique({ where: { qrId: qr.qrId } });
      if (!ex) throw e;
      if (ex.qrCodeData !== qrCodeData) {
        throw new ConflictException('QR id reused with different data');
      }
      // نفس البلاغ أُعيد إرساله: آمن
    }
    return { ok: true };
  }

  // الاستبدال: العامل يمسح QR الزبون، والباك إند يتحقق ويخصم لحظتها
  async verifyRedemption(workerUserId: string, qrCodeData: string) {
    const w = await this.activeWorker(workerUserId);
    const qr = parseRedeemQr(qrCodeData);

    const nowSec = Math.floor(Date.now() / 1000);
    if (qr.createdAt > nowSec + FUTURE_SKEW || nowSec - qr.createdAt > REDEEM_QR_TTL) {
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
      id: string; qrCodeData: string; verifiedById: string | null;
      status: RedemptionStatus; pointsUsed: number;
    }) => {
      if (ex.qrCodeData !== qrCodeData || ex.verifiedById !== workerUserId) {
        throw new ConflictException('QR already used');
      }
      return { redemptionId: ex.id, status: ex.status, pointsUsed: ex.pointsUsed, repeated: true };
    };
    const prev = await this.prisma.rewardRedemption.findUnique({ where: { id: qr.redeemId } });
    if (prev) return answerExisting(prev);

    const reward = await this.prisma.reward.findUnique({ where: { id: qr.rewardId } });
    if (!reward || !reward.isActive) throw new NotFoundException('Reward not available');

    // مكافآت الوقود تُسلَّم في الكازية، ومكافآت البقالة في الكشك
    const needType = reward.category === RewardCategory.fuel
      ? OutletType.gas_station : OutletType.grocery_store;
    if (w.outlet.type !== needType) {
      throw new ForbiddenException('Reward not available at this outlet');
    }

    try {
      return await this.prisma.$transaction(async (db) => {
        const bal = await db.pointsBalance.findUnique({ where: { userId: user.id } });
        if (!bal) throw new BadRequestException('Insufficient points');

        // الشرط داخل الـ update يمنع سباق خصمين متزامنين
        const dec = await db.pointsBalance.updateMany({
          where: { id: bal.id, balance: { gte: reward.pointsCost } },
          data: {
            balance: { decrement: reward.pointsCost },
            totalRedeemed: { increment: reward.pointsCost },
          },
        });
        if (dec.count === 0) throw new BadRequestException('Insufficient points');

        if (reward.stock !== null) {
          const s = await db.reward.updateMany({
            where: { id: reward.id, stock: { gt: 0 } },
            data: { stock: { decrement: 1 } },
          });
          if (s.count === 0) throw new BadRequestException('Out of stock');
        }

        const r = await db.rewardRedemption.create({
          data: {
            id: qr.redeemId, balanceId: bal.id, rewardId: reward.id,
            pointsUsed: reward.pointsCost, qrCodeData, signature: qr.signature,
            status: RedemptionStatus.verified, outletId: w.outletId,
            verifiedById: workerUserId, verifiedAt: new Date(),
          },
        });
        await db.pointTransaction.create({
          data: {
            balanceId: bal.id, type: PointTransactionType.redeemed,
            points: -reward.pointsCost, description: `استبدال: ${reward.title}`,
            referenceId: r.id, referenceType: 'reward_redemption',
          },
        });
        return {
          redemptionId: r.id, status: r.status, pointsUsed: reward.pointsCost,
          reward: { id: reward.id, title: reward.title, category: reward.category },
        };
      });
    } catch (e) {
      const ex = await this.prisma.rewardRedemption.findUnique({ where: { id: qr.redeemId } });
      if (ex) return answerExisting(ex);
      throw e;
    }
  }

  // العامل يؤكد أنه سلّم المكافأة
  async completeRedemption(workerUserId: string, id: string) {
    await this.activeWorker(workerUserId);
    const upd = await this.prisma.rewardRedemption.updateMany({
      where: { id, status: RedemptionStatus.verified, verifiedById: workerUserId },
      data: { status: RedemptionStatus.completed, completedAt: new Date() },
    });
    if (upd.count === 0) {
      const ex = await this.prisma.rewardRedemption.findUnique({ where: { id } });
      if (ex?.status === RedemptionStatus.completed && ex.verifiedById === workerUserId) {
        return { redemptionId: id, status: 'completed' };
      }
      throw new ConflictException('Redemption cannot be completed');
    }
    return { redemptionId: id, status: 'completed' };
  }

  // ================= الزبون =================
  async claimFuelQr(customerId: string, dto: ClaimFuelQrDto) {
    const qr = parseFuelQr(dto.qrCodeData);
    const tx = await this.prisma.fuelTransaction.findUnique({ where: { qrId: qr.qrId } });

    // العامل لم يبلّغ بعد: نتحقق من التوقيع أولًا حتى لا يبقى QR مزوَّر عالقًا في طابور الزبون
    if (!tx) {
      const signer = await this.prisma.outletWorker.findUnique({
        where: { userId: qr.workerId },
      });
      if (!signer || !verifyHmac(qr.canonical, qr.signature, signer.signingKey)) {
        throw new ForbiddenException('Invalid signature');
      }
      return { status: 'awaiting_report' as const };
    }

    if (tx.qrCodeData !== dto.qrCodeData) {
      this.logger.warn(`QR tamper attempt: user=${customerId} qr=${qr.qrId}`);
      throw new ForbiddenException('QR data mismatch');
    }
    if (tx.workerId === customerId) throw new ForbiddenException('Worker cannot claim own QR');

    if (tx.status === TransactionStatus.claimed) {
      if (tx.customerId === customerId) {
        return { status: 'claimed' as const, points: tx.pointsEarned };
      }
      throw new ConflictException('QR already claimed');
    }
    if (tx.expiresAt < new Date()) throw new BadRequestException('QR expired');

    return this.prisma.$transaction(async (db) => {
      // الحرق الذرّي: طلبان متزامنان لا ينجح منهما إلا واحد
      const burn = await db.fuelTransaction.updateMany({
        where: { id: tx.id, status: TransactionStatus.pending },
        data: {
          status: TransactionStatus.claimed, customerId, claimedAt: new Date(),
          scannedAt: dto.scannedAt ? new Date(dto.scannedAt * 1000) : null,
        },
      });
      if (burn.count === 0) throw new ConflictException('QR already claimed');

      const bal = await db.pointsBalance.upsert({
        where: { userId: customerId },
        create: { userId: customerId, balance: tx.pointsEarned, totalEarned: tx.pointsEarned },
        update: {
          balance: { increment: tx.pointsEarned },
          totalEarned: { increment: tx.pointsEarned },
        },
      });
      await db.pointTransaction.create({
        data: {
          balanceId: bal.id, type: PointTransactionType.earned, points: tx.pointsEarned,
          description: `تعبئة ${tx.liters} لتر`,
          referenceId: tx.id, referenceType: 'fuel_transaction',
        },
      });
      return { status: 'claimed' as const, points: tx.pointsEarned };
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

  // يأخذه الزبون عند تسجيل الدخول ويخزّنه في Secure Storage ليوقّع به QR الاستبدال Offline
  async myRedeemKey(userId: string) {
    const u = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId }, select: { tokenVersion: true },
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
      workerId: w.id, userId: w.userId, phone: w.user.phone,
      firstName: w.user.firstName, lastName: w.user.lastName,
      isActive: w.isActive, outlet: w.outlet,
    }));
  }

  async createWorker(dto: CreateWorkerDto) {
    const type = dto.outletType ?? OutletType.gas_station;
    const outlet = await this.prisma.outlet.findFirst({ where: { type, isActive: true } });
    if (!outlet) throw new BadRequestException('No active outlet of this type');

    if (await this.prisma.user.findUnique({ where: { phone: dto.phone } })) {
      throw new ConflictException('Phone already in use');
    }

    const password = await bcrypt.hash(dto.password, 10);
    return this.prisma.$transaction(async (db) => {
      const user = await db.user.create({
        data: {
          firstName: dto.firstName ?? 'عامل', lastName: dto.lastName ?? outlet.name,
          phone: dto.phone, location: outlet.address ?? outlet.name, password,
          role: UserRole.worker, isVerified: true, // الأدمن هو الضامن، بلا OTP
        },
      });
      const worker = await db.outletWorker.create({
        data: {
          userId: user.id, outletId: outlet.id,
          signingKey: randomBytes(32).toString('hex'),
        },
      });
      return { workerId: worker.id, userId: user.id, phone: user.phone };
    });
  }
  async updateWorker(workerId: string, dto: UpdateWorkerDto) {
    const w = await this.prisma.outletWorker.findUnique({ where: { id: workerId } });
    if (!w) throw new NotFoundException('Worker not found');

    await this.prisma.$transaction(async (db) => {
      await db.outletWorker.update({ where: { id: w.id }, data: { isActive: dto.isActive } });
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
}