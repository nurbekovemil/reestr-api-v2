DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='documents' AND column_name='title'
  ) THEN
    ALTER TABLE "documents" ALTER COLUMN "title" DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='documents' AND column_name='number'
  ) THEN
    ALTER TABLE "documents" ALTER COLUMN "number" DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='documents' AND column_name='date'
  ) THEN
    ALTER TABLE "documents" ALTER COLUMN "date" DROP NOT NULL;
  END IF;
END $$;
