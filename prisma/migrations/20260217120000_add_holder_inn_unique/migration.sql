-- CreateIndex
-- Уникальность по ИНН: в БД допускается несколько NULL, дубликаты непустого ИНН запрещены
CREATE UNIQUE INDEX "holders_inn_key" ON "holders"("inn");
