-- DropIndex
DROP INDEX "knowledge_base_embedding_idx";

-- AlterTable
ALTER TABLE "requests" ADD COLUMN     "employeeSignatureImage" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "signatureImage" TEXT;
