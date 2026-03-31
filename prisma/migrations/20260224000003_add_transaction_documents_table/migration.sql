-- Create transaction_documents junction table
CREATE TABLE "transaction_documents" (
  "transaction_id" INTEGER NOT NULL,
  "document_id"    INTEGER NOT NULL,

  CONSTRAINT "transaction_documents_pkey" PRIMARY KEY ("transaction_id", "document_id"),
  CONSTRAINT "transaction_documents_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "transaction_documents_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Migrate existing links from documents.transaction_id -> transaction_documents
INSERT INTO "transaction_documents" ("transaction_id", "document_id")
SELECT "transaction_id", "id"
FROM "documents"
WHERE "transaction_id" IS NOT NULL;

-- Drop old transaction_id column from documents
ALTER TABLE "documents" DROP COLUMN IF EXISTS "transaction_id";
