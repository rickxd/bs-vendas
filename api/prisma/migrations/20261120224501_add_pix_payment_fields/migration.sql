-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "pixExpiresAt" TIMESTAMPTZ(3),
ADD COLUMN     "pixQrCodeData" TEXT;
