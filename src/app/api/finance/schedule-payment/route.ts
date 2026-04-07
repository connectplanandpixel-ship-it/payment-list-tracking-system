import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { createAuditLog } from "@/lib/audit";
import { notifyFinanceManagementApproved } from "@/lib/email";
import { UserRole } from "@/generated/prisma";
import { z } from "zod";

const scheduleSchema = z.object({
  schedules: z.array(
    z.object({
      requestId: z.string(),
      paymentCycle: z.enum(["WEEKLY", "BIWEEKLY", "MONTHLY", "AD_HOC"]),
      expectedPaymentDate: z.string(),
      note: z.string().optional(),
    })
  ),
});

export async function POST(req: NextRequest) {
  const { session, error } = await requireRole([
    UserRole.MANAGEMENT_USER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error) return error;

  const body = await req.json();
  const parsed = scheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }

  const { schedules } = parsed.data;

  // Upsert each schedule
  await Promise.all(
    schedules.map(async (s) => {
      await prisma.paymentSchedule.upsert({
        where: { paymentRequestId: s.requestId },
        create: {
          paymentRequestId: s.requestId,
          paymentCycle: s.paymentCycle,
          expectedPaymentDate: new Date(s.expectedPaymentDate),
          approvedBy: session!.user.id,
          note: s.note,
        },
        update: {
          paymentCycle: s.paymentCycle,
          expectedPaymentDate: new Date(s.expectedPaymentDate),
          approvedBy: session!.user.id,
          note: s.note,
          approvedAt: new Date(),
        },
      });

      await prisma.paymentRequest.update({
        where: { id: s.requestId },
        data: { status: "PAYMENT_SCHEDULED" },
      });

      await createAuditLog({
        entityType: "PaymentRequest",
        entityId: s.requestId,
        action: "PAYMENT_SCHEDULED",
        performedBy: session!.user.id,
        paymentRequestId: s.requestId,
        metadata: {
          paymentCycle: s.paymentCycle,
          expectedPaymentDate: s.expectedPaymentDate,
        },
      });
    })
  );

  // Notify finance
  const financeEmail = process.env.FINANCE_GROUP_EMAIL;
  if (financeEmail) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    await notifyFinanceManagementApproved(
      financeEmail,
      schedules.length,
      appUrl
    ).catch(console.error);
  }

  return NextResponse.json({ success: true, count: schedules.length });
}
