-- AlterTable
ALTER TABLE "car_models" ADD COLUMN     "body_type" "CarClass";

-- CreateIndex
CREATE INDEX "car_models_body_type_idx" ON "car_models"("body_type");
