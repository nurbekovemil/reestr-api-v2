-- Remove unique constraint on transaction_id to allow multiple incoming documents per transaction (1:many)
DROP INDEX IF EXISTS "incoming_documents_transaction_id_key";
