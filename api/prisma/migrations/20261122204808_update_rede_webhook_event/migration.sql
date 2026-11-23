/*
  Warnings:

  - You are about to drop the column `merchantId` on the `RedeWebhookEvent` table. All the data in the column will be lost.
  - You are about to drop the column `redeNotificationId` on the `RedeWebhookEvent` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[idempotencyKey]` on the table `RedeWebhookEvent` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `companyNumber` to the `RedeWebhookEvent` table without a default value. This is not possible if the table is not empty.
  - Added the required column `idempotencyKey` to the `RedeWebhookEvent` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "RedeWebhookEvent_redeNotificationId_key";

-- AlterTable
ALTER TABLE "RedeWebhookEvent" DROP COLUMN "merchantId",
DROP COLUMN "redeNotificationId",
ADD COLUMN     "companyNumber" VARCHAR(50) NOT NULL,
ADD COLUMN     "idempotencyKey" VARCHAR(255) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "RedeWebhookEvent_idempotencyKey_key" ON "RedeWebhookEvent"("idempotencyKey");
