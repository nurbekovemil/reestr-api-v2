-- CreateTable
CREATE TABLE "registry_extract_issues" (
    "id" SERIAL NOT NULL,
    "emitent_id" INTEGER NOT NULL,
    "holder_id" INTEGER NOT NULL,
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requested_by_id" INTEGER,
    "period_start" TIMESTAMP(3),
    "period_end" TIMESTAMP(3),
    "snapshot" JSONB,

    CONSTRAINT "registry_extract_issues_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "registry_extract_issues" ADD CONSTRAINT "registry_extract_issues_emitent_id_fkey" FOREIGN KEY ("emitent_id") REFERENCES "emitents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registry_extract_issues" ADD CONSTRAINT "registry_extract_issues_holder_id_fkey" FOREIGN KEY ("holder_id") REFERENCES "holders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registry_extract_issues" ADD CONSTRAINT "registry_extract_issues_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
