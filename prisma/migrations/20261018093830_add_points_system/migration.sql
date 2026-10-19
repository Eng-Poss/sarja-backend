-- CreateEnum
CREATE TYPE "OutletType" AS ENUM ('fuel_station', 'kiosk');

-- CreateEnum
CREATE TYPE "PointTransactionType" AS ENUM ('earn', 'redeem');

-- CreateEnum
CREATE TYPE "PointTransactionStatus" AS ENUM ('pending', 'confirmed', 'voided');

-- CreateEnum
CREATE TYPE "RewardType" AS ENUM ('fuel_liters', 'product');

-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'station_worker';

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "middle_name" DROP NOT NULL;

-- CreateTable
CREATE TABLE "outlets" (
    "id" TEXT NOT NULL,
    "office_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "OutletType" NOT NULL,
    "address" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "secret_key" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outlets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outlet_workers" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "outlet_id" TEXT NOT NULL,
    "added_by_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outlet_workers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fuel_point_rules" (
    "id" TEXT NOT NULL,
    "outlet_id" TEXT NOT NULL,
    "fuel_type" "FuelType" NOT NULL,
    "points_per_liter" DECIMAL(10,4) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fuel_point_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "points_balances" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "points_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rewards" (
    "id" TEXT NOT NULL,
    "office_id" TEXT NOT NULL,
    "outlet_id" TEXT,
    "type" "RewardType" NOT NULL,
    "name" TEXT NOT NULL,
    "fuel_type" "FuelType",
    "liters" DECIMAL(10,2),
    "points_cost" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rewards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "point_transactions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "outlet_id" TEXT NOT NULL,
    "worker_id" TEXT NOT NULL,
    "type" "PointTransactionType" NOT NULL,
    "points" INTEGER NOT NULL,
    "fuel_type" "FuelType",
    "liters" DECIMAL(10,2),
    "reward_id" TEXT,
    "status" "PointTransactionStatus" NOT NULL DEFAULT 'confirmed',
    "idempotency_key" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "synced_at" TIMESTAMP(3),

    CONSTRAINT "point_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "outlets_office_id_idx" ON "outlets"("office_id");

-- CreateIndex
CREATE UNIQUE INDEX "outlet_workers_user_id_key" ON "outlet_workers"("user_id");

-- CreateIndex
CREATE INDEX "outlet_workers_outlet_id_idx" ON "outlet_workers"("outlet_id");

-- CreateIndex
CREATE UNIQUE INDEX "fuel_point_rules_outlet_id_fuel_type_key" ON "fuel_point_rules"("outlet_id", "fuel_type");

-- CreateIndex
CREATE UNIQUE INDEX "points_balances_user_id_key" ON "points_balances"("user_id");

-- CreateIndex
CREATE INDEX "rewards_office_id_idx" ON "rewards"("office_id");

-- CreateIndex
CREATE UNIQUE INDEX "point_transactions_idempotency_key_key" ON "point_transactions"("idempotency_key");

-- CreateIndex
CREATE INDEX "point_transactions_user_id_idx" ON "point_transactions"("user_id");

-- CreateIndex
CREATE INDEX "point_transactions_outlet_id_idx" ON "point_transactions"("outlet_id");

-- CreateIndex
CREATE INDEX "point_transactions_status_expires_at_idx" ON "point_transactions"("status", "expires_at");

-- AddForeignKey
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_office_id_fkey" FOREIGN KEY ("office_id") REFERENCES "offices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_workers" ADD CONSTRAINT "outlet_workers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_workers" ADD CONSTRAINT "outlet_workers_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_point_rules" ADD CONSTRAINT "fuel_point_rules_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "points_balances" ADD CONSTRAINT "points_balances_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rewards" ADD CONSTRAINT "rewards_office_id_fkey" FOREIGN KEY ("office_id") REFERENCES "offices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rewards" ADD CONSTRAINT "rewards_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "outlet_workers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_reward_id_fkey" FOREIGN KEY ("reward_id") REFERENCES "rewards"("id") ON DELETE SET NULL ON UPDATE CASCADE;
