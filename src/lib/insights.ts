// "Smart" suggestions computed from the company's own sales data (no external AI needed).
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, t } from "@/db";

export type Suggestion = { productId: string; name: string; price: number; reason: string; qty: number };

export async function suggestionsForCustomer(companyId: string, customerId: string): Promise<Suggestion[]> {
  const since = new Date(Date.now() - 120 * 86400000);
  const recent = new Date(Date.now() - 30 * 86400000);
  // What this shop bought in the last 120 days
  const history = await db.select({
    productId: t.orderItems.productId, name: t.products.name, price: t.products.price,
    qty: sql<number>`sum(${t.orderItems.qty})::int`, orders: sql<number>`count(distinct ${t.orders.id})::int`,
    last: sql<Date>`max(${t.orders.createdAt})`,
  }).from(t.orderItems)
    .innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId))
    .innerJoin(t.products, eq(t.products.id, t.orderItems.productId))
    .where(and(eq(t.orders.customerId, customerId), gte(t.orders.createdAt, since)))
    .groupBy(t.orderItems.productId, t.products.name, t.products.price);

  const out: Suggestion[] = [];
  for (const h of history) {
    if (h.orders >= 2 && new Date(h.last) < recent) {
      out.push({ productId: h.productId, name: h.name, price: h.price, qty: Math.max(1, Math.round(h.qty / h.orders)), reason: `Usually buys this, but not in the last 30 days` });
    }
  }
  const bought = new Set(history.map((h) => h.productId));
  const customer = await db.query.customers.findFirst({ where: eq(t.customers.id, customerId) });
  // Must-sell items never bought
  const must = await db.query.products.findMany({ where: and(eq(t.products.companyId, companyId), eq(t.products.mustSell, true), eq(t.products.active, true)) });
  for (const p of must) if (!bought.has(p.id)) out.push({ productId: p.id, name: p.name, price: p.price, qty: 6, reason: "Must-sell item this shop doesn't stock yet" });
  // Top sellers among shops in the same city
  if (customer?.city) {
    const top = await db.select({ productId: t.products.id, name: t.products.name, price: t.products.price, shops: sql<number>`count(distinct ${t.orders.customerId})::int` })
      .from(t.orderItems).innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId)).innerJoin(t.products, eq(t.products.id, t.orderItems.productId))
      .innerJoin(t.customers, eq(t.customers.id, t.orders.customerId))
      .where(and(eq(t.orders.companyId, companyId), eq(t.customers.city, customer.city), gte(t.orders.createdAt, since)))
      .groupBy(t.products.id, t.products.name, t.products.price).orderBy(desc(sql`count(distinct ${t.orders.customerId})`)).limit(8);
    for (const p of top) if (!bought.has(p.productId) && !out.some((o) => o.productId === p.productId))
      out.push({ productId: p.productId, name: p.name, price: p.price, qty: 6, reason: `Popular in ${customer.city} (${p.shops} shops buy it)` });
  }
  return out.slice(0, 5);
}
