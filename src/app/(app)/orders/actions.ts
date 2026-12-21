"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor } from "@/lib/actor";
import { audit } from "@/lib/audit";
import { createOrder, invoiceOrder } from "@/lib/sales";

export async function submitOrder(payload: { customerId: string; repId: string | null; items: { productId: string; qty: number; price: number }[]; notes: string; autoInvoice: boolean; dueDays: number }) {
  const a = await actor();
  try {
    const order = await createOrder(a, { ...payload, source: "OFFICE" });
    return { ok: true as const, id: order.id };
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function setOrderStatus(id: string, status: "CONFIRMED" | "DELIVERED" | "CANCELLED") {
  const a = await actor();
  await db.update(t.orders).set({ status, ...(status === "DELIVERED" ? { deliveredAt: new Date() } : {}) }).where(and(eq(t.orders.id, id), eq(t.orders.companyId, a.companyId)));
  if (status === "CANCELLED") await db.update(t.invoices).set({ status: "CANCELLED" }).where(and(eq(t.invoices.orderId, id), eq(t.invoices.paid, 0)));
  await audit(a.companyId, a.userId, "status", "order", id, { status });
  revalidatePath(`/orders/${id}`);
}

export async function assignDelivery(id: string, f: FormData) {
  const a = await actor();
  const uid = String(f.get("deliveryUserId") || "") || null;
  await db.update(t.orders).set({ deliveryUserId: uid }).where(and(eq(t.orders.id, id), eq(t.orders.companyId, a.companyId)));
  await audit(a.companyId, a.userId, "assign_delivery", "order", id, { uid });
  revalidatePath(`/orders/${id}`);
}

export async function makeInvoice(id: string) {
  const a = await actor();
  const inv = await invoiceOrder(a, id);
  redirect(`/invoices/${inv.id}`);
}
