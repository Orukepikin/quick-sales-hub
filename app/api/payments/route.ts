import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import {
  generatePaymentReference,
  initializePayment,
  PaystackError,
} from "@/lib/paystack";
import { initiatePaymentSchema } from "@/lib/validations";

export async function POST(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { orderId, amount } = initiatePaymentSchema.parse(await req.json());
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        buyer: { select: { id: true, email: true } },
        seller: {
          select: {
            id: true,
            paystackSubaccountCode: true,
            paystackAccountName: true,
          },
        },
        payment: true,
      },
    });

    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.buyerId !== payload.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (order.payment) {
      return NextResponse.json(
        { error: "Payment has already been initialized for this order" },
        { status: 409 }
      );
    }
    if (amount !== order.amount) {
      return NextResponse.json(
        { error: "Payment amount must match the order amount" },
        { status: 400 }
      );
    }
    if (!order.seller.paystackSubaccountCode) {
      return NextResponse.json(
        { error: "This seller has not completed Paystack payout onboarding" },
        { status: 422 }
      );
    }

    const reference = generatePaymentReference();
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
    const paystack = await initializePayment({
      email: order.buyer.email,
      amount: order.amount,
      reference,
      callbackUrl: `${appUrl}/api/payments/callback`,
      subaccount: order.seller.paystackSubaccountCode,
      metadata: {
        orderId: order.id,
        buyerId: payload.userId,
        sellerId: order.sellerId,
        sellerAccountName: order.seller.paystackAccountName,
      },
    });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        userId: payload.userId,
        amount: order.amount,
        fee: Math.round(order.amount * 0.015 * 100) / 100,
        status: "PENDING",
        provider: "paystack",
        providerRef: reference,
      },
    });

    return NextResponse.json({
      authorizationUrl: paystack.data.authorization_url,
      reference: paystack.data.reference,
    });
  } catch (error: any) {
    if (error?.name === "ZodError") {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    if (error instanceof PaystackError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Initialize payment error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
