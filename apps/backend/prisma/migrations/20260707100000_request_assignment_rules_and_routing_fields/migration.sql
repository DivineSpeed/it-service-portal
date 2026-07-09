-- Add routing fields on users
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "subsidiary" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "site"       TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "request_assignment_rules" (
  "id"             TEXT        NOT NULL,
  "subsidiary"     TEXT        NOT NULL,
  "site"           TEXT        NOT NULL,
  "assigneeUserId" TEXT        NOT NULL,
  "isActive"       BOOLEAN     NOT NULL DEFAULT true,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL,

  CONSTRAINT "request_assignment_rules_pkey" PRIMARY KEY ("id")
);

-- Uniqueness + lookup indices
CREATE UNIQUE INDEX IF NOT EXISTS "request_assignment_rules_subsidiary_site_key"
  ON "request_assignment_rules"("subsidiary", "site");

CREATE INDEX IF NOT EXISTS "request_assignment_rules_assigneeUserId_idx"
  ON "request_assignment_rules"("assigneeUserId");

-- FK
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'request_assignment_rules_assigneeUserId_fkey'
  ) THEN
    ALTER TABLE "request_assignment_rules"
      ADD CONSTRAINT "request_assignment_rules_assigneeUserId_fkey"
      FOREIGN KEY ("assigneeUserId") REFERENCES "users"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

