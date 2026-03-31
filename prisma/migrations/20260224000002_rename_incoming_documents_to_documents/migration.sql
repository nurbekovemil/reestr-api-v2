-- Rename table incoming_documents to documents
ALTER TABLE "incoming_documents" RENAME TO "documents";

-- Rename indexes
ALTER INDEX IF EXISTS "incoming_documents_pkey" RENAME TO "documents_pkey";
ALTER INDEX IF EXISTS "incoming_documents_emitent_id_incoming_number_key" RENAME TO "documents_emitent_id_incoming_number_key";

-- Rename constraints (foreign keys will be renamed automatically in most cases, but let's be explicit)
ALTER TABLE "documents" RENAME CONSTRAINT "incoming_documents_emitent_id_fkey" TO "documents_emitent_id_fkey";
ALTER TABLE "documents" RENAME CONSTRAINT "incoming_documents_from_holder_id_fkey" TO "documents_from_holder_id_fkey";
ALTER TABLE "documents" RENAME CONSTRAINT "incoming_documents_transaction_id_fkey" TO "documents_transaction_id_fkey";
