"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { and, eq, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { superActor, str } from "@/lib/actor";
import { createBusiness } from "@/lib/business";
import { audit } from "@/lib/audit";
import { SESSION_COOKIE, signSession } from "@/lib/session";
import type { PlatformItem } from "@/db/schema";

type Plan = "BASIC" | "PRO" | "PROMAX" | "CUSTOM";
const plan = (v: string | null): Plan => (["BASIC", "PRO", "PROMAX", "CUSTOM"].includes(v ?? "") ? (v as Plan) : "PRO");

async function nextNumber() {
  const y = new Date().getFullYear();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(t.platformInvoices);
  return `PL-${y}-${String(n + 1).padStart(4, "0")}`;
}
function totals(items: PlatformItem[], discount: number, taxPct: number) {
  const sub = items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
  const taxable = Math.max(0, sub - (discount || 0));
  return Math.round((taxable + (taxable * (taxPct || 0)) / 100) * 100) / 100;
}

export type CreateBusinessState = { error?: string; ok?: boolean; companyId?: string; businessName?: string; adminName?: string; adminEmail?: string } | null;

export async function createBusinessAction(_: unknown, f: FormData): Promise<CreateBusinessState> {
  const s = await superActor();
  let companyId: string;
  try {
    const { company } = await createBusiness({
      name: str(f, "name")!, plan: plan(str(f, "plan")), gstin: str(f, "gstin"), phone: str(f, "phone"), email: str(f, "email"),
      address: str(f, "address"), state: str(f, "state"), notes: str(f, "notes"),
      adminName: str(f, "adminName")!, adminEmail: str(f, "adminEmail")!, adminPassword: str(f, "adminPassword") ?? "pluto123",
    });
    companyId = company.id;
    const amount = Number(str(f, "amount") ?? 0);
    const free = f.get("free") === "on";
    if (amount > 0 || free) {
      const items = [{ description: str(f, "itemDescription") ?? `Pluto CRM ${plan(str(f, "plan"))} – one-time licence & setup`, qty: 1, price: free ? 0 : amount }];
      const taxPct = Number(str(f, "taxPct") ?? 18);
      await db.insert(t.platformInvoices).values({ number: await nextNumber(), companyId, items, taxPct, total: free ? 0 : totals(items, 0, taxPct), status: free ? "FREE" : "UNPAID" });
    }
    await audit(companyId, s.userId, "platform_create", "company", companyId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed" };
  }
  revalidatePath("/platform");
  return { ok: true, companyId, businessName: str(f, "name")!, adminName: str(f, "adminName")!, adminEmail: str(f, "adminEmail")!.toLowerCase() };
}

export async function updateBusiness(id: string, f: FormData) {
  const s = await superActor();
  await db.update(t.companies).set({
    name: str(f, "name")!, plan: plan(str(f, "plan")), gstin: str(f, "gstin"), phone: str(f, "phone"), email: str(f, "email"),
    address: str(f, "address"), state: str(f, "state"), notes: str(f, "notes"), active: f.get("active") === "on",
    whatsappAllowance: Number(str(f, "whatsappAllowance") ?? 5000), aiMinutesAllowance: Number(str(f, "aiMinutesAllowance") ?? 200),
  }).where(eq(t.companies.id, id));
  await audit(id, s.userId, "platform_update", "company", id);
  revalidatePath(`/platform/businesses/${id}`);
}

export async function resetPassword(userId: string, f: FormData) {
  const s = await superActor();
  const pw = str(f, "password");
  if (!pw || pw.length < 6) throw new Error("Password must be at least 6 characters");
  const u = await db.query.users.findFirst({ where: eq(t.users.id, userId) });
  if (!u) throw new Error("User not found");
  await db.update(t.users).set({ passwordHash: await bcrypt.hash(pw, 10), active: true }).where(eq(t.users.id, userId));
  await audit(u.companyId, s.userId, "platform_reset_password", "user", userId);
  revalidatePath(`/platform/businesses/${u.companyId}`);
}

/** Open a business's CRM as its admin (for setup and support) */
export async function openAsAdmin(companyId: string) {
  const s = await superActor();
  const token = await signSession({ uid: s.userId, cid: companyId, role: "ADMIN", sa: true });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  await audit(companyId, s.userId, "platform_open", "company", companyId);
  redirect("/");
}

export async function backToPlatform() {
  const s = await superActor();
  const token = await signSession({ uid: s.userId, cid: s.user.companyId, role: "ADMIN", sa: true });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  redirect("/platform");
}

export async function saveInvoice(id: string | null, p: { companyId: string; items: PlatformItem[]; discount: number; taxPct: number; notes: string; issueDate: string; free: boolean }) {
  const s = await superActor();
  const items = p.items.filter((i) => i.description.trim()).map((i) => ({ description: i.description.trim(), qty: Number(i.qty) || 1, price: Number(i.price) || 0 }));
  if (!items.length) return { ok: false as const, error: "Add at least one line" };
  const total = p.free ? 0 : totals(items, p.discount, p.taxPct);
  const v = { companyId: p.companyId, items, discount: p.discount || 0, taxPct: p.taxPct || 0, total, notes: p.notes || null, issueDate: p.issueDate ? new Date(p.issueDate) : new Date() };
  if (id) {
    const cur = await db.query.platformInvoices.findFirst({ where: eq(t.platformInvoices.id, id) });
    const status = p.free ? "FREE" : cur?.status === "FREE" ? "UNPAID" : cur?.status ?? "UNPAID";
    await db.update(t.platformInvoices).set({ ...v, status }).where(eq(t.platformInvoices.id, id));
  } else {
    const [inv] = await db.insert(t.platformInvoices).values({ ...v, number: await nextNumber(), status: p.free ? "FREE" : "UNPAID" }).returning();
    id = inv.id;
  }
  await audit(p.companyId, s.userId, "platform_invoice", "platform_invoice", id);
  revalidatePath("/platform");
  return { ok: true as const, id };
}

export async function setInvoiceStatus(id: string, f: FormData) {
  await superActor();
  const status = str(f, "status") ?? "UNPAID";
  await db.update(t.platformInvoices).set({
    status, paidAt: status === "PAID" ? (str(f, "paidAt") ? new Date(str(f, "paidAt")!) : new Date()) : null,
    paymentMethod: status === "PAID" ? str(f, "method") : null, reference: status === "PAID" ? str(f, "reference") : null,
    ...(status === "FREE" ? { total: 0 } : {}),
  }).where(eq(t.platformInvoices.id, id));
  revalidatePath(`/platform/invoices/${id}`);
}

export async function deleteInvoice(id: string) {
  await superActor();
  const inv = await db.query.platformInvoices.findFirst({ where: eq(t.platformInvoices.id, id) });
  await db.delete(t.platformInvoices).where(and(eq(t.platformInvoices.id, id)));
  redirect(inv ? `/platform/businesses/${inv.companyId}` : "/platform/invoices");
}

/** Reset an admin password and return ok, so the page can show the new login details to share. */
export async function resetPasswordShare(userId: string, _: unknown, f: FormData): Promise<{ ok?: boolean; error?: string; password?: string } | null> {
  try {
    await resetPassword(userId, f);
    return { ok: true, password: str(f, "password") ?? "" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed" };
  }
}
