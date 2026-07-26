/*
  Warnings:

  - You are about to drop the column `odometer_type` on the `car_details` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "RegistrationType" AS ENUM ('new', 'old');

-- AlterTable
ALTER TABLE "car_details" DROP COLUMN "odometer_type",
ADD COLUMN     "registration_type" "RegistrationType";

-- DropEnum
DROP TYPE "OdometerType";
