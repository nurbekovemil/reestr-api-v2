-- Колонка отсутствует при рассинхроне БД и prisma/schema.prisma
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'emissions'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'emissions' AND column_name = 'reg_number'
  ) THEN
    ALTER TABLE "emissions" ADD COLUMN "reg_number" TEXT;
    UPDATE "emissions" SET "reg_number" = 'emission-' || "id"::text WHERE "reg_number" IS NULL;
    ALTER TABLE "emissions" ALTER COLUMN "reg_number" SET NOT NULL;
  END IF;
END $$;
