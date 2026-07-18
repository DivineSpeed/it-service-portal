-- CreateEnum
CREATE TYPE "AssignmentEventReason" AS ENUM ('ROLE_CHANGE');

-- AlterTable
ALTER TABLE "request_assignment_events" ADD COLUMN     "reason" "AssignmentEventReason";
