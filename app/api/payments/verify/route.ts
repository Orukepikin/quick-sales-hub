import { NextRequest, NextResponse } from "next/server";
import { completePaystackPayment } from "@/lib/complete-payment";
import { PaystackError } from "@/lib/paystack";

export async function GET(req: NextRequest) {
  const reference = req.nextUrl.searchParams.get("reference");
  if (!reference) {
    return NextResponse.json({ error: "Reference is required" }, { status: 400 });
  }

  try {
    const result = await completePaystackPayment(reference);
    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: 400 });
    }
    return NextResponse.json({
      message: "Payment verified successfully",
      status: "completed",
      alreadyCompleted: result.alreadyCompleted,
    });
  } catch (error) {
    if (error instanceof PaystackError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Verify payment error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
