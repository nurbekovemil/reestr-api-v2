-- AlterTable: добавить колонку emitent_id (сначала nullable для существующих строк)
ALTER TABLE "incoming_documents" ADD COLUMN "emitent_id" INTEGER;

-- Заполнить emitent_id для существующих строк первым эмитентом (если есть)
UPDATE "incoming_documents"
SET "emitent_id" = (SELECT "id" FROM "emitents" LIMIT 1)
WHERE "emitent_id" IS NULL;

-- Сделать колонку обязательной (только если нет строк с NULL — иначе миграция упадёт; нужен хотя бы один эмитент)
ALTER TABLE "incoming_documents" ALTER COLUMN "emitent_id" SET NOT NULL;

-- Удалить старый уникальный индекс по incoming_number (если был)
DROP INDEX IF EXISTS "incoming_documents_incoming_number_key";

-- Добавить уникальный индекс по паре (emitent_id, incoming_number)
CREATE UNIQUE INDEX "incoming_documents_emitent_id_incoming_number_key" ON "incoming_documents"("emitent_id", "incoming_number");

-- AddForeignKey
ALTER TABLE "incoming_documents" ADD CONSTRAINT "incoming_documents_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
