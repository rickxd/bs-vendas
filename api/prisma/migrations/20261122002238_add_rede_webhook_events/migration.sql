-- CreateEnum
CREATE TYPE "RedeWebhookStatus" AS ENUM ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED');

-- CreateTable
CREATE TABLE "RedeWebhookEvent" (
    "id" UUID NOT NULL,
    "redeNotificationId" UUID NOT NULL,
    "merchantId" VARCHAR(50) NOT NULL,
    "events" TEXT[],
    "transactionId" VARCHAR(255) NOT NULL,
    "txid" VARCHAR(255),
    "endToEndId" VARCHAR(255),
    "payload" JSONB NOT NULL,
    "status" "RedeWebhookStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "receivedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "availableAt" TIMESTAMPTZ(3) NOT NULL,
    "processedAt" TIMESTAMPTZ(3),
    "lastError" TEXT,

    CONSTRAINT "RedeWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RedeWebhookEvent_redeNotificationId_key" ON "RedeWebhookEvent"("redeNotificationId");

-- CreateIndex
CREATE INDEX "RedeWebhookEvent_status_availableAt_idx" ON "RedeWebhookEvent"("status", "availableAt");

-- CreateIndex
CREATE INDEX "RedeWebhookEvent_transactionId_idx" ON "RedeWebhookEvent"("transactionId");
