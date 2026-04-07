import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { createAuditLog } from "@/lib/audit";
import { notifyManagementPaymentTable } from "@/lib/email";
import { UserRole } from "@/generated/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const { session, error } = await requireRole([
    UserRole.FINANCE_USER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error) return error;

  const { requestIds } = await req.json();

  if (!Array.isArray(requestIds) || requestIds.length === 0) {
    return NextResponse.json({ error: "No request IDs provided" }, { status: 400 });
  }

  const requests = await prisma.paymentRequest.findMany({
    where: { id: { in: requestIds }, status: "SENT_TO_FINANCE" },
    include: {
      payee: true,
      department: true,
    },
  });

  if (requests.length === 0) {
    return NextResponse.json({ error: "No eligible requests found" }, { status: 400 });
  }

  // Build payment table HTML for email
  const rows = requests
    .map(
      (r, i) => `
      <tr>
        <td style="padding:8px;border:1px solid #e2e8f0">${i + 1}</td>
        <td style="padding:8px;border:1px solid #e2e8f0">${
          r.payee?.fullName ?? r.payee?.companyName ?? "—"
        }</td>
        <td style="padding:8px;border:1px solid #e2e8f0">${r.payee?.entityType ?? "—"}</td>
        <td style="padding:8px;border:1px solid #e2e8f0">${r.department.name}</td>
        <td style="padding:8px;border:1px solid #e2e8f0">${r.description}</td>
        <td style="padding:8px;border:1px solid #e2e8f0">${formatCurrency(Number(r.estimatedAmount))}</td>
        <td style="padding:8px;border:1px solid #e2e8f0">${r.isUrgent ? "URGENT" : "—"}</td>
        <td style="padding:8px;border:1px solid #e2e8f0">${r.urgentDeadline ? formatDate(r.urgentDeadline) : "—"}</td>
        <td style="padding:8px;border:1px solid #e2e8f0"></td>
        <td style="padding:8px;border:1px solid #e2e8f0"></td>
      </tr>`
    )
    .join("");

  const tableHtml = `
    <table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead>
        <tr style="background:#f1f5f9">
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">#</th>
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">Payee</th>
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">Type</th>
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">Dept</th>
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">Purpose</th>
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">Amount (MYR)</th>
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">Urgent</th>
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">Recommended Deadline</th>
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">Payment Cycle</th>
          <th style="padding:8px;border:1px solid #e2e8f0;text-align:left">Expected Payment Date</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;

  // Update all requests to IN_REVIEW
  await prisma.paymentRequest.updateMany({
    where: { id: { in: requests.map((r) => r.id) } },
    data: { status: "IN_REVIEW" },
  });

  // Audit log for each
  await Promise.all(
    requests.map((r) =>
      createAuditLog({
        entityType: "PaymentRequest",
        entityId: r.id,
        action: "SENT_TO_MANAGEMENT",
        performedBy: session!.user.id,
        paymentRequestId: r.id,
      })
    )
  );

  // Send email to management
  const managementEmail = process.env.MANAGEMENT_GROUP_EMAIL;
  if (managementEmail) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    await notifyManagementPaymentTable(
      managementEmail,
      tableHtml,
      requests.length,
      appUrl
    ).catch(console.error);
  }

  return NextResponse.json({ success: true, count: requests.length });
}
