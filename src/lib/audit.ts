import { db, t } from "@/db";
export async function audit(companyId: string, userId: string | null, action: string, entity: string, entityId?: string, meta?: unknown) {
  await db.insert(t.auditLogs).values({ companyId, userId, action, entity, entityId, meta: meta as object });
}
export async function activity(companyId: string, type: string, message: string, refs: { userId?: string | null; customerId?: string | null; leadId?: string | null } = {}) {
  await db.insert(t.activities).values({ companyId, type, message, userId: refs.userId ?? null, customerId: refs.customerId ?? null, leadId: refs.leadId ?? null });
}
