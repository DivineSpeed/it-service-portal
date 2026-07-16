-- CreateEnum
CREATE TYPE "RequestProgressEventType" AS ENUM ('STARTED', 'COMPLETED', 'RESET');

-- CreateTable
CREATE TABLE "request_progress_events" (
    "id" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "type" "RequestProgressEventType" NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,

    CONSTRAINT "request_progress_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "request_progress_events_requestId_idx" ON "request_progress_events"("requestId");

-- CreateIndex
CREATE UNIQUE INDEX "request_progress_events_requestId_order_key" ON "request_progress_events"("requestId", "order");

-- AddForeignKey
ALTER TABLE "request_progress_events" ADD CONSTRAINT "request_progress_events_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "request_progress_events" ADD CONSTRAINT "request_progress_events_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
