/*
  Warnings:

  - Changed the column `role` on the `users` table from a scalar field to a list field.
    Converts each existing single-role value into a one-element array via USING,
    instead of the lossy auto-generated version Prisma refused to write — a full
    reseed follows this migration regardless (see 8I plan notes), but there's no
    reason to force data loss in the migration itself when a safe conversion is
    this direct.

*/
-- AlterTable
ALTER TABLE "users"
  ALTER COLUMN "role" DROP DEFAULT,
  ALTER COLUMN "role" TYPE "Role"[] USING ARRAY["role"]::"Role"[],
  ALTER COLUMN "role" SET DEFAULT ARRAY['EMPLOYEE']::"Role"[];
