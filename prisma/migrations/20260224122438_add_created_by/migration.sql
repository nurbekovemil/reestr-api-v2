-- AlterTable
ALTER TABLE "certificates" ADD COLUMN     "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "deposit_orders" ADD COLUMN     "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "dividends" ADD COLUMN     "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "emissions" ADD COLUMN     "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "emitents" ADD COLUMN     "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "holders" ADD COLUMN     "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "journals" ADD COLUMN     "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "created_by_id" INTEGER;

-- AddForeignKey
ALTER TABLE "emitents" ADD CONSTRAINT "emitents_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emissions" ADD CONSTRAINT "emissions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "holders" ADD CONSTRAINT "holders_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journals" ADD CONSTRAINT "journals_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dividends" ADD CONSTRAINT "dividends_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_orders" ADD CONSTRAINT "deposit_orders_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
