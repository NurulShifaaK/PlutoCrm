// WhatsApp Cloud API webhook: shops can reorder by replying "same as last time" / "reorder".
import { NextResponse } from "next/server";
import { desc, eq, ilike } from "drizzle-orm";
import { db, t } from "@/db";
import { createOrder } from "@/lib/sales";
import { sendWhatsApp } from "@/lib/messaging";

export async function GET(req: Request) {
  const u = new URL(req.url);
  if (u.searchParams.get("hub.verify_token") === (process.env.WHATSAPP_VERIFY_TOKEN ?? "pluto-verify")) return new NextResponse(u.searchParams.get("hub.challenge"));
  return new NextResponse("forbidden", { status: 403 });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const msgs = body?.entry?.flatMap((e: any) => e.changes?.flatMap((c: any) => c.value?.messages ?? []) ?? []) ?? [];
  for (const m of msgs) {
    const from: string = m.from; const text: string = (m.text?.body ?? "").toLowerCase();
    const last10 = from.slice(-10);
    const customer = await db.query.customers.findFirst({ where: ilike(t.customers.phone, `%${last10}`) });
    if (!customer) continue;
    if (/reorder|same as last|repeat|same order/.test(text)) {
      const last = await db.query.orders.findFirst({ where: eq(t.orders.customerId, customer.id), with: { items: true }, orderBy: [desc(t.orders.createdAt)] });
      if (!last) { await sendWhatsApp({ companyId: customer.companyId, to: from, toName: customer.name, body: "We couldn't find a previous order. Your salesman will contact you.", customerId: customer.id }); continue; }
      const admin = await db.query.users.findFirst({ where: eq(t.users.companyId, customer.companyId) });
      await createOrder({ companyId: customer.companyId, userId: admin!.id }, { customerId: customer.id, repId: customer.ownerId, source: "WHATSAPP", items: last.items.map((i) => ({ productId: i.productId, qty: i.qty })), clientId: `wa-${m.id}`, autoInvoice: true });
    }
  }
  return NextResponse.json({ ok: true });
}
