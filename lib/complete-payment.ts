import prisma from "@/lib/prisma";
import { verifyPayment } from "@/lib/paystack";

export async function completePaystackPayment(reference: string) {
  const payment = await prisma.payment.findFirst({
    where: { providerRef: reference },
    include: { order: { select: { id: true, listingId: true } } },
  });

  if (!payment) return { ok: false as const, reason: "Payment not found" };
  if (payment.status === "COMPLETED") {
    return { ok: true as const, payment, alreadyCompleted: true };
  }

  const verification = await verifyPayment(reference);
  const valid =
    verification.data.status === "success" &&
    verification.data.currency === "NGN" &&
    verification.data.amount === Math.round(payment.amount * 100);

  if (!valid) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    return { ok: false as const, reason: "Payment verification failed" };
  }

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "COMPLETED",
        providerTxnId: verification.data.reference,
      },
    }),
    prisma.order.update({
      where: { id: payment.orderId },
      data: { status: "CONFIRMED" },
    }),
    prisma.listing.update({
      where: { id: payment.order.listingId },
      data: { status: "SOLD" },
    }),
  ]);

  return { ok: true as const, payment, alreadyCompleted: false };
}
