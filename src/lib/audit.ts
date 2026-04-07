import { prisma } from "./prisma";

interface AuditParams {
  entityType: string;
  entityId: string;
  action: string;
  performedBy: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: any;
  paymentRequestId?: string;
}

export async function createAuditLog(params: AuditParams): Promise<void> {
  await prisma.auditLog.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      performedBy: params.performedBy,
      metadata: params.metadata,
      paymentRequestId: params.paymentRequestId,
    },
  });
}
