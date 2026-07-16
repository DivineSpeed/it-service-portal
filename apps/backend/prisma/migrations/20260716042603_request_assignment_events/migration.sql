-- CreateTable
CREATE TABLE "request_assignment_events" (
    "id" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestId" TEXT NOT NULL,
    "assigneeId" TEXT,
    "assignedById" TEXT,

    CONSTRAINT "request_assignment_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "request_assignment_events_requestId_idx" ON "request_assignment_events"("requestId");

-- CreateIndex
CREATE UNIQUE INDEX "request_assignment_events_requestId_order_key" ON "request_assignment_events"("requestId", "order");

-- AddForeignKey
ALTER TABLE "request_assignment_events" ADD CONSTRAINT "request_assignment_events_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "request_assignment_events" ADD CONSTRAINT "request_assignment_events_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "request_assignment_events" ADD CONSTRAINT "request_assignment_events_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
