import { READ_ONLY_MESSAGE } from "@/lib/subscription";
import { NextResponse } from "next/server";
import { and, eq, isNull, or } from "drizzle-orm";
import { db, t } from "@/db";
import { apiUser } from "@/lib/auth";
import { activity } from "@/lib/audit";

export async function POST(req: Request) {
  const cur = await apiUser();
  if (!cur) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!cur.access.canWrite && !cur.superAdmin) return NextResponse.json({ error: READ_ONLY_MESSAGE, readOnly: true }, { status: 402 });
  const { id, action } = await req.json();
  const where = and(eq(t.orders.id, id), eq(t.orders.companyId, cur.company.id), eq(t.orders.status, "CONFIRMED"),
    cur.user.role === "DELIVERY" ? or(eq(t.orders.deliveryUserId, cur.user.id), isNull(t.orders.deliveryUserId)) : undefined);
  const o = await db.query.orders.findFirst({ where });
  if (!o) return NextResponse.json({ error: "Order not found or already delivered" }, { status: 404 });
  if (action === "take") {
    await db.update(t.orders).set({ deliveryUserId: cur.user.id }).where(eq(t.orders.id, id));
  } else {
    await db.update(t.orders).set({ status: "DELIVERED", deliveredAt: new Date(), deliveryUserId: o.deliveryUserId ?? cur.user.id }).where(eq(t.orders.id, id));
    await activity(cur.company.id, "delivery", `Order ${o.number} delivered by ${cur.user.name}`, { userId: cur.user.id, customerId: o.customerId });
  }
  return NextResponse.json({ ok: true });
}
