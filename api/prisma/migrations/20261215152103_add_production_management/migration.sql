-- CreateEnum
CREATE TYPE "ProductionStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ProductionAllocationStatus" AS ENUM ('AVAILABLE', 'RESERVED');

-- CreateEnum
CREATE TYPE "ProductionUnitOrigin" AS ENUM ('ORDER_DEMAND', 'SURPLUS');

-- CreateEnum
CREATE TYPE "ProductionBatchStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "ProductionHistoryAction" AS ENUM ('CREATED', 'STATUS_CHANGED', 'ALLOCATION_CHANGED');

-- CreateEnum
CREATE TYPE "ProductionHistoryActor" AS ENUM ('ADMIN', 'SYSTEM');

-- CreateTable
CREATE TABLE "ProductionBatch" (
    "id" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "productName" VARCHAR(150) NOT NULL,
    "selectedOption" VARCHAR(50),
    "status" "ProductionBatchStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "closedAt" TIMESTAMPTZ(3),

    CONSTRAINT "ProductionBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductionUnit" (
    "id" UUID NOT NULL,
    "productionBatchId" UUID NOT NULL,
    "orderItemId" UUID,
    "productName" VARCHAR(150) NOT NULL,
    "selectedOption" VARCHAR(50),
    "origin" "ProductionUnitOrigin" NOT NULL,
    "status" "ProductionStatus" NOT NULL DEFAULT 'PENDING',
    "allocationStatus" "ProductionAllocationStatus" NOT NULL DEFAULT 'RESERVED',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "completedAt" TIMESTAMPTZ(3),

    CONSTRAINT "ProductionUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductionHistory" (
    "id" UUID NOT NULL,
    "productionUnitId" UUID NOT NULL,
    "actor" "ProductionHistoryActor" NOT NULL,
    "adminId" UUID,
    "action" "ProductionHistoryAction" NOT NULL,
    "previousStatus" "ProductionStatus",
    "newStatus" "ProductionStatus",
    "previousAllocationStatus" "ProductionAllocationStatus",
    "newAllocationStatus" "ProductionAllocationStatus",
    "previousOrderItemId" UUID,
    "newOrderItemId" UUID,
    "reason" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductionHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProductionBatch_productId_selectedOption_idx" ON "ProductionBatch"("productId", "selectedOption");

-- CreateIndex
CREATE INDEX "ProductionBatch_status_idx" ON "ProductionBatch"("status");

-- CreateIndex
CREATE INDEX "ProductionUnit_productionBatchId_idx" ON "ProductionUnit"("productionBatchId");

-- CreateIndex
CREATE INDEX "ProductionUnit_orderItemId_idx" ON "ProductionUnit"("orderItemId");

-- CreateIndex
CREATE INDEX "ProductionUnit_status_idx" ON "ProductionUnit"("status");

-- CreateIndex
CREATE INDEX "ProductionUnit_allocationStatus_idx" ON "ProductionUnit"("allocationStatus");

-- CreateIndex
CREATE INDEX "ProductionUnit_origin_idx" ON "ProductionUnit"("origin");

-- CreateIndex
CREATE INDEX "ProductionHistory_productionUnitId_createdAt_idx" ON "ProductionHistory"("productionUnitId", "createdAt");

-- CreateIndex
CREATE INDEX "ProductionHistory_adminId_idx" ON "ProductionHistory"("adminId");

-- CreateIndex
CREATE INDEX "ProductionHistory_action_idx" ON "ProductionHistory"("action");

-- Ensure only one open batch per product and option
CREATE UNIQUE INDEX "ProductionBatch_one_open_per_product_option"
ON "ProductionBatch" ("productId", COALESCE("selectedOption", ''))
WHERE "status" = 'OPEN';

-- AddForeignKey
ALTER TABLE "ProductionBatch" ADD CONSTRAINT "ProductionBatch_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionUnit" ADD CONSTRAINT "ProductionUnit_productionBatchId_fkey" FOREIGN KEY ("productionBatchId") REFERENCES "ProductionBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionUnit" ADD CONSTRAINT "ProductionUnit_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionHistory" ADD CONSTRAINT "ProductionHistory_productionUnitId_fkey" FOREIGN KEY ("productionUnitId") REFERENCES "ProductionUnit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionHistory" ADD CONSTRAINT "ProductionHistory_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Ensure allocation status matches order item assignment
ALTER TABLE "ProductionUnit"
ADD CONSTRAINT "ProductionUnit_allocation_consistency"
CHECK (
    ("allocationStatus" = 'AVAILABLE' AND "orderItemId" IS NULL)
    OR
    ("allocationStatus" = 'RESERVED' AND "orderItemId" IS NOT NULL)
);

-- Ensure history actor matches admin assignment
ALTER TABLE "ProductionHistory"
ADD CONSTRAINT "ProductionHistory_actor_admin_consistency"
CHECK (
    ("actor" = 'ADMIN' AND "adminId" IS NOT NULL)
    OR
    ("actor" = 'SYSTEM' AND "adminId" IS NULL)
);

-- Prevent production units from changing batches
CREATE OR REPLACE FUNCTION prevent_production_unit_batch_change()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW."productionBatchId" IS DISTINCT FROM OLD."productionBatchId" THEN
        RAISE EXCEPTION 'A production unit cannot change batches';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "ProductionUnit_batch_immutable"
BEFORE UPDATE OF "productionBatchId" ON "ProductionUnit"
FOR EACH ROW
EXECUTE FUNCTION prevent_production_unit_batch_change();

-- CreateTable
CREATE TABLE "ProductionOrderEntry" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductionOrderEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductionOrderEntry_orderId_key"
ON "ProductionOrderEntry"("orderId");

-- AddForeignKey
ALTER TABLE "ProductionOrderEntry"
ADD CONSTRAINT "ProductionOrderEntry_orderId_fkey"
FOREIGN KEY ("orderId") REFERENCES "Order"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;