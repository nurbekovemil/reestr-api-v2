DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'dividends'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'dividends' AND column_name = 'with_tax'
  ) THEN
    ALTER TABLE "dividends" ADD COLUMN "with_tax" BOOLEAN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'dividends' AND column_name = 'with_tax'
  ) THEN
    UPDATE "dividends" SET "with_tax" = false WHERE "with_tax" IS NULL;
    ALTER TABLE "dividends" ALTER COLUMN "with_tax" SET DEFAULT false;
    ALTER TABLE "dividends" ALTER COLUMN "with_tax" SET NOT NULL;
  END IF;
END $$;
