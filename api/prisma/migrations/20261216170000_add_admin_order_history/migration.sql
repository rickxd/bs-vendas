-- CreateEnum
CREATE TYPE "OrderHistoryAction" AS ENUM ('STATUS_CHANGED');

-- CreateEnum
CREATE TYPE "OrderHistoryActor" AS ENUM ('ADMIN');

-- CreateTable
CREATE TABLE "OrderHistory" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "adminId" UUID NOT NULL,
    "actor" "OrderHistoryActor" NOT NULL DEFAULT 'ADMIN',
    "action" "OrderHistoryAction" NOT NULL DEFAULT 'STATUS_CHANGED',
    "previousStatus" "OrderStatus" NOT NULL,
    "newStatus" "OrderStatus" NOT NULL,
    "reason" VARCHAR(500),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrderHistory_orderId_createdAt_idx"
ON "OrderHistory"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "OrderHistory_adminId_idx"
ON "OrderHistory"("adminId");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx"
ON "Order"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "OrderHistory"
ADD CONSTRAINT "OrderHistory_orderId_fkey"
FOREIGN KEY ("orderId") REFERENCES "Order"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderHistory"
ADD CONSTRAINT "OrderHistory_adminId_fkey"
FOREIGN KEY ("adminId") REFERENCES "Admin"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
