-- CreateTable
CREATE TABLE "root_template" (
    "id" TEXT NOT NULL DEFAULT 'root',
    "content" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "root_template_pkey" PRIMARY KEY ("id")
);
