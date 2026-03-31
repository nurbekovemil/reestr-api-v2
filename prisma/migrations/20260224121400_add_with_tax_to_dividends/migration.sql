/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `emission_types` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[code]` on the table `holder_statuses` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `with_tax` to the `dividends` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "dividends" ADD COLUMN     "with_tax" BOOLEAN NOT NULL;

-- AlterTable
ALTER TABLE "emission_types" ADD COLUMN     "code" TEXT;

-- AlterTable
ALTER TABLE "holder_statuses" ADD COLUMN     "code" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "emission_types_code_key" ON "emission_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "holder_statuses_code_key" ON "holder_statuses"("code");
