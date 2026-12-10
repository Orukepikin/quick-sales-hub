import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

try {
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "paystackSubaccountCode" TEXT,
      ADD COLUMN IF NOT EXISTS "paystackSettlementBank" TEXT,
      ADD COLUMN IF NOT EXISTS "paystackAccountNumberLast4" TEXT,
      ADD COLUMN IF NOT EXISTS "paystackAccountName" TEXT,
      ADD COLUMN IF NOT EXISTS "paystackOnboardedAt" TIMESTAMP(3);
  `);
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "users_paystackSubaccountCode_key"
      ON "users"("paystackSubaccountCode");
  `);
  console.log("Seller payout schema is ready.");
} finally {
  await prisma.$disconnect();
}
