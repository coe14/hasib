import type { Prisma } from "@prisma/client";

export async function audit(db: Prisma.TransactionClient, data: Prisma.AuditLogUncheckedCreateInput) {
  await db.auditLog.create({ data });
}
