import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { UserRole } from "@/generated/prisma";
import { formatDate, STATUS_LABELS } from "@/lib/utils";
import * as XLSX from "xlsx";

export async function GET(req: NextRequest) {
  const { session, error } = await requireRole([
    UserRole.FINANCE_USER,
    UserRole.MANAGEMENT_USER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error) return error;

  const { searchParams } = req.nextUrl;
  const month = searchParams.get("month");
  const format = searchParams.get("format") ?? "csv";
  const departmentId = searchParams.get("departmentId");

  const where: any = {};
  if (month) {
    const [year, mon] = month.split("-").map(Number);
    where.createdAt = {
      gte: new Date(year, mon - 1, 1),
      lt: new Date(year, mon, 1),
    };
  }
  if (departmentId) where.departmentId = departmentId;

  const requests = await prisma.paymentRequest.findMany({
    where,
    include: {
      payee: true,
      department: true,
      creator: { select: { name: true, email: true } },
      paymentSchedule: true,
      paymentRecord: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const rows = requests.map((r, i) => ({
    "#": i + 1,
    "Payee Name": r.payee?.fullName ?? r.payee?.companyName ?? "—",
    "Payee Type": r.payee?.entityType ?? "—",
    Department: r.department.name,
    Description: r.description,
    "Estimated Amount (MYR)": Number(r.estimatedAmount).toFixed(2),
    Status: STATUS_LABELS[r.status],
    Urgent: r.isUrgent ? "Yes" : "No",
    "Urgent Deadline": r.urgentDeadline ? formatDate(r.urgentDeadline) : "—",
    "Created Date": formatDate(r.createdAt),
    "Created By": r.creator.name ?? r.creator.email ?? "—",
    "Payment Cycle": r.paymentSchedule?.paymentCycle ?? "—",
    "Expected Payment Date": r.paymentSchedule
      ? formatDate(r.paymentSchedule.expectedPaymentDate)
      : "—",
    "Actual Amount (MYR)": r.paymentRecord
      ? Number(r.paymentRecord.actualAmount).toFixed(2)
      : "—",
    "Payment Reference": r.paymentRecord?.paymentReference ?? "—",
    "Paid Date": r.paymentRecord ? formatDate(r.paymentRecord.paidAt) : "—",
  }));

  if (format === "xlsx") {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Payments");
    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="payments-export.xlsx"`,
      },
    });
  }

  // Default CSV
  const header = Object.keys(rows[0] ?? {}).join(",");
  const csvRows = rows
    .map((row) =>
      Object.values(row)
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const csv = `${header}\n${csvRows}`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="payments-export.csv"`,
    },
  });
}
