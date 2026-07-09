-- AlterTable
ALTER TABLE "approval_steps" ADD COLUMN     "signatureImage" TEXT;

-- AlterTable
ALTER TABLE "request_types" ADD COLUMN     "templateVersion" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "requests" ADD COLUMN     "pdfGeneratedAt" TIMESTAMP(3),
ADD COLUMN     "pdfPath" TEXT,
ADD COLUMN     "templateSnapshot" JSONB,
ADD COLUMN     "templateVersion" INTEGER;
