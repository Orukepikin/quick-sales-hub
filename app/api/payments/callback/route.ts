import { NextRequest, NextResponse } from "next/server";
import { completePaystackPayment } from "@/lib/complete-payment";

export async function GET(req: NextRequest) {
  const reference =
    req.nextUrl.searchParams.get("reference") ||
    req.nextUrl.searchParams.get("trxref");
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/$/, "");

  if (!reference) {
    return NextResponse.redirect(`${appUrl}/?payment=failed&reason=missing-reference`);
  }

  try {
    const result = await completePaystackPayment(reference);
    const status = result.ok ? "success" : "failed";
    return NextResponse.redirect(
      `${appUrl}/?payment=${status}&reference=${encodeURIComponent(reference)}`
    );
  } catch (error) {
    console.error("Paystack callback error:", error);
    return NextResponse.redirect(
      `${appUrl}/?payment=failed&reference=${encodeURIComponent(reference)}`
    );
  }
}
