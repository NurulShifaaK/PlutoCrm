// Orders, invoices and payments - shared by office UI, field app and offline sync.
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { activity, audit } from "./audit";
import { runTrigger } from "./workflows";

type Actor = { companyId: string; userId: string };
export type OrderInput = {
  customerId: string;
  items: { productId: string; qty: number; price?: number }[];
  source?: "OFFICE" | "FIELD" | "WHATSAPP";
  repId?: string | null;
  visitId?: string | null;
  notes?: string | null;
  clientId?: string | null;
  autoInvoice?: boolean;
  dueDays?: number;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export async function createOrder(actor: Actor, input: OrderInput) {
  if (input.clientId) {
    const existing = await db.query.orders.findFirst({ where: eq(t.orders.clientId, input.clientId) });
    if (existing) return existing;
  }
  const items = input.items.filter((i) => i.qty > 0);
  if (!items.length) throw new Error("Add at least one product");

  const result = await db.transaction(async (tx) => {
    const customer = await tx.query.customers.findFirst({ where: and(eq(t.customers.id, input.customerId), eq(t.customers.companyId, actor.companyId)) });
    if (!customer) throw new Error("Customer not found");
    const prods = await tx.query.products.findMany({ where: and(eq(t.products.companyId, actor.companyId), inArray(t.products.id, items.map((i) => i.productId))) });
    const byId = new Map(prods.map((p) => [p.id, p]));
    let subtotal = 0, tax = 0;
    const lines = items.map((i) => {
      const p = byId.get(i.productId);
      if (!p) throw new Error("Product not found");
      const price = i.price ?? p.price;
      const base = price * i.qty;
      const gst = (base * p.gstRate) / 100;
      subtotal += base; tax += gst;
      return { productId: p.id, qty: i.qty, price, gstRate: p.gstRate, lineTotal: r2(base + gst), name: p.name };
    });
    const [{ seq }] = await tx.update(t.companies).set({ orderSeq: sql`${t.companies.orderSeq} + 1` }).where(eq(t.companies.id, actor.companyId)).returning({ seq: t.companies.orderSeq });
    const [order] = await tx.insert(t.orders).values({
      companyId: actor.companyId, number: `SO-${String(seq).padStart(5, "0")}`, customerId: customer.id,
      repId: input.repId ?? null, visitId: input.visitId ?? null, source: input.source ?? "OFFICE",
      subtotal: r2(subtotal), tax: r2(tax), total: r2(subtotal + tax), notes: input.notes ?? null, clientId: input.clientId ?? null,
    }).returning();
    await tx.insert(t.orderItems).values(lines.map(({ name: _n, ...l }) => ({ ...l, orderId: order.id })));
    for (const l of lines) await tx.update(t.products).set({ stock: sql`${t.products.stock} - ${l.qty}` }).where(eq(t.products.id, l.productId));
    await tx.update(t.customers).set({ lastOrderAt: new Date() }).where(eq(t.customers.id, customer.id));
    let invoice = null;
    if (input.autoInvoice) invoice = await insertInvoice(tx, actor.companyId, order, input.dueDays ?? 15);
    return { order, invoice, customer, lines };
  });

  const { order, invoice, customer, lines } = result;
  await activity(actor.companyId, "order", `Order ${order.number} for ₹${Math.round(order.total).toLocaleString("en-IN")} placed`, { userId: actor.userId, customerId: customer.id });
  await audit(actor.companyId, actor.userId, "create", "order", order.id, { total: order.total });
  const rep = order.repId ? await db.query.users.findFirst({ where: eq(t.users.id, order.repId) }) : null;
  const itemsText = lines.map((l) => `${l.name} x${l.qty}`).join(", ");
  await runTrigger(actor.companyId, "ORDER_CREATED", { type: "order", id: order.id }, {
    data: { "order.number": order.number, "order.total": order.total, "order.source": order.source, "order.items": itemsText, "customer.name": customer.name, "customer.city": customer.city, "customer.type": customer.type, "rep.name": rep?.name ?? "Office" },
    customer, rep, ownerId: customer.ownerId,
  });
  if (invoice) await afterInvoice(actor.companyId, invoice.id);
  return order;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
async function insertInvoice(tx: Tx, companyId: string, order: typeof t.orders.$inferSelect, dueDays: number) {
  const [{ seq }] = await tx.update(t.companies).set({ invoiceSeq: sql`${t.companies.invoiceSeq} + 1` }).where(eq(t.companies.id, companyId)).returning({ seq: t.companies.invoiceSeq });
  const [inv] = await tx.insert(t.invoices).values({
    companyId, number: `INV-${String(seq).padStart(5, "0")}`, orderId: order.id, customerId: order.customerId,
    dueDate: new Date(Date.now() + dueDays * 86400000), subtotal: order.subtotal, tax: order.tax, total: order.total,
  }).returning();
  return inv;
}

export async function invoiceOrder(actor: Actor, orderId: string, dueDays = 15) {
  const order = await db.query.orders.findFirst({ where: and(eq(t.orders.id, orderId), eq(t.orders.companyId, actor.companyId)), with: { invoice: true } });
  if (!order) throw new Error("Order not found");
  if (order.invoice) return order.invoice;
  const inv = await db.transaction((tx) => insertInvoice(tx, actor.companyId, order, dueDays));
  await audit(actor.companyId, actor.userId, "create", "invoice", inv.id);
  await afterInvoice(actor.companyId, inv.id);
  return inv;
}

async function afterInvoice(companyId: string, invoiceId: string) {
  const inv = await db.query.invoices.findFirst({ where: eq(t.invoices.id, invoiceId), with: { customer: true } });
  if (!inv) return;
  await activity(companyId, "invoice", `Invoice ${inv.number} raised for ₹${inv.total.toLocaleString("en-IN")}`, { customerId: inv.customerId });
  await runTrigger(companyId, "INVOICE_CREATED", { type: "invoice", id: inv.id }, {
    data: { "invoice.number": inv.number, "invoice.total": inv.total, "invoice.dueDate": inv.dueDate.toLocaleDateString("en-IN"), "customer.name": inv.customer.name, "customer.city": inv.customer.city },
    customer: inv.customer, ownerId: inv.customer.ownerId,
  });
}

export async function recordPayment(actor: Actor, invoiceId: string, amount: number, method: string, reference?: string | null) {
  if (!(amount > 0)) throw new Error("Amount must be more than 0");
  const inv = await db.query.invoices.findFirst({ where: and(eq(t.invoices.id, invoiceId), eq(t.invoices.companyId, actor.companyId)), with: { customer: true } });
  if (!inv) throw new Error("Invoice not found");
  const paid = r2(inv.paid + amount);
  const status = paid >= inv.total - 0.5 ? "PAID" : inv.dueDate < new Date() ? "OVERDUE" : "PARTIAL";
  await db.transaction(async (tx) => {
    await tx.insert(t.payments).values({ invoiceId, amount, method, reference: reference ?? null });
    await tx.update(t.invoices).set({ paid, status }).where(eq(t.invoices.id, invoiceId));
  });
  await activity(actor.companyId, "payment", `Payment of ₹${amount.toLocaleString("en-IN")} received for ${inv.number} (${method})`, { userId: actor.userId, customerId: inv.customerId });
  await audit(actor.companyId, actor.userId, "payment", "invoice", invoiceId, { amount, method });
  await runTrigger(actor.companyId, "PAYMENT_RECEIVED", { type: "invoice", id: invoiceId }, {
    data: { "payment.amount": amount, "payment.method": method, "invoice.number": inv.number, "invoice.balance": r2(inv.total - paid), "customer.name": inv.customer.name },
    customer: inv.customer, ownerId: inv.customer.ownerId,
  }, `pay-${Date.now()}`);
}
