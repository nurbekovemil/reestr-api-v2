-- Drop document_id column from transactions (unused, replaced by incoming_documents relation)
ALTER TABLE "transactions" DROP COLUMN IF EXISTS "document_id";

-- Drop documents table (unused, incoming_documents is used instead)
DROP TABLE IF EXISTS "documents";
