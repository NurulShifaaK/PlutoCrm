// Business setup helpers shared by the seed script and the platform (super admin) panel.
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db, t } from "@/db";

// Ready-made automation templates (used in both demo and clean setups)
export function workflowTemplates(C: string, brand: string): (typeof t.workflows.$inferInsert)[] {
  return [
    { companyId: C, name: "Order confirmation on WhatsApp", trigger: "ORDER_CREATED", conditions: [], actions: [{ type: "SEND_WHATSAPP", to: "customer", template: `Hi {{customer.name}}, your order {{order.number}} for {{order.total}} is confirmed: {{order.items}}. Thank you! – ${brand}` }] },
    { companyId: C, name: "Big order alert to manager", trigger: "ORDER_CREATED", conditions: [{ field: "order.total", op: "gt", value: "25000" }], actions: [{ type: "SEND_WHATSAPP", to: "manager", template: "Big order! {{customer.name}} ordered {{order.total}} via {{rep.name}} ({{order.number}})." }] },
    { companyId: C, name: "Overdue payment follow-up", trigger: "INVOICE_OVERDUE", conditions: [], actions: [
      { type: "SEND_WHATSAPP", to: "customer", template: "Dear {{customer.name}}, invoice {{invoice.number}} has {{invoice.balance}} pending ({{invoice.daysOverdue}} days overdue). Please pay via UPI. Thank you." },
      { type: "CREATE_TASK", title: "Collect {{invoice.balance}} from {{customer.name}} ({{invoice.number}})", assignTo: "owner", dueInDays: 2 },
    ] },
    { companyId: C, name: "Win back quiet shops", trigger: "CUSTOMER_INACTIVE", conditions: [], actions: [
      { type: "AI_CALL", to: "customer", script: `Vanakkam {{customer.name}}! This is ${brand}. We noticed you haven't ordered for {{customer.daysSinceOrder}} days. Do you need any stock this week?` },
      { type: "CREATE_TASK", title: "Visit {{customer.name}} – no order for {{customer.daysSinceOrder}} days", assignTo: "owner", dueInDays: 3 },
    ] },
    { companyId: C, name: "Salesman not started by 10 AM", trigger: "REP_NOT_STARTED", conditions: [], actions: [
      { type: "AI_CALL", to: "rep", script: "Hi {{rep.name}}, your day hasn't started in Pluto yet. Please start your beat." },
      { type: "SEND_WHATSAPP", to: "manager", template: "{{rep.name}} has not started work yet today." },
    ] },
    { companyId: C, name: "Fake visit alert", trigger: "VISIT_FLAGGED", conditions: [], actions: [{ type: "SEND_WHATSAPP", to: "manager", template: "⚠ Suspicious visit: {{rep.name}} at {{customer.name}} – {{visit.reason}}" }] },
    { companyId: C, name: "Payment thank-you", trigger: "PAYMENT_RECEIVED", conditions: [], actions: [{ type: "SEND_WHATSAPP", to: "customer", template: "Thank you {{customer.name}}! We received {{payment.amount}} for {{invoice.number}}. Balance: {{invoice.balance}}." }] },
    { companyId: C, name: "New lead follow-up", trigger: "LEAD_CREATED", conditions: [], actions: [{ type: "CREATE_TASK", title: "Call new lead {{lead.name}} ({{lead.source}})", assignTo: "owner", dueInDays: 1 }] },
  ];
}


/** Their incentive sheet as ready-made rules (brands can be renamed on the Incentives page). */
export function sampleIncentiveRules(C: string): (typeof t.incentiveRules.$inferInsert)[] {
  let i = 0;
  const r = (x: Omit<typeof t.incentiveRules.$inferInsert, "companyId">) => ({ companyId: C, sortOrder: i++, ...x });
  return [
    r({ name: "100% attendance", type: "ATTENDANCE", appliesTo: "ALL", amount: 1000, partialAmount: 500 }),
    r({ name: "Ayngaran sales", type: "PRODUCT_PCT", scopeType: "BRAND", scopeValue: "Ayngaran", pct: 1.5 }),
    r({ name: "Jayam Coconut sales", type: "PRODUCT_PCT", scopeType: "BRAND", scopeValue: "Jayam Coconut", pct: 1.5, split: "50,25,25" }),
    r({ name: "Aishwaryam sales", type: "PRODUCT_PCT", scopeType: "BRAND", scopeValue: "Aishwaryam", pct: 1.5 }),
    r({ name: "Jayam target", type: "TARGET_BONUS", scopeType: "BRAND", scopeValue: "Jayam", amount: 5000, threshold: 550000, split: "50,25,25" }),
    r({ name: "Jayam slab (every 10 days)", type: "SLAB", scopeType: "BRAND", scopeValue: "Jayam", amount: 500, threshold: 167500, windowDays: 10 }),
    r({ name: "Jayam additional (above target)", type: "ABOVE_TARGET_PCT", scopeType: "BRAND", scopeValue: "Jayam", pct: 1.25, threshold: 550000, split: "50,25,25" }),
    r({ name: "Inventory / weekly payment reconciliation", type: "MANUAL", appliesTo: "OFFICE", amount: 1000 }),
    r({ name: "Collection", type: "COLLECTION", amount: 1000, threshold: 100 }),
    r({ name: "Delivery within 48 hours", type: "DELIVERY_TAT", appliesTo: "DELIVERY", amount: 1000, threshold: 48 }),
  ];
}

export async function createBusiness(input: {
  name: string; plan: "BASIC" | "PRO" | "PROMAX" | "CUSTOM"; gstin?: string | null; phone?: string | null; email?: string | null;
  address?: string | null; state?: string | null; notes?: string | null;
  adminName: string; adminEmail: string; adminPassword: string;
  billingPeriod?: string; validFrom?: Date | null; validUntil?: Date | null;
}) {
  const email = input.adminEmail.toLowerCase().trim();
  const exists = await db.query.users.findFirst({ where: eq(t.users.email, email) });
  if (exists) throw new Error("A user with this email already exists");
  const [company] = await db.insert(t.companies).values({
    name: input.name, plan: input.plan, gstin: input.gstin, phone: input.phone, email: input.email, address: input.address, state: input.state, notes: input.notes,
    billingPeriod: input.billingPeriod ?? "LIFETIME", validFrom: input.validFrom ?? new Date(), validUntil: input.validUntil ?? null,
  }).returning();
  const [admin] = await db.insert(t.users).values({
    companyId: company.id, name: input.adminName, email, passwordHash: await bcrypt.hash(input.adminPassword, 10), role: "ADMIN", designation: "Owner",
  }).returning();
  await db.insert(t.workflows).values(workflowTemplates(company.id, company.name));
  return { company, admin };
}

/** Make sure a platform super admin exists: SUPERADMIN_EMAIL if set, otherwise the first admin of the oldest business. */
export async function ensureSuperAdmin() {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(t.users).where(eq(t.users.isSuperAdmin, true));
  const email = process.env.SUPERADMIN_EMAIL?.toLowerCase().trim();
  if (email) {
    const u = await db.query.users.findFirst({ where: eq(t.users.email, email) });
    if (u) { if (!u.isSuperAdmin) await db.update(t.users).set({ isSuperAdmin: true }).where(eq(t.users.id, u.id)); return u.email; }
    if (process.env.SUPERADMIN_PASSWORD) {
      const { admin } = await createBusiness({ name: process.env.PLATFORM_NAME || "Pluto Platform", plan: "CUSTOM", adminName: "Super Admin", adminEmail: email, adminPassword: process.env.SUPERADMIN_PASSWORD });
      await db.update(t.users).set({ isSuperAdmin: true }).where(eq(t.users.id, admin.id));
      return email;
    }
  }
  if (n > 0) return null;
  const first = await db.execute<{ id: string; email: string }>(sql`select u.id, u.email from users u join companies c on c.id = u.company_id where u.role = 'ADMIN' order by c.created_at, u.created_at limit 1`);
  const u = first.rows[0];
  if (u) await db.update(t.users).set({ isSuperAdmin: true }).where(eq(t.users.id, u.id));
  return u?.email ?? null;
}
