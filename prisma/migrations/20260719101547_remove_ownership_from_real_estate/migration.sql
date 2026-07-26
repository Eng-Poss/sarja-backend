/*
  Warnings:

  - You are about to drop the column `ownership_id` on the `real_estate_details` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "real_estate_details" DROP CONSTRAINT "real_estate_details_ownership_id_fkey";

-- DropIndex
DROP INDEX "real_estate_details_ownership_id_idx";

-- AlterTable
ALTER TABLE "real_estate_details" DROP COLUMN "ownership_id",
ADD COLUMN     "ownershipStatusId" TEXT;

-- AddForeignKey
ALTER TABLE "real_estate_details" ADD CONSTRAINT "real_estate_details_ownershipStatusId_fkey" FOREIGN KEY ("ownershipStatusId") REFERENCES "ownership_statuses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
