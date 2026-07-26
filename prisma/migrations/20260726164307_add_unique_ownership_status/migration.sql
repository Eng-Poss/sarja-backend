/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `ownership_statuses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "ownership_statuses_name_key" ON "ownership_statuses"("name");
