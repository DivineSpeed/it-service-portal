-- CreateTable
CREATE TABLE "request_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "request_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "request_categories_slug_key" ON "request_categories"("slug");

-- Seed default categories before linking types
INSERT INTO "request_categories" ("id", "name", "slug", "description", "sortOrder", "isActive", "createdAt", "updatedAt")
VALUES
  ('cat-access',      'Accès',       'access',      'Demandes d''accès réseau, messagerie et connectivité.', 1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-engagements', 'Engagements', 'engagements', 'Fiches d''engagement pour équipements et usage IT.',     2, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat-resources',   'Ressources',  'resources',   'Demandes liées aux ressources et équipements IT.',       3, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- AlterTable
ALTER TABLE "request_types" ADD COLUMN "categoryId" TEXT;
ALTER TABLE "request_types" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- Backfill existing types (names from Sprint 2 seed)
UPDATE "request_types" SET "categoryId" = 'cat-engagements', "sortOrder" = 1 WHERE "name" = 'Engagement PC portable';
UPDATE "request_types" SET "categoryId" = 'cat-engagements', "sortOrder" = 2 WHERE "name" = 'Engagement tablette';
UPDATE "request_types" SET "categoryId" = 'cat-access',      "sortOrder" = 1 WHERE "name" = 'Accès Internet';
UPDATE "request_types" SET "categoryId" = 'cat-access',      "sortOrder" = 2 WHERE "name" = 'Demande adresse mail';
UPDATE "request_types" SET "categoryId" = 'cat-access',      "sortOrder" = 3 WHERE "name" = 'Accès VPN';
UPDATE "request_types" SET "categoryId" = 'cat-access',      "sortOrder" = 4 WHERE "name" = 'Dérogation IP';

-- Fallback: any remaining types go to resources
UPDATE "request_types" SET "categoryId" = 'cat-resources' WHERE "categoryId" IS NULL;

-- Make categoryId required
ALTER TABLE "request_types" ALTER COLUMN "categoryId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "request_types" ADD CONSTRAINT "request_types_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "request_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "request_types_categoryId_idx" ON "request_types"("categoryId");
