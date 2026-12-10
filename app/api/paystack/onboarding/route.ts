import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import {
  createSubaccount,
  listNigerianBanks,
  PaystackError,
  resolveBankAccount,
} from "@/lib/paystack";

const onboardingSchema = z.object({
  businessName: z.string().trim().min(2).max(100),
  bankCode: z.string().trim().min(2).max(10),
  accountNumber: z.string().regex(/^\d{10}$/, "Enter a valid 10-digit account number"),
});

export async function GET(req: NextRequest) {
  const payload = getUserFromRequest(req);
  if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [user, banks] = await Promise.all([
      prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          paystackSubaccountCode: true,
          paystackSettlementBank: true,
          paystackAccountNumberLast4: true,
          paystackAccountName: true,
          paystackOnboardedAt: true,
        },
      }),
      listNigerianBanks(),
    ]);

    return NextResponse.json({
      payout: {
        enabled: Boolean(user?.paystackSubaccountCode),
        bank: user?.paystackSettlementBank || null,
        accountLast4: user?.paystackAccountNumberLast4 || null,
        accountName: user?.paystackAccountName || null,
        onboardedAt: user?.paystackOnboardedAt || null,
      },
      banks: banks.data
        .map((bank) => ({ name: bank.name, code: bank.code }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    });
  } catch (error) {
    const message = error instanceof PaystackError ? error.message : "Could not load payout setup";
    const status = error instanceof PaystackError ? error.status : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(req: NextRequest) {
  const payload = getUserFromRequest(req);
  if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const input = onboardingSchema.parse(await req.json());
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        paystackSubaccountCode: true,
      },
    });

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (user.paystackSubaccountCode) {
      return NextResponse.json(
        { error: "Seller payout account is already configured" },
        { status: 409 }
      );
    }

    const resolved = await resolveBankAccount(input.accountNumber, input.bankCode);
    const subaccount = await createSubaccount({
      businessName: input.businessName,
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
      contactEmail: user.email,
      contactName: user.name,
      contactPhone: user.phone,
    });

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        role: "SELLER",
        paystackSubaccountCode: subaccount.data.subaccount_code,
        paystackSettlementBank: subaccount.data.settlement_bank,
        paystackAccountNumberLast4: input.accountNumber.slice(-4),
        paystackAccountName: resolved.data.account_name,
        paystackOnboardedAt: new Date(),
      },
      select: {
        paystackSettlementBank: true,
        paystackAccountNumberLast4: true,
        paystackAccountName: true,
        paystackOnboardedAt: true,
      },
    });

    return NextResponse.json({
      message: "Seller payouts are ready",
      payout: {
        enabled: true,
        bank: updated.paystackSettlementBank,
        accountLast4: updated.paystackAccountNumberLast4,
        accountName: updated.paystackAccountName,
        onboardedAt: updated.paystackOnboardedAt,
      },
    });
  } catch (error: any) {
    if (error?.name === "ZodError") {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    const message = error instanceof PaystackError ? error.message : "Could not configure seller payouts";
    const status = error instanceof PaystackError ? error.status : 500;
    console.error("Paystack onboarding error:", error);
    return NextResponse.json({ error: message }, { status });
  }
}
