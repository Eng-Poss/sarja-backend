/*
  Warnings:

  - You are about to drop the column `body_type` on the `car_models` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "car_models_body_type_idx";

-- AlterTable
ALTER TABLE "car_models" DROP COLUMN "body_type",
ADD COLUMN     "body_types" "CarClass"[];

-- CreateIndex
CREATE INDEX "car_models_body_types_idx" ON "car_models"("body_types");
