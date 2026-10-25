/*
  Warnings:

  - You are about to drop the column `car_class_id` on the `car_details` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "car_details" DROP COLUMN "car_class_id",
ADD COLUMN     "body_type" "CarClass";
