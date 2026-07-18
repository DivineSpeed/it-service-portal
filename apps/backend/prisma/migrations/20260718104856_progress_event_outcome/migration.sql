-- CreateEnum
CREATE TYPE "RequestProgressEventOutcome" AS ENUM ('SUCCESS', 'FAILED');

-- AlterTable
ALTER TABLE "request_progress_events" ADD COLUMN     "comment" TEXT,
ADD COLUMN     "outcome" "RequestProgressEventOutcome";
