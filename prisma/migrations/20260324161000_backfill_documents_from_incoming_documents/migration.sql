-- Если legacy-таблица incoming_documents существует, а documents пустая/неполная,
-- переносим записи в documents (идемпотентно по id).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'incoming_documents'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'documents'
  ) THEN
    INSERT INTO "documents" (
      "id",
      "title",
      "number",
      "date",
      "emitent_id",
      "incoming_number",
      "document_name",
      "received_date",
      "from_holder_id",
      "content",
      "status",
      "processed_date",
      "outgoing_number",
      "processed_by",
      "created_at",
      "created_by_id"
    )
    SELECT
      i."id",
      COALESCE(i."document_name", 'Документ #' || i."id"::text),
      i."incoming_number",
      i."received_date",
      i."emitent_id",
      i."incoming_number",
      i."document_name",
      i."received_date",
      i."from_holder_id",
      i."content",
      i."status",
      i."processed_date",
      i."outgoing_number",
      i."processed_by",
      i."created_at",
      NULL
    FROM "incoming_documents" i
    WHERE NOT EXISTS (
      SELECT 1 FROM "documents" d WHERE d."id" = i."id"
    );

    PERFORM setval(
      pg_get_serial_sequence('documents', 'id'),
      COALESCE((SELECT MAX("id") FROM "documents"), 1),
      true
    );
  END IF;
END $$;
