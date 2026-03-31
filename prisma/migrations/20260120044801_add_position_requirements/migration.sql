-- CreateEnum
CREATE TYPE "HolderRole" AS ENUM ('OWNER', 'NOMINAL', 'MANAGER', 'PLEDGEE');

-- CreateEnum
CREATE TYPE "EmitentAccountType" AS ENUM ('EMISSION', 'BALANCE');

-- CreateEnum
CREATE TYPE "IncomingDocumentStatus" AS ENUM ('PENDING', 'PROCESSED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CertificateStatus" AS ENUM ('VALID', 'LOST', 'CANCELLED', 'REPLACED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('REGISTRY_CHANGE', 'LARGE_HOLDER', 'MONTHLY_REPORT', 'ANNUAL_LIST', 'OPERATION_COMPLETED', 'UNIDENTIFIED_SECURITIES', 'OTHER');

-- CreateEnum
CREATE TYPE "DepositOrderStatus" AS ENUM ('PENDING', 'PROCESSED', 'REJECTED');

-- AlterTable
ALTER TABLE "holders" ADD COLUMN     "depository_id" INTEGER,
ADD COLUMN     "holder_role" "HolderRole" NOT NULL DEFAULT 'OWNER',
ADD COLUMN     "is_manager" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "is_nominal_holder" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "emitent_accounts" (
    "id" SERIAL NOT NULL,
    "account_type" "EmitentAccountType" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "emitent_id" INTEGER NOT NULL,
    "emission_id" INTEGER NOT NULL,

    CONSTRAINT "emitent_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emitent_account_transactions" (
    "id" SERIAL NOT NULL,
    "quantity" INTEGER NOT NULL,
    "operation_type" TEXT NOT NULL,
    "description" TEXT,
    "transaction_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "account_id" INTEGER NOT NULL,

    CONSTRAINT "emitent_account_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incoming_documents" (
    "id" SERIAL NOT NULL,
    "incoming_number" TEXT NOT NULL,
    "document_name" TEXT NOT NULL,
    "received_date" TIMESTAMP(3) NOT NULL,
    "from_holder_id" INTEGER,
    "content" TEXT,
    "status" "IncomingDocumentStatus" NOT NULL DEFAULT 'PENDING',
    "processed_date" TIMESTAMP(3),
    "outgoing_number" TEXT,
    "processed_by" TEXT,
    "transaction_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "incoming_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificates" (
    "id" SERIAL NOT NULL,
    "certificate_number" TEXT NOT NULL,
    "security_id" INTEGER NOT NULL,
    "holder_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "issue_date" TIMESTAMP(3) NOT NULL,
    "cancel_date" TIMESTAMP(3),
    "lost_date" TIMESTAMP(3),
    "status" "CertificateStatus" NOT NULL DEFAULT 'VALID',
    "issue_reason" TEXT,
    "cancel_reason" TEXT,
    "received_by" TEXT,

    CONSTRAINT "certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" SERIAL NOT NULL,
    "type" "NotificationType" NOT NULL,
    "message" TEXT NOT NULL,
    "sent_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_date" TIMESTAMP(3),
    "metadata" JSONB,
    "emitent_id" INTEGER NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deposit_orders" (
    "id" SERIAL NOT NULL,
    "order_number" TEXT NOT NULL,
    "depository_id" INTEGER NOT NULL,
    "order_date" TIMESTAMP(3) NOT NULL,
    "status" "DepositOrderStatus" NOT NULL DEFAULT 'PENDING',
    "processed_date" TIMESTAMP(3),
    "processed_by" TEXT,
    "notes" TEXT,

    CONSTRAINT "deposit_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deposit_order_items" (
    "id" SERIAL NOT NULL,
    "emitent_id" INTEGER NOT NULL,
    "emission_id" INTEGER NOT NULL,
    "holder_from_id" INTEGER,
    "holder_to_id" INTEGER,
    "quantity" INTEGER NOT NULL,
    "result" TEXT,
    "note" TEXT,
    "transaction_id" INTEGER,
    "deposit_order_id" INTEGER NOT NULL,

    CONSTRAINT "deposit_order_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "emitent_accounts_emitent_id_emission_id_account_type_key" ON "emitent_accounts"("emitent_id", "emission_id", "account_type");

-- CreateIndex
CREATE UNIQUE INDEX "emitent_account_transactions_transaction_id_key" ON "emitent_account_transactions"("transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "incoming_documents_incoming_number_key" ON "incoming_documents"("incoming_number");

-- CreateIndex
CREATE UNIQUE INDEX "incoming_documents_transaction_id_key" ON "incoming_documents"("transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "certificates_certificate_number_key" ON "certificates"("certificate_number");

-- CreateIndex
CREATE UNIQUE INDEX "deposit_orders_order_number_key" ON "deposit_orders"("order_number");

-- CreateIndex
CREATE UNIQUE INDEX "deposit_order_items_transaction_id_key" ON "deposit_order_items"("transaction_id");

-- AddForeignKey
ALTER TABLE "holders" ADD CONSTRAINT "holders_depository_id_fkey" FOREIGN KEY ("depository_id") REFERENCES "holders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emitent_accounts" ADD CONSTRAINT "emitent_accounts_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emitent_accounts" ADD CONSTRAINT "emitent_accounts_emission_id_fkey" FOREIGN KEY ("emission_id") REFERENCES "emissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emitent_account_transactions" ADD CONSTRAINT "emitent_account_transactions_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emitent_account_transactions" ADD CONSTRAINT "emitent_account_transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "emitent_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incoming_documents" ADD CONSTRAINT "incoming_documents_from_holder_id_fkey" FOREIGN KEY ("from_holder_id") REFERENCES "holders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incoming_documents" ADD CONSTRAINT "incoming_documents_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_security_id_fkey" FOREIGN KEY ("security_id") REFERENCES "securities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_holder_id_fkey" FOREIGN KEY ("holder_id") REFERENCES "holders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_orders" ADD CONSTRAINT "deposit_orders_depository_id_fkey" FOREIGN KEY ("depository_id") REFERENCES "holders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_order_items" ADD CONSTRAINT "deposit_order_items_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_order_items" ADD CONSTRAINT "deposit_order_items_emission_id_fkey" FOREIGN KEY ("emission_id") REFERENCES "emissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_order_items" ADD CONSTRAINT "deposit_order_items_holder_from_id_fkey" FOREIGN KEY ("holder_from_id") REFERENCES "holders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_order_items" ADD CONSTRAINT "deposit_order_items_holder_to_id_fkey" FOREIGN KEY ("holder_to_id") REFERENCES "holders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_order_items" ADD CONSTRAINT "deposit_order_items_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_order_items" ADD CONSTRAINT "deposit_order_items_deposit_order_id_fkey" FOREIGN KEY ("deposit_order_id") REFERENCES "deposit_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
