-- AlterTable
ALTER TABLE "holders" ADD COLUMN     "category_id" INTEGER;

-- CreateTable
CREATE TABLE "holder_categories" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "holder_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "holder_categories_code_key" ON "holder_categories"("code");

-- AddForeignKey
ALTER TABLE "holders" ADD CONSTRAINT "holders_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "holder_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
