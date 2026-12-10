ALTER TABLE "users"
  ADD COLUMN "paystackSubaccountCode" TEXT,
  ADD COLUMN "paystackSettlementBank" TEXT,
  ADD COLUMN "paystackAccountNumberLast4" TEXT,
  ADD COLUMN "paystackAccountName" TEXT,
  ADD COLUMN "paystackOnboardedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "users_paystackSubaccountCode_key"
  ON "users"("paystackSubaccountCode");
