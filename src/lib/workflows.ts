// Workflow engine: WHEN trigger → IF conditions → THEN actions.
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import type { WfAction, WfCondition } from "@/db/schema";
import { sendWhatsApp, placeAiCall } from "./messaging";
import { hasFeature, type PlanId } from "./plans";

export const TRIGGERS: Record<string, { label: string; fields: string[]; vars: string[] }> = {
  LEAD_CREATED: { label: "New lead added", fields: ["lead.source", "lead.city", "lead.value"], vars: ["lead.name", "lead.phone", "lead.source", "lead.value"] },
  ORDER_CREATED: { label: "Order placed", fields: ["order.total", "order.source", "customer.city", "customer.type"], vars: ["customer.name", "order.number", "order.total", "order.items", "rep.name"] },
  INVOICE_CREATED: { label: "Invoice created", fields: ["invoice.total", "customer.city"], vars: ["customer.name", "invoice.number", "invoice.total", "invoice.dueDate"] },
  INVOICE_OVERDUE: { label: "Invoice becomes overdue", fields: ["invoice.balance", "invoice.daysOverdue", "customer.city"], vars: ["customer.name", "invoice.number", "invoice.balance", "invoice.daysOverdue"] },
  PAYMENT_RECEIVED: { label: "Payment received", fields: ["payment.amount", "payment.method"], vars: ["customer.name", "payment.amount", "invoice.number", "invoice.balance"] },
  VISIT_FLAGGED: { label: "Suspicious visit (fake GPS / far away)", fields: ["visit.distanceM", "visit.reason"], vars: ["rep.name", "customer.name", "visit.distanceM", "visit.reason"] },
  CUSTOMER_INACTIVE: { label: "Shop hasn't ordered for X days", fields: ["customer.daysSinceOrder", "customer.city"], vars: ["customer.name", "customer.daysSinceOrder"] },
  REP_NOT_STARTED: { label: "Salesman hasn't started work", fields: ["rep.name"], vars: ["rep.name"] },
};

export type WfContext = {
  data: Record<string, unknown>; // flattened: { "order.total": 4500, "customer.name": "..." }
  customer?: { id: string; name: string; phone: string | null; whatsappOptIn: boolean } | null;
  rep?: { id: string; name: string; phone: string | null; managerId: string | null } | null;
  ownerId?: string | null;
  leadId?: string | null;
};

export function render(tpl: string, data: Record<string, unknown>) {
  return tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => {
    const v = data[k];
    if (v == null) return "";
    if (typeof v === "number" && /total|amount|balance|value/i.test(k)) return "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
    if (v instanceof Date) return v.toLocaleDateString("en-IN");
    return String(v);
  });
}

function check(c: WfCondition, data: Record<string, unknown>) {
  const v = data[c.field];
  const n = Number(v), cv = Number(c.value);
  switch (c.op) {
    case "eq": return String(v ?? "").toLowerCase() === c.value.toLowerCase();
    case "neq": return String(v ?? "").toLowerCase() !== c.value.toLowerCase();
    case "gt": return !isNaN(n) && n > cv;
    case "lt": return !isNaN(n) && n < cv;
    case "contains": return String(v ?? "").toLowerCase().includes(c.value.toLowerCase());
  }
}

async function managerOf(companyId: string, managerId?: string | null) {
  if (managerId) {
    const m = await db.query.users.findFirst({ where: eq(t.users.id, managerId) });
    if (m) return m;
  }
  return db.query.users.findFirst({ where: and(eq(t.users.companyId, companyId), eq(t.users.role, "ADMIN")) });
}

export async function runTrigger(companyId: string, trigger: string, entity: { type: string; id: string }, ctx: WfContext, dedupe?: string) {
  const company = await db.query.companies.findFirst({ where: eq(t.companies.id, companyId) });
  if (!company) return;
  const plan = company.plan as PlanId;
  const flows = await db.query.workflows.findMany({ where: and(eq(t.workflows.companyId, companyId), eq(t.workflows.trigger, trigger), eq(t.workflows.active, true)) });

  for (const wf of flows) {
    if (!(wf.conditions ?? []).every((c) => check(c, ctx.data))) continue;
    // Claim the run (dedupe makes cron triggers fire once per entity/period)
    const key = dedupe ? `${entity.type}:${entity.id}:${dedupe}` : null;
    const claimed = await db.insert(t.workflowRuns).values({ workflowId: wf.id, entityType: entity.type, entityId: entity.id, dedupeKey: key, status: "RUNNING", log: "" })
      .onConflictDoNothing().returning();
    if (!claimed.length) continue;
    const log: string[] = [];
    let ok = true;
    for (const a of wf.actions as WfAction[]) {
      try {
        log.push(await runAction(companyId, plan, a, ctx));
      } catch (e) {
        ok = false;
        log.push(`${a.type}: error ${String(e)}`);
      }
    }
    await db.update(t.workflowRuns).set({ status: ok ? "DONE" : "ERROR", log: log.join("\n") }).where(eq(t.workflowRuns.id, claimed[0].id));
  }
}

async function recipient(companyId: string, who: "customer" | "rep" | "manager", ctx: WfContext) {
  if (who === "customer") return ctx.customer ? { phone: ctx.customer.phone, name: ctx.customer.name, optIn: ctx.customer.whatsappOptIn, customerId: ctx.customer.id } : null;
  if (who === "rep") return ctx.rep ? { phone: ctx.rep.phone, name: ctx.rep.name, optIn: true, customerId: null } : null;
  const m = await managerOf(companyId, ctx.rep?.managerId);
  return m ? { phone: m.phone, name: m.name, optIn: true, customerId: null } : null;
}

async function runAction(companyId: string, plan: PlanId, a: WfAction, ctx: WfContext): Promise<string> {
  switch (a.type) {
    case "SEND_WHATSAPP": {
      const r = await recipient(companyId, a.to, ctx);
      if (!r?.phone) return `WhatsApp → ${a.to}: skipped (no phone)`;
      if (!r.optIn) return `WhatsApp → ${r.name}: skipped (no WhatsApp consent)`;
      const m = await sendWhatsApp({ companyId, to: r.phone, toName: r.name, body: render(a.template, ctx.data), category: a.category, customerId: r.customerId });
      return `WhatsApp → ${r.name}: ${m.status}`;
    }
    case "AI_CALL": {
      if (!hasFeature(plan, "aiCalls")) return "AI call: skipped (needs Pro Max plan)";
      const r = await recipient(companyId, a.to, ctx);
      if (!r?.phone) return `AI call → ${a.to}: skipped (no phone)`;
      if (!r.optIn) return `AI call → ${r.name}: skipped (no consent)`;
      const m = await placeAiCall({ companyId, to: r.phone, toName: r.name, script: render(a.script, ctx.data), customerId: r.customerId });
      return `AI call → ${r.name}: ${m.status}`;
    }
    case "CREATE_TASK": {
      let assigneeId = ctx.ownerId ?? ctx.rep?.id ?? null;
      if (a.assignTo === "manager") assigneeId = (await managerOf(companyId, ctx.rep?.managerId))?.id ?? null;
      const due = new Date(Date.now() + (a.dueInDays ?? 1) * 86400000);
      await db.insert(t.tasks).values({ companyId, title: render(a.title, ctx.data), assigneeId, customerId: ctx.customer?.id ?? null, leadId: ctx.leadId ?? null, dueAt: due, source: "workflow" });
      return `Task created: ${render(a.title, ctx.data)}`;
    }
    case "SET_LEAD_STATUS": {
      if (!ctx.leadId) return "Lead status: skipped (no lead)";
      await db.update(t.leads).set({ status: a.status as never }).where(eq(t.leads.id, ctx.leadId));
      return `Lead status → ${a.status}`;
    }
  }
}
