-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "login" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "first_name" TEXT,
    "last_name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emitents" (
    "id" SERIAL NOT NULL,
    "full_name" TEXT NOT NULL,
    "short_name" TEXT,
    "director_company" TEXT,
    "legal_address" TEXT,
    "postal_address" TEXT,
    "phone_number" TEXT,
    "email" TEXT,
    "bank_name" TEXT,
    "bank_account" TEXT,
    "id_number" TEXT,
    "capital" DECIMAL(65,30),
    "contract_date" TIMESTAMP(3),

    CONSTRAINT "emitents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emissions" (
    "id" SERIAL NOT NULL,
    "reg_number" TEXT NOT NULL,
    "release_date" TIMESTAMP(3),
    "nominal" DECIMAL(65,30) NOT NULL,
    "start_count" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,
    "type_id" INTEGER NOT NULL,
    "emitent_id" INTEGER NOT NULL,

    CONSTRAINT "emissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emission_types" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "emission_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holders" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "actual_address" TEXT,
    "legal_address" TEXT,
    "phone_number" TEXT,
    "email" TEXT,
    "passport_type" TEXT,
    "passport_number" TEXT,
    "passport_agency" TEXT,
    "inn" TEXT,
    "holder_type" INTEGER NOT NULL,
    "holder_status" INTEGER,
    "district_id" INTEGER,

    CONSTRAINT "holders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holder_types" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "holder_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holder_statuses" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "holder_statuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holder_districts" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "holder_districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "securities" (
    "id" SERIAL NOT NULL,
    "quantity" INTEGER NOT NULL,
    "purchased_date" TIMESTAMP(3),
    "holder_id" INTEGER NOT NULL,
    "emitent_id" INTEGER NOT NULL,
    "emission_id" INTEGER NOT NULL,

    CONSTRAINT "securities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_blocks" (
    "id" SERIAL NOT NULL,
    "security_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "block_date" TIMESTAMP(3) NOT NULL,
    "unblock_date" TIMESTAMP(3),

    CONSTRAINT "security_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_pledges" (
    "id" SERIAL NOT NULL,
    "security_id" INTEGER NOT NULL,
    "pledger_id" INTEGER NOT NULL,
    "pledgee_id" INTEGER NOT NULL,
    "pledged_quantity" INTEGER NOT NULL,

    CONSTRAINT "security_pledges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" SERIAL NOT NULL,
    "is_exchange" BOOLEAN NOT NULL DEFAULT false,
    "quantity" INTEGER NOT NULL,
    "amount" DECIMAL(65,30),
    "contract_date" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "operation_id" INTEGER NOT NULL,
    "emitent_id" INTEGER NOT NULL,
    "emission_id" INTEGER NOT NULL,
    "holder_from_id" INTEGER,
    "holder_to_id" INTEGER,
    "security_id" INTEGER,
    "document_id" INTEGER,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_operations" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "group" TEXT,

    CONSTRAINT "transaction_operations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "number" TEXT,
    "date" TIMESTAMP(3),

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journals" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "change_type" TEXT NOT NULL,
    "old_value" JSONB,
    "new_value" JSONB,
    "emitent_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dividends" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "share_price" DECIMAL(65,30) NOT NULL,
    "percent" DECIMAL(65,30),
    "amount_share" INTEGER NOT NULL,
    "amount_share_credited" DECIMAL(65,30) NOT NULL,
    "amount_share_debited" DECIMAL(65,30) NOT NULL,
    "amount_pay" DECIMAL(65,30) NOT NULL,
    "month_year" TEXT NOT NULL,
    "date_close_reestr" TIMESTAMP(3) NOT NULL,
    "emitent_id" INTEGER NOT NULL,

    CONSTRAINT "dividends_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dividend_transactions" (
    "id" SERIAL NOT NULL,
    "share_count" INTEGER NOT NULL,
    "percent" DECIMAL(65,30),
    "share_credited" DECIMAL(65,30) NOT NULL,
    "share_debited" DECIMAL(65,30) NOT NULL,
    "amount_pay" DECIMAL(65,30) NOT NULL,
    "dividend_id" INTEGER NOT NULL,
    "holder_id" INTEGER NOT NULL,

    CONSTRAINT "dividend_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_login_key" ON "users"("login");

-- CreateIndex
CREATE UNIQUE INDEX "securities_holder_id_emitent_id_emission_id_key" ON "securities"("holder_id", "emitent_id", "emission_id");

-- CreateIndex
CREATE UNIQUE INDEX "security_blocks_security_id_key" ON "security_blocks"("security_id");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_operations_code_key" ON "transaction_operations"("code");

-- AddForeignKey
ALTER TABLE "emissions" ADD CONSTRAINT "emissions_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "emission_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emissions" ADD CONSTRAINT "emissions_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "holders" ADD CONSTRAINT "holders_holder_type_fkey" FOREIGN KEY ("holder_type") REFERENCES "holder_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "holders" ADD CONSTRAINT "holders_holder_status_fkey" FOREIGN KEY ("holder_status") REFERENCES "holder_statuses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "holders" ADD CONSTRAINT "holders_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "holder_districts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "securities" ADD CONSTRAINT "securities_holder_id_fkey" FOREIGN KEY ("holder_id") REFERENCES "holders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "securities" ADD CONSTRAINT "securities_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "securities" ADD CONSTRAINT "securities_emission_id_fkey" FOREIGN KEY ("emission_id") REFERENCES "emissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_blocks" ADD CONSTRAINT "security_blocks_security_id_fkey" FOREIGN KEY ("security_id") REFERENCES "securities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_pledges" ADD CONSTRAINT "security_pledges_security_id_fkey" FOREIGN KEY ("security_id") REFERENCES "securities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_pledges" ADD CONSTRAINT "security_pledges_pledger_id_fkey" FOREIGN KEY ("pledger_id") REFERENCES "holders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_pledges" ADD CONSTRAINT "security_pledges_pledgee_id_fkey" FOREIGN KEY ("pledgee_id") REFERENCES "holders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "transaction_operations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_emission_id_fkey" FOREIGN KEY ("emission_id") REFERENCES "emissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_holder_from_id_fkey" FOREIGN KEY ("holder_from_id") REFERENCES "holders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_holder_to_id_fkey" FOREIGN KEY ("holder_to_id") REFERENCES "holders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_security_id_fkey" FOREIGN KEY ("security_id") REFERENCES "securities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journals" ADD CONSTRAINT "journals_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dividends" ADD CONSTRAINT "dividends_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dividend_transactions" ADD CONSTRAINT "dividend_transactions_dividend_id_fkey" FOREIGN KEY ("dividend_id") REFERENCES "dividends"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dividend_transactions" ADD CONSTRAINT "dividend_transactions_holder_id_fkey" FOREIGN KEY ("holder_id") REFERENCES "holders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
