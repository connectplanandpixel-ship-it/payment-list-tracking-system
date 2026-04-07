import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-helpers";
import { generateFormToken, calculateFormExpiry, buildFormUrl } from "@/lib/form-token";
import { createAuditLog } from "@/lib/audit";
import { UserRole } from "@/generated/prisma";
import { z } from "zod";

const createRequestSchema = z.object({
  payeeName: z.string().min(1),
  description: z.string().min(1),
  estimatedAmount: z.number().positive(),
  costCentre: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const { searchParams } = req.nextUrl;
  const month = searchParams.get("month"); // format: YYYY-MM
  const departmentId = searchParams.get("departmentId");
  const status = searchParams.get("status");

  const where: any = {};

  // Department users can only see their own department
  if (session!.user.role === UserRole.DEPARTMENT_USER) {
    if (!session!.user.departmentId) {
      return NextResponse.json({ requests: [] });
    }
    where.departmentId = session!.user.departmentId;
  } else if (departmentId) {
    where.departmentId = departmentId;
  }

  if (month) {
    const [year, mon] = month.split("-").map(Number);
    where.createdAt = {
      gte: new Date(year, mon - 1, 1),
      lt: new Date(year, mon, 1),
    };
  }

  if (status) where.status = status;

  const requests = await prisma.paymentRequest.findMany({
    where,
    include: {
      payee: true,
      department: true,
      invoices: true,
      paymentSchedule: true,
      paymentRecord: true,
    },
    orderBy: [{ isUrgent: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth();
  if (error) return error;

  if (!session!.user.departmentId && session!.user.role === UserRole.DEPARTMENT_USER) {
    return NextResponse.json({ error: "No department assigned to your account" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }

  const { payeeName, description, estimatedAmount } = parsed.data;

  const formToken = generateFormToken();
  const formExpiresAt = calculateFormExpiry();

  const request = await prisma.paymentRequest.create({
    data: {
      departmentId: session!.user.departmentId!,
      createdBy: session!.user.id,
      description,
      estimatedAmount,
      formToken,
      formExpiresAt,
      status: "PENDING_SUBMISSION",
    },
  });

  await createAuditLog({
    entityType: "PaymentRequest",
    entityId: request.id,
    action: "CREATED",
    performedBy: session!.user.id,
    paymentRequestId: request.id,
    metadata: { payeeName, estimatedAmount },
  });

  const formUrl = buildFormUrl(formToken);

  return NextResponse.json({ request, formUrl });
}
