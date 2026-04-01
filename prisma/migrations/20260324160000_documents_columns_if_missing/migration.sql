DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='documents') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='emitent_id') THEN
      ALTER TABLE "documents" ADD COLUMN "emitent_id" INTEGER;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='incoming_number') THEN
      ALTER TABLE "documents" ADD COLUMN "incoming_number" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='document_name') THEN
      ALTER TABLE "documents" ADD COLUMN "document_name" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='received_date') THEN
      ALTER TABLE "documents" ADD COLUMN "received_date" TIMESTAMP(3);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='from_holder_id') THEN
      ALTER TABLE "documents" ADD COLUMN "from_holder_id" INTEGER;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='content') THEN
      ALTER TABLE "documents" ADD COLUMN "content" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='status') THEN
      ALTER TABLE "documents" ADD COLUMN "status" TEXT DEFAULT 'PENDING';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='processed_date') THEN
      ALTER TABLE "documents" ADD COLUMN "processed_date" TIMESTAMP(3);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='outgoing_number') THEN
      ALTER TABLE "documents" ADD COLUMN "outgoing_number" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='processed_by') THEN
      ALTER TABLE "documents" ADD COLUMN "processed_by" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='created_by_id') THEN
      ALTER TABLE "documents" ADD COLUMN "created_by_id" INTEGER;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='created_at') THEN
      ALTER TABLE "documents" ADD COLUMN "created_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP;
    END IF;

    UPDATE "documents" SET "incoming_number" = COALESCE("incoming_number", COALESCE("number", 'DOC-' || "id"::text)) WHERE "incoming_number" IS NULL;
    UPDATE "documents" SET "document_name" = COALESCE("document_name", COALESCE("title", 'Документ #' || "id"::text)) WHERE "document_name" IS NULL;
    UPDATE "documents" SET "received_date" = COALESCE("received_date", COALESCE("date", CURRENT_TIMESTAMP)) WHERE "received_date" IS NULL;
    UPDATE "documents" SET "status" = 'PENDING' WHERE "status" IS NULL;
    UPDATE "documents" SET "created_at" = CURRENT_TIMESTAMP WHERE "created_at" IS NULL;
    UPDATE "documents" SET "emitent_id" = (SELECT id FROM "emitents" ORDER BY id LIMIT 1) WHERE "emitent_id" IS NULL;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='documents_emitent_id_fkey') THEN
      ALTER TABLE "documents" ADD CONSTRAINT "documents_emitent_id_fkey"
      FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='documents_from_holder_id_fkey') THEN
      ALTER TABLE "documents" ADD CONSTRAINT "documents_from_holder_id_fkey"
      FOREIGN KEY ("from_holder_id") REFERENCES "holders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='documents_created_by_id_fkey') THEN
      ALTER TABLE "documents" ADD CONSTRAINT "documents_created_by_id_fkey"
      FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='documents_emitent_id_incoming_number_key') THEN
      CREATE UNIQUE INDEX "documents_emitent_id_incoming_number_key" ON "documents"("emitent_id", "incoming_number");
    END IF;

    IF EXISTS (SELECT 1 FROM "documents" WHERE "emitent_id" IS NULL) = FALSE THEN
      ALTER TABLE "documents" ALTER COLUMN "emitent_id" SET NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM "documents" WHERE "incoming_number" IS NULL) = FALSE THEN
      ALTER TABLE "documents" ALTER COLUMN "incoming_number" SET NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM "documents" WHERE "document_name" IS NULL) = FALSE THEN
      ALTER TABLE "documents" ALTER COLUMN "document_name" SET NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM "documents" WHERE "received_date" IS NULL) = FALSE THEN
      ALTER TABLE "documents" ALTER COLUMN "received_date" SET NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM "documents" WHERE "status" IS NULL) = FALSE THEN
      ALTER TABLE "documents" ALTER COLUMN "status" SET NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM "documents" WHERE "created_at" IS NULL) = FALSE THEN
      ALTER TABLE "documents" ALTER COLUMN "created_at" SET NOT NULL;
    END IF;
  END IF;
END $$;
