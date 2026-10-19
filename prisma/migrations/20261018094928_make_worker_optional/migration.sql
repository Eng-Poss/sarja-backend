-- DropForeignKey
ALTER TABLE "point_transactions" DROP CONSTRAINT "point_transactions_worker_id_fkey";

-- AlterTable
ALTER TABLE "point_transactions" ALTER COLUMN "worker_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "outlet_workers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
