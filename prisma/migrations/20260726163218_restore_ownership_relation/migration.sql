/*
  Warnings:

  - You are about to drop the column `ownershipStatusId` on the `real_estate_details` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "real_estate_details" DROP CONSTRAINT "real_estate_details_ownershipStatusId_fkey";

-- AlterTable
ALTER TABLE "real_estate_details" DROP COLUMN "ownershipStatusId",
ADD COLUMN     "ownership_id" TEXT;

-- CreateIndex
CREATE INDEX "real_estate_details_ownership_id_idx" ON "real_estate_details"("ownership_id");

-- AddForeignKey
ALTER TABLE "real_estate_details" ADD CONSTRAINT "real_estate_details_ownership_id_fkey" FOREIGN KEY ("ownership_id") REFERENCES "ownership_statuses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
