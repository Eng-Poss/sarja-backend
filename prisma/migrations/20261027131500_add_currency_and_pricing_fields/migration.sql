-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('Dollar', 'lira');

-- AlterTable: rename price to price_value and alter precision
ALTER TABLE "listings" RENAME COLUMN "price" TO "price_value";
ALTER TABLE "listings" ALTER COLUMN "price_value" TYPE DECIMAL(15,2);
ALTER TABLE "listings" ALTER COLUMN "price_value" SET DEFAULT 0;

-- Add currency with safe default
ALTER TABLE "listings" ADD COLUMN "currency" "Currency" NOT NULL DEFAULT 'Dollar';

-- CreateIndexes
CREATE INDEX "listings_currency_price_value_idx" ON "listings"("currency", "price_value");
CREATE INDEX "car_details_body_type_idx" ON "car_details"("body_type");
CREATE INDEX "car_details_brand_id_idx" ON "car_details"("brand_id");
CREATE INDEX "car_details_model_id_idx" ON "car_details"("model_id");
