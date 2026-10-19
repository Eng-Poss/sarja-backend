/*
  Warnings:

  - You are about to drop the column `points_earned` on the `fuel_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `office_id` on the `outlets` table. All the data in the column will be lost.
  - You are about to drop the column `office_id` on the `rewards` table. All the data in the column will be lost.
  - Added the required column `pointsEarned` to the `fuel_transactions` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "outlets" DROP CONSTRAINT "outlets_office_id_fkey";

-- DropForeignKey
ALTER TABLE "rewards" DROP CONSTRAINT "rewards_office_id_fkey";

-- DropIndex
DROP INDEX "outlets_office_id_idx";

-- DropIndex
DROP INDEX "rewards_office_id_idx";

-- AlterTable
ALTER TABLE "fuel_transactions" DROP COLUMN "points_earned",
ADD COLUMN     "pointsEarned" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "outlets" DROP COLUMN "office_id";

-- AlterTable
ALTER TABLE "rewards" DROP COLUMN "office_id";
