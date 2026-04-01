DO $$
DECLARE
  status_udt text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'DocumentStatus'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = 'public' AND t.typname = 'IncomingDocumentStatus'
    ) THEN
      ALTER TYPE "IncomingDocumentStatus" RENAME TO "DocumentStatus";
    ELSE
      CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'PROCESSED', 'REJECTED');
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='documents' AND column_name='status'
  ) THEN
    UPDATE "documents"
    SET "status" = 'PENDING'
    WHERE "status" IS NULL OR "status"::text NOT IN ('PENDING','PROCESSED','REJECTED');

    SELECT udt_name INTO status_udt
    FROM information_schema.columns
    WHERE table_schema='public' AND table_name='documents' AND column_name='status';

    IF status_udt <> 'DocumentStatus' THEN
      ALTER TABLE "documents" ALTER COLUMN "status" DROP DEFAULT;
      ALTER TABLE "documents"
      ALTER COLUMN "status" TYPE "DocumentStatus"
      USING "status"::text::"DocumentStatus";
    END IF;

    ALTER TABLE "documents" ALTER COLUMN "status" SET DEFAULT 'PENDING';
    ALTER TABLE "documents" ALTER COLUMN "status" SET NOT NULL;
  END IF;
END $$;
