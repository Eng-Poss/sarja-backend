-- CreateEnum
CREATE TYPE "FuelType" AS ENUM ('gasoline', 'electric', 'diesel', 'hybrid');

-- AlterTable
ALTER TABLE "car_details" ADD COLUMN     "fuelType" "FuelType";
