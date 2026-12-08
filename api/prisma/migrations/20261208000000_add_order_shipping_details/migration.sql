ALTER TABLE "Order"
ADD COLUMN "shippingServiceId" INTEGER,
ADD COLUMN "shippingServiceName" VARCHAR(100),
ADD COLUMN "shippingCompany" VARCHAR(100),
ADD COLUMN "shippingDeliveryTime" INTEGER;
