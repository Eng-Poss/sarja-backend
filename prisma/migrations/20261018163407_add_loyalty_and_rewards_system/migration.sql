/*
  Warnings:

  - The values [fuel_station,kiosk] on the enum `OutletType` will be removed. If these variants are still used in the database, this will fail.
  - The values [earn,redeem] on the enum `PointTransactionType` will be removed. If these variants are still used in the database, this will fail.
  - The values [station_worker] on the enum `UserRole` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `added_by_id` on the `outlet_workers` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `outlet_workers` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `outlets` table. All the data in the column will be lost.
  - You are about to drop the column `latitude` on the `outlets` table. All the data in the column will be lost.
  - You are about to drop the column `longitude` on the `outlets` table. All the data in the column will be lost.
  - You are about to drop the column `secret_key` on the `outlets` table. All the data in the column will be lost.
  - You are about to drop the column `expires_at` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `fuel_type` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `idempotency_key` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `liters` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `outlet_id` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `reward_id` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `signature` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `synced_at` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `user_id` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `worker_id` on the `point_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `rewards` table. All the data in the column will be lost.
  - You are about to drop the column `fuel_type` on the `rewards` table. All the data in the column will be lost.
  - You are about to drop the column `liters` on the `rewards` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `rewards` table. All the data in the column will be lost.
  - You are about to drop the column `outlet_id` on the `rewards` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `rewards` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `rewards` table. All the data in the column will be lost.
  - You are about to drop the `fuel_point_rules` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `balance_id` to the `point_transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `description` to the `point_transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `category` to the `rewards` table without a default value. This is not possible if the table is not empty.
  - Added the required column `title` to the `rewards` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "FuelTransactionType" AS ENUM ('gasoline', 'diesel');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('pending', 'claimed', 'expired');

-- CreateEnum
CREATE TYPE "RewardCategory" AS ENUM ('fuel', 'grocery');

-- CreateEnum
CREATE TYPE "RedemptionStatus" AS ENUM ('pending', 'verified', 'completed', 'cancelled');

-- AlterEnum
BEGIN;
CREATE TYPE "OutletType_new" AS ENUM ('gas_station', 'grocery_store');
ALTER TABLE "outlets" ALTER COLUMN "type" TYPE "OutletType_new" USING ("type"::text::"OutletType_new");
ALTER TYPE "OutletType" RENAME TO "OutletType_old";
ALTER TYPE "OutletType_new" RENAME TO "OutletType";
DROP TYPE "public"."OutletType_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "PointTransactionType_new" AS ENUM ('earned', 'redeemed', 'adjusted');
ALTER TABLE "point_transactions" ALTER COLUMN "type" TYPE "PointTransactionType_new" USING ("type"::text::"PointTransactionType_new");
ALTER TYPE "PointTransactionType" RENAME TO "PointTransactionType_old";
ALTER TYPE "PointTransactionType_new" RENAME TO "PointTransactionType";
DROP TYPE "public"."PointTransactionType_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "UserRole_new" AS ENUM ('user', 'office_owner', 'admin', 'worker');
ALTER TABLE "public"."users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "UserRole_new" USING ("role"::text::"UserRole_new");
ALTER TYPE "UserRole" RENAME TO "UserRole_old";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
DROP TYPE "public"."UserRole_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'user';
COMMIT;

-- DropForeignKey
ALTER TABLE "fuel_point_rules" DROP CONSTRAINT "fuel_point_rules_outlet_id_fkey";

-- DropForeignKey
ALTER TABLE "outlet_workers" DROP CONSTRAINT "outlet_workers_user_id_fkey";

-- DropForeignKey
ALTER TABLE "point_transactions" DROP CONSTRAINT "point_transactions_outlet_id_fkey";

-- DropForeignKey
ALTER TABLE "point_transactions" DROP CONSTRAINT "point_transactions_reward_id_fkey";

-- DropForeignKey
ALTER TABLE "point_transactions" DROP CONSTRAINT "point_transactions_user_id_fkey";

-- DropForeignKey
ALTER TABLE "point_transactions" DROP CONSTRAINT "point_transactions_worker_id_fkey";

-- DropForeignKey
ALTER TABLE "points_balances" DROP CONSTRAINT "points_balances_user_id_fkey";

-- DropForeignKey
ALTER TABLE "rewards" DROP CONSTRAINT "rewards_outlet_id_fkey";

-- DropIndex
DROP INDEX "point_transactions_idempotency_key_key";

-- DropIndex
DROP INDEX "point_transactions_outlet_id_idx";

-- DropIndex
DROP INDEX "point_transactions_status_expires_at_idx";

-- DropIndex
DROP INDEX "point_transactions_user_id_idx";

-- AlterTable
ALTER TABLE "outlet_workers" DROP COLUMN "added_by_id",
DROP COLUMN "is_active",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "position" TEXT;

-- AlterTable
ALTER TABLE "outlets" DROP COLUMN "is_active",
DROP COLUMN "latitude",
DROP COLUMN "longitude",
DROP COLUMN "secret_key",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "phone" TEXT;

-- AlterTable
ALTER TABLE "point_transactions" DROP COLUMN "expires_at",
DROP COLUMN "fuel_type",
DROP COLUMN "idempotency_key",
DROP COLUMN "liters",
DROP COLUMN "outlet_id",
DROP COLUMN "reward_id",
DROP COLUMN "signature",
DROP COLUMN "status",
DROP COLUMN "synced_at",
DROP COLUMN "user_id",
DROP COLUMN "worker_id",
ADD COLUMN     "balance_id" TEXT NOT NULL,
ADD COLUMN     "description" TEXT NOT NULL,
ADD COLUMN     "reference_id" TEXT,
ADD COLUMN     "reference_type" TEXT;

-- AlterTable
ALTER TABLE "points_balances" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "totalEarned" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "totalRedeemed" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "rewards" DROP COLUMN "createdAt",
DROP COLUMN "fuel_type",
DROP COLUMN "liters",
DROP COLUMN "name",
DROP COLUMN "outlet_id",
DROP COLUMN "type",
DROP COLUMN "updatedAt",
ADD COLUMN     "category" "RewardCategory" NOT NULL,
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "image_url" TEXT,
ADD COLUMN     "stock" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "title" TEXT NOT NULL,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- DropTable
DROP TABLE "fuel_point_rules";

-- DropEnum
DROP TYPE "PointTransactionStatus";

-- DropEnum
DROP TYPE "RewardType";

-- CreateTable
CREATE TABLE "fuel_transactions" (
    "id" TEXT NOT NULL,
    "fuelType" "FuelTransactionType" NOT NULL,
    "liters" DOUBLE PRECISION NOT NULL,
    "pointsEarned" INTEGER NOT NULL,
    "qr_code_data" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "status" "TransactionStatus" NOT NULL DEFAULT 'pending',
    "is_claimed" BOOLEAN NOT NULL DEFAULT false,
    "claimed_by_id" TEXT,
    "claimed_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3) NOT NULL,
    "sync_status" TEXT NOT NULL DEFAULT 'synced',
    "outlet_id" TEXT NOT NULL,
    "worker_id" TEXT NOT NULL,
    "customer_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scanned_at" TIMESTAMP(3),
    "synced_at" TIMESTAMP(3),

    CONSTRAINT "fuel_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reward_redemptions" (
    "id" TEXT NOT NULL,
    "balance_id" TEXT NOT NULL,
    "reward_id" TEXT NOT NULL,
    "points_used" INTEGER NOT NULL,
    "qr_code_data" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "status" "RedemptionStatus" NOT NULL DEFAULT 'pending',
    "sync_status" TEXT NOT NULL DEFAULT 'synced',
    "outlet_id" TEXT,
    "verified_by_id" TEXT,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "synced_at" TIMESTAMP(3),

    CONSTRAINT "reward_redemptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fuel_transactions_qr_code_data_key" ON "fuel_transactions"("qr_code_data");

-- CreateIndex
CREATE INDEX "fuel_transactions_outlet_id_idx" ON "fuel_transactions"("outlet_id");

-- CreateIndex
CREATE INDEX "fuel_transactions_worker_id_idx" ON "fuel_transactions"("worker_id");

-- CreateIndex
CREATE INDEX "fuel_transactions_customer_id_idx" ON "fuel_transactions"("customer_id");

-- CreateIndex
CREATE INDEX "fuel_transactions_status_idx" ON "fuel_transactions"("status");

-- CreateIndex
CREATE INDEX "fuel_transactions_is_claimed_idx" ON "fuel_transactions"("is_claimed");

-- CreateIndex
CREATE UNIQUE INDEX "reward_redemptions_qr_code_data_key" ON "reward_redemptions"("qr_code_data");

-- CreateIndex
CREATE INDEX "reward_redemptions_balance_id_idx" ON "reward_redemptions"("balance_id");

-- CreateIndex
CREATE INDEX "reward_redemptions_reward_id_idx" ON "reward_redemptions"("reward_id");

-- CreateIndex
CREATE INDEX "reward_redemptions_status_idx" ON "reward_redemptions"("status");

-- CreateIndex
CREATE INDEX "reward_redemptions_verified_by_id_idx" ON "reward_redemptions"("verified_by_id");

-- CreateIndex
CREATE INDEX "outlet_workers_user_id_idx" ON "outlet_workers"("user_id");

-- CreateIndex
CREATE INDEX "outlets_type_idx" ON "outlets"("type");

-- CreateIndex
CREATE INDEX "point_transactions_balance_id_idx" ON "point_transactions"("balance_id");

-- CreateIndex
CREATE INDEX "point_transactions_createdAt_idx" ON "point_transactions"("createdAt");

-- CreateIndex
CREATE INDEX "rewards_is_active_idx" ON "rewards"("is_active");

-- CreateIndex
CREATE INDEX "rewards_category_idx" ON "rewards"("category");

-- AddForeignKey
ALTER TABLE "points_balances" ADD CONSTRAINT "points_balances_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_balance_id_fkey" FOREIGN KEY ("balance_id") REFERENCES "points_balances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_workers" ADD CONSTRAINT "outlet_workers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_transactions" ADD CONSTRAINT "fuel_transactions_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_transactions" ADD CONSTRAINT "fuel_transactions_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_transactions" ADD CONSTRAINT "fuel_transactions_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reward_redemptions" ADD CONSTRAINT "reward_redemptions_balance_id_fkey" FOREIGN KEY ("balance_id") REFERENCES "points_balances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reward_redemptions" ADD CONSTRAINT "reward_redemptions_reward_id_fkey" FOREIGN KEY ("reward_id") REFERENCES "rewards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reward_redemptions" ADD CONSTRAINT "reward_redemptions_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reward_redemptions" ADD CONSTRAINT "reward_redemptions_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
