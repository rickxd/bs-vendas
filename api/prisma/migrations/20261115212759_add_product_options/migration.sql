-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "selectedOption" VARCHAR(50);

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "options" TEXT[] DEFAULT ARRAY[]::TEXT[];
