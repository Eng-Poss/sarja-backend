import { BadRequestException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HEX64 = /^[0-9a-f]{64}$/;

export type Fuel = 'gasoline' | 'diesel';

// v1|qrId|workerUserId|fuelType|liters|generatedAt|signature
export function parseFuelQr(raw: string) {
  const p = raw.split('|');
  if (p.length !== 7 || p[0] !== 'v1')
    throw new BadRequestException('Bad QR format');
  const [, qrId, workerId, fuelType, liters, generatedAt, signature] = p;
  if (
    !UUID.test(qrId) ||
    !UUID.test(workerId) ||
    !['gasoline', 'diesel'].includes(fuelType) ||
    !/^\d{1,6}\.\d{2}$/.test(liters) ||
    !/^\d{10}$/.test(generatedAt) ||
    !HEX64.test(signature)
  )
    throw new BadRequestException('Bad QR format');
  return {
    qrId,
    workerId,
    fuelType: fuelType as Fuel,
    liters,
    generatedAt: Number(generatedAt),
    signature,
    canonical: p.slice(0, 6).join('|'),
  };
}

// v1|redeemId|userId|rewardId|createdAt|signature
export function parseRedeemQr(raw: string) {
  const p = raw.split('|');
  if (p.length !== 6 || p[0] !== 'v1')
    throw new BadRequestException('Bad QR format');
  const [, redeemId, userId, rewardId, createdAt, signature] = p;
  if (
    !UUID.test(redeemId) ||
    !UUID.test(userId) ||
    !UUID.test(rewardId) ||
    !/^\d{10}$/.test(createdAt) ||
    !HEX64.test(signature)
  )
    throw new BadRequestException('Bad QR format');
  return {
    redeemId,
    userId,
    rewardId,
    createdAt: Number(createdAt),
    signature,
    canonical: p.slice(0, 5).join('|'),
  };
}

export const hmacHex = (data: string, key: string) =>
  createHmac('sha256', key).update(data).digest('hex');

export function verifyHmac(data: string, sig: string, key: string) {
  const a = Buffer.from(hmacHex(data, key));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

// مفتاح استبدال خاص بكل زبون، مشتق ولا يُخزَّن. يتغير عند تغيّر tokenVersion
export const deriveRedeemKey = (
  userId: string,
  tokenVersion: number,
  master: string,
) => hmacHex(`redeem-key|${userId}|${tokenVersion}`, master);

// معادلة مؤقتة: 1 نقطة لكل لتر. عدّلها هنا فقط عندما تتحدد المعادلة
const RATE_MILLI: Record<Fuel, number> = { gasoline: 10000, diesel: 10000 };

export function calcPoints(fuel: Fuel, liters: string) {
  const centi = Math.round(Number(liters) * 100); // أعداد صحيحة لتفادي أخطاء الكسور
  return Math.floor((centi * RATE_MILLI[fuel]) / 100_000);
}
