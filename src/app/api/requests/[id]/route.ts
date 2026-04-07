import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, isFinanceOrAbove } from "@/lib/auth-helpers";
import { createAuditLog } from "@/lib/audit";
import { UserRole } from "@/generated/prisma";
import {
  notifyFinanceSentToReview,
  notifyFinanceUrgentFlag,
  notifyDeptUserOnHold,
} from "@/lib/email";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const request = await prisma.paymentRequest.findUnique({
    where: { id: params.id },
    include: {
      payee: true,
      department: true,
      creator: { select: { name: true, email: true } },
      invoices: true,
      paymentSchedule: { include: { approver: { select: { name: true } } } },
      paymentRecord: { include: { payer: { select: { name: true } } } },
      auditLogs: {
        include: { performer: { select: { name: true, email: true } } },
        orderBy: { performedAt: "desc" },
      },
    },
  });

  if (!request) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Access control: dept users can only see their own department
  if (
    session!.user.role === UserRole.DEPARTMENT_USER &&
    request.departmentId !== session!.user.departmentId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ request });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const body = await req.json();
  const { action, ...data } = body;

  const request = await prisma.paymentRequest.findUnique({
    where: { id: params.id },
    include: {
      department: true,
      payee: true,
      creator: { select: { name: true, email: true, id: true } },
    },
  });

  if (!request) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  // ── Mark as Urgent ────────────────────────────────────────────────────────
  if (action === "FLAG_URGENT") {
    if (
      session!.user.role !== UserRole.DEPARTMENT_USER ||
      request.departmentId !== session!.user.departmentId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await prisma.paymentRequest.update({
      where: { id: params.id },
      data: { isUrgent: true, urgentDeadline: data.urgentDeadline ? new Date(data.urgentDeadline) : null },
    });

    await createAuditLog({
      entityType: "PaymentRequest",
      entityId: params.id,
      action: "FLAGGED_URGENT",
      performedBy: session!.user.id,
      paymentRequestId: params.id,
      metadata: { urgentDeadline: data.urgentDeadline },
    });

    const financeEmail = process.env.FINANCE_GROUP_EMAIL;
    if (financeEmail) {
      const payeeName = request.payee
        ? "payee"
        : "Pending Payee";
      await notifyFinanceUrgentFlag(
        financeEmail,
        payeeName,
        request.department.name,
        data.urgentDeadline ?? "N/A",
        params.id,
        appUrl
      ).catch(console.error);
    }

    return NextResponse.json({ request: updated });
  }

  // ── Send to Finance ───────────────────────────────────────────────────────
  if (action === "SEND_TO_FINANCE") {
    if (
      session!.user.role !== UserRole.DEPARTMENT_USER ||
      request.departmentId !== session!.user.departmentId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (request.status !== "SUBMITTED") {
      return NextResponse.json({ error: "Request must be submitted first" }, { status: 400 });
    }

    const updated = await prisma.paymentRequest.update({
      where: { id: params.id },
      data: { status: "SENT_TO_FINANCE" },
    });

    await createAuditLog({
      entityType: "PaymentRequest",
      entityId: params.id,
      action: "SENT_TO_FINANCE",
      performedBy: session!.user.id,
      paymentRequestId: params.id,
    });

    const financeEmail = process.env.FINANCE_GROUP_EMAIL;
    if (financeEmail) {
      await notifyFinanceSentToReview(
        financeEmail,
        request.payee?.fullName ?? request.payee?.companyName ?? "—",
        request.department.name,
        params.id,
        appUrl
      ).catch(console.error);
    }

    return NextResponse.json({ request: updated });
  }

  // ── Finance: Approve / Hold / In Review ───────────────────────────────────
  if (["APPROVE", "HOLD", "SET_IN_REVIEW"].includes(action)) {
    if (!isFinanceOrAbove(session!.user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let newStatus: string;
    if (action === "APPROVE") newStatus = "SENT_TO_FINANCE"; // moves to management queue
    else if (action === "HOLD") newStatus = "ON_HOLD";
    else newStatus = "IN_REVIEW";

    const updated = await prisma.paymentRequest.update({
      where: { id: params.id },
      data: { status: newStatus as any },
    });

    await createAuditLog({
      entityType: "PaymentRequest",
      entityId: params.id,
      action,
      performedBy: session!.user.id,
      paymentRequestId: params.id,
      metadata: data.note ? { note: data.note } : undefined,
    });

    if (action === "HOLD" && request.creator.email) {
      await notifyDeptUserOnHold(
        request.creator.email,
        request.creator.name ?? "",
        request.payee?.fullName ?? request.payee?.companyName ?? "—",
        data.note ?? "No reason provided",
        params.id,
        appUrl
      ).catch(console.error);
    }

    return NextResponse.json({ request: updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
