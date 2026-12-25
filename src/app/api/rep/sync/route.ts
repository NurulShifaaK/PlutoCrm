import { READ_ONLY_MESSAGE } from "@/lib/subscription";
// Offline-first sync endpoint for the salesman app. The phone queues operations while offline
// and posts them here in order. Every op carries a clientId, so retries never create duplicates.
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { apiUser } from "@/lib/auth";
import { checkIn, checkOut, startDay, endDay, ping } from "@/lib/field";
import { createOrder } from "@/lib/sales";

type Op =
  | { type: "startDay"; lat?: number; lng?: number }
  | { type: "endDay" }
  | { type: "ping"; lat: number; lng: number }
  | { type: "checkIn"; clientId: string; customerId: string; lat?: number; lng?: number; accuracy?: number; mock?: boolean; photo?: string; at?: string }
  | { type: "order"; clientId: string; visitClientId?: string; customerId: string; items: { productId: string; qty: number }[]; notes?: string }
  | { type: "checkOut"; visitClientId: string; outcome: "ORDER" | "NO_ORDER" | "COLLECTION" | "SHOP_CLOSED"; reason?: string; notes?: string }
  | { type: "newShop"; clientId: string; name: string; phone?: string; city?: string; lat?: number; lng?: number };

export async function POST(req: Request) {
  const cur = await apiUser();
  if (!cur) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!cur.access.canWrite && !cur.superAdmin) return NextResponse.json({ error: READ_ONLY_MESSAGE, readOnly: true }, { status: 402 });
  const a = { companyId: cur.company.id, userId: cur.user.id };
  const { ops } = (await req.json()) as { ops: (Op & { opId: string })[] };
  const results: { opId: string; ok: boolean; error?: string; id?: string }[] = [];
  const shopIds = new Map<string, string>();
  // Shops created offline are referenced by their clientId until synced
  const resolve = async (id: string) => {
    if (shopIds.has(id)) return shopIds.get(id)!;
    const byClient = await db.query.customers.findFirst({ where: eq(t.customers.clientId, id) });
    return byClient?.id ?? id;
  };
  for (const op of ops ?? []) {
    try {
      let id: string | undefined;
      switch (op.type) {
        case "startDay": await startDay(a, op.lat, op.lng); break;
        case "endDay": await endDay(a); break;
        case "ping": await ping(a, op.lat, op.lng); break;
        case "newShop": {
          const ex = await db.query.customers.findFirst({ where: eq(t.customers.clientId, op.clientId) });
          if (ex) { shopIds.set(op.clientId, ex.id); id = ex.id; break; }
          const [c] = await db.insert(t.customers).values({ companyId: a.companyId, name: op.name, phone: op.phone ?? null, city: op.city ?? null, lat: op.lat ?? null, lng: op.lng ?? null, ownerId: a.userId, clientId: op.clientId }).returning();
          shopIds.set(op.clientId, c.id); id = c.id; break;
        }
        case "checkIn": {
          const v = await checkIn(a, { ...op, customerId: await resolve(op.customerId) });
          id = v.id; break;
        }
        case "order": {
          const visit = op.visitClientId ? await db.query.visits.findFirst({ where: eq(t.visits.clientId, op.visitClientId) }) : null;
          const o = await createOrder(a, { customerId: await resolve(op.customerId), items: op.items, notes: op.notes, source: "FIELD", repId: a.userId, visitId: visit?.id ?? null, clientId: op.clientId, autoInvoice: true });
          id = o.id; break;
        }
        case "checkOut": {
          const visit = await db.query.visits.findFirst({ where: eq(t.visits.clientId, op.visitClientId) });
          if (visit) await checkOut(a, visit.id, op.outcome, op.reason, op.notes);
          break;
        }
      }
      results.push({ opId: op.opId, ok: true, id });
    } catch (e) {
      results.push({ opId: op.opId, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }
  return NextResponse.json({ results });
}
