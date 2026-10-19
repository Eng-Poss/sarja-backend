/*
  Warnings:

  - You are about to drop the column `claimed_by_id` on the `fuel_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `is_claimed` on the `fuel_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `pointsEarned` on the `fuel_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `sync_status` on the `fuel_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `synced_at` on the `fuel_transactions` table. All the data in the column will be lost.
  - You are about to alter the column `liters` on the `fuel_transactions` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(10,2)`.
  - A unique constraint covering the columns `[qr_id]` on the table `fuel_transactions` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[reference_type,reference_id,type]` on the table `point_transactions` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `generated_at` to the `fuel_transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `points_earned` to the `fuel_transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `qr_id` to the `fuel_transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `signing_key` to the `outlet_workers` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "fuel_transactions_is_claimed_idx";

-- AlterTable
ALTER TABLE "fuel_transactions" DROP COLUMN "claimed_by_id",
DROP COLUMN "is_claimed",
DROP COLUMN "pointsEarned",
DROP COLUMN "sync_status",
DROP COLUMN "synced_at",
ADD COLUMN     "generated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "points_earned" INTEGER NOT NULL,
ADD COLUMN     "qr_id" TEXT NOT NULL,
ALTER COLUMN "liters" SET DATA TYPE DECIMAL(10,2);

-- AlterTable
ALTER TABLE "outlet_workers" ADD COLUMN     "signing_key" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "rewards" ALTER COLUMN "stock" DROP NOT NULL,
ALTER COLUMN "stock" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX "fuel_transactions_qr_id_key" ON "fuel_transactions"("qr_id");

-- CreateIndex
CREATE UNIQUE INDEX "point_transactions_reference_type_reference_id_type_key" ON "point_transactions"("reference_type", "reference_id", "type");
