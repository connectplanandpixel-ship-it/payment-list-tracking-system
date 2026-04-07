import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { createAuditLog } from "@/lib/audit";
import { notifyDeptUserPaid } from "@/lib/email";
import { UserRole } from "@/generated/prisma";
import { z } from "zod";

const markPaidSchema = z.object({
  requestId: z.string(),
  paymentReference: z.string().min(1),
  paidAt: z.string(),
  actualAmount: z.number().positive(),
});

export async function POST(req: NextRequest) {
  const { session, error } = await requireRole([
    UserRole.FINANCE_USER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error) return error;

  const body = await req.json();
  const parsed = markPaidSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }

  const { requestId, paymentReference, paidAt, actualAmount } = parsed.data;

  const request = await prisma.paymentRequest.findUnique({
    where: { id: requestId },
    include: {
      creator: { select: { name: true, email: true } },
    },
  });

  if (!request) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  // Create payment record
  await prisma.paymentRecord.upsert({
    where: { paymentRequestId: requestId },
    create: {
      paymentRequestId: requestId,
      paidAt: new Date(paidAt),
      paidBy: session!.user.id,
      paymentReference,
      actualAmount,
    },
    update: {
      paidAt: new Date(paidAt),
      paidBy: session!.user.id,
      paymentReference,
      actualAmount,
    },
  });

  await prisma.paymentRequest.update({
    where: { id: requestId },
    data: { status: "PAID" },
  });

  await createAuditLog({
    entityType: "PaymentRequest",
    entityId: requestId,
    action: "MARKED_PAID",
    performedBy: session!.user.id,
    paymentRequestId: requestId,
    metadata: { paymentReference, actualAmount },
  });

  // Notify department user
  if (request.creator.email) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    await notifyDeptUserPaid(
      request.creator.email,
      request.creator.name ?? "",
      "Payee",
      actualAmount.toFixed(2),
      paymentReference,
      requestId,
      appUrl
    ).catch(console.error);
  }

  return NextResponse.json({ success: true });
}
