-- Fulfillment timeline timestamps on requests
ALTER TABLE "requests" ADD COLUMN "assignedAt" TIMESTAMP(3);
ALTER TABLE "requests" ADD COLUMN "startedAt" TIMESTAMP(3);
ALTER TABLE "requests" ADD COLUMN "completedAt" TIMESTAMP(3);
