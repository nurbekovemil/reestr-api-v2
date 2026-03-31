-- Add document_id to transactions (1:1)
ALTER TABLE "transactions" ADD COLUMN "document_id" INTEGER;

-- Migrate data from junction table: take first document per transaction
UPDATE "transactions" t
SET "document_id" = (
  SELECT "document_id" FROM "transaction_documents" td
  WHERE td."transaction_id" = t."id"
  LIMIT 1
);

-- Drop junction table
DROP TABLE IF EXISTS "transaction_documents";

-- Add foreign key constraint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_document_id_fkey"
  FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
