-- Догонка БД: все таблицы из 20260224122438_add_created_by (идемпотентно)
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT * FROM (VALUES
      ('certificates'::text, 'certificates_created_by_id_fkey'::text),
      ('deposit_orders', 'deposit_orders_created_by_id_fkey'),
      ('dividends', 'dividends_created_by_id_fkey'),
      ('documents', 'documents_created_by_id_fkey'),
      ('emissions', 'emissions_created_by_id_fkey'),
      ('emitents', 'emitents_created_by_id_fkey'),
      ('holders', 'holders_created_by_id_fkey'),
      ('journals', 'journals_created_by_id_fkey'),
      ('notifications', 'notifications_created_by_id_fkey'),
      ('transactions', 'transactions_created_by_id_fkey')
    ) AS t(tbl_name, fk_name)
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = rec.tbl_name
    ) AND NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = rec.tbl_name AND column_name = 'created_by_id'
    ) THEN
      EXECUTE format('ALTER TABLE %I ADD COLUMN created_by_id INTEGER', rec.tbl_name);
    END IF;
  END LOOP;

  FOR rec IN
    SELECT * FROM (VALUES
      ('certificates'::text, 'certificates_created_by_id_fkey'::text),
      ('deposit_orders', 'deposit_orders_created_by_id_fkey'),
      ('dividends', 'dividends_created_by_id_fkey'),
      ('documents', 'documents_created_by_id_fkey'),
      ('emissions', 'emissions_created_by_id_fkey'),
      ('emitents', 'emitents_created_by_id_fkey'),
      ('holders', 'holders_created_by_id_fkey'),
      ('journals', 'journals_created_by_id_fkey'),
      ('notifications', 'notifications_created_by_id_fkey'),
      ('transactions', 'transactions_created_by_id_fkey')
    ) AS t(tbl_name, fk_name)
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = rec.tbl_name AND column_name = 'created_by_id'
    ) AND NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = rec.fk_name
    ) THEN
      EXECUTE format(
        'ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE',
        rec.tbl_name,
        rec.fk_name
      );
    END IF;
  END LOOP;
END $$;
