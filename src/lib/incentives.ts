// Incentive engine: turns the company's incentive rules into a monthly payout per employee.
// Everything is calculated live from orders, invoices/payments, attendance and deliveries.
import { and, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { startOfMonthIST, todayIST } from "./format";

export const RULE_TYPES: Record<string, { label: string; help: string }> = {
  PRODUCT_PCT: { label: "% of sales (product / brand)", help: "Pays a % of the sales value of the chosen brand, category or product." },
  TARGET_BONUS: { label: "Fixed bonus on reaching a sales target", help: "Pays the fixed amount when sales of the chosen scope reach the target in the month." },
  ABOVE_TARGET_PCT: { label: "% on every ₹1 lakh above target", help: "After the target, pays the % on every full ₹1,00,000 of extra sales." },
  SLAB: { label: "Slab: amount per period target", help: "Month is split into periods (e.g. 10 days). Pays the amount for each period where sales reach the slab value." },
  ATTENDANCE: { label: "Attendance", help: "Full amount with no leave, the reduced amount with 1 day of leave, nothing beyond that. Counts Monday–Saturday." },
  COLLECTION: { label: "Collection %", help: "Pays the amount when money collected in the month ÷ amount billed in the month reaches the %." },
  DELIVERY_TAT: { label: "Delivery on time", help: "Pays the amount when every delivery in the month was completed within the hours set." },
  MANUAL: { label: "Manual (admin approves)", help: "Pays the amount when an admin ticks it for that person and month (e.g. weekly reconciliation)." },
};

export const APPLIES_TO: Record<string, string> = {
  ALL: "Everyone",
  SALES: "Sales team",
  DELIVERY: "Delivery team",
  OFFICE: "Office (admins & managers)",
};

type Rule = typeof t.incentiveRules.$inferSelect;
type User = typeof t.users.$inferSelect;
export type IncentiveLine = { ruleId: string; name: string; type: string; basis: string; earned: number; progress?: number; split?: { pct: number; amount: number }[]; manual?: { approved: boolean } };
export type Payout = { user: Pick<User, "id" | "name" | "role" | "designation">; lines: IncentiveLine[]; total: number; sales: number };

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export function ruleApplies(rule: Rule, u: Pick<User, "role" | "designation">) {
  const a = rule.appliesTo;
  if (a === "ALL") return true;
  if (a === "SALES") return u.role === "REP";
  if (a === "DELIVERY") return u.role === "DELIVERY";
  if (a === "OFFICE" || a === "ADMIN") return u.role === "ADMIN" || u.role === "MANAGER";
  if (a.startsWith("designation:")) return (u.designation ?? "").toLowerCase() === a.slice(12).toLowerCase();
  return false;
}

function inScope(rule: Rule, row: { brand: string | null; category: string | null; productId: string }) {
  const v = (rule.scopeValue ?? "").trim().toLowerCase();
  switch (rule.scopeType) {
    case "BRAND": return (row.brand ?? "").toLowerCase() === v;
    case "CATEGORY": return (row.category ?? "").toLowerCase() === v;
    case "PRODUCT": return row.productId === rule.scopeValue;
    default: return true;
  }
}

function splitOf(rule: Rule, earned: number) {
  if (!rule.split || earned <= 0) return undefined;
  const parts = rule.split.split(/[,/ ]+/).map(Number).filter((n) => n > 0);
  if (parts.length < 2) return undefined;
  const sum = parts.reduce((a, b) => a + b, 0);
  return parts.map((p) => ({ pct: p, amount: (earned * p) / sum }));
}

function workdays(from: Date, to: Date) {
  let n = 0;
  for (let d = new Date(from); d < to; d = new Date(d.getTime() + 86400000)) {
    const dow = new Date(d.getTime() + 5.5 * 3600000).getUTCDay();
    if (dow !== 0) n++;
  }
  return n;
}

export async function computePayouts(companyId: string, month: string, onlyUserIds?: string[]): Promise<Payout[]> {
  const from = startOfMonthIST(month);
  const to = new Date(from); to.setMonth(to.getMonth() + 1);
  const now = new Date();
  const until = now < to ? new Date(`${todayIST()}T00:00:00+05:30`).getTime() + 86400000 : to.getTime();
  const daysInMonth = Math.round((to.getTime() - from.getTime()) / 86400000);

  const rules = (await db.query.incentiveRules.findMany({ where: and(eq(t.incentiveRules.companyId, companyId), eq(t.incentiveRules.active, true)), orderBy: [t.incentiveRules.sortOrder, t.incentiveRules.createdAt] }));
  let users = await db.query.users.findMany({ where: and(eq(t.users.companyId, companyId), eq(t.users.active, true)) });
  if (onlyUserIds) users = users.filter((u) => onlyUserIds.includes(u.id));
  const ids = users.map((u) => u.id).concat("-");

  // Sales lines (value before GST) per salesman with brand/category/day
  const lines = await db.select({
    repId: t.orders.repId, productId: t.orderItems.productId, brand: t.products.brand, category: t.products.category,
    value: sql<number>`(${t.orderItems.price} * ${t.orderItems.qty})::float`,
    day: sql<number>`extract(day from ${t.orders.createdAt} at time zone 'Asia/Kolkata')::int`,
  }).from(t.orderItems).innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId)).innerJoin(t.products, eq(t.products.id, t.orderItems.productId))
    .where(and(eq(t.orders.companyId, companyId), gte(t.orders.createdAt, from), lt(t.orders.createdAt, to), ne(t.orders.status, "CANCELLED"), inArray(t.orders.repId, ids)));

  const att = await db.select({ userId: t.attendances.userId, n: sql<number>`count(*)::int` }).from(t.attendances)
    .where(and(eq(t.attendances.companyId, companyId), gte(t.attendances.date, month + "-01"), lt(t.attendances.date, month + "-32"))).groupBy(t.attendances.userId);

  const billed = await db.select({ repId: t.orders.repId, v: sql<number>`sum(${t.invoices.total})::float` }).from(t.invoices)
    .innerJoin(t.orders, eq(t.orders.id, t.invoices.orderId))
    .where(and(eq(t.invoices.companyId, companyId), gte(t.invoices.issueDate, from), lt(t.invoices.issueDate, to), ne(t.invoices.status, "CANCELLED"))).groupBy(t.orders.repId);
  const collected = await db.select({ repId: t.orders.repId, v: sql<number>`sum(${t.payments.amount})::float` }).from(t.payments)
    .innerJoin(t.invoices, eq(t.invoices.id, t.payments.invoiceId)).innerJoin(t.orders, eq(t.orders.id, t.invoices.orderId))
    .where(and(eq(t.invoices.companyId, companyId), gte(t.payments.paidAt, from), lt(t.payments.paidAt, to))).groupBy(t.orders.repId);

  const deliveries = await db.select({ userId: t.orders.deliveryUserId, hours: sql<number>`(extract(epoch from (${t.orders.deliveredAt} - ${t.orders.createdAt})) / 3600)::float` })
    .from(t.orders).where(and(eq(t.orders.companyId, companyId), gte(t.orders.deliveredAt, from), lt(t.orders.deliveredAt, to)));

  const awards = rules.some((r) => r.type === "MANUAL")
    ? await db.query.incentiveAwards.findMany({ where: and(eq(t.incentiveAwards.month, month), inArray(t.incentiveAwards.ruleId, rules.map((r) => r.id).concat("-"))) })
    : [];

  const wd = workdays(from, new Date(Math.min(until, to.getTime())));

  return users.map((u) => {
    const mine = lines.filter((l) => l.repId === u.id);
    const out: IncentiveLine[] = [];
    for (const r of rules) {
      if (!ruleApplies(r, u)) continue;
      const scoped = mine.filter((l) => inScope(r, l));
      const sales = scoped.reduce((s, l) => s + l.value, 0);
      const scopeName = r.scopeType === "ALL" ? "all products" : r.scopeValue ?? "";
      let earned = 0, basis = "", progress: number | undefined;
      switch (r.type) {
        case "PRODUCT_PCT":
          earned = (sales * (r.pct ?? 0)) / 100;
          basis = `${r.pct}% of ${inr(sales)} (${scopeName})`;
          break;
        case "TARGET_BONUS": {
          const tg = r.threshold ?? 0;
          progress = tg ? Math.min(100, (sales / tg) * 100) : 0;
          earned = tg && sales >= tg ? r.amount ?? 0 : 0;
          basis = `${inr(sales)} of ${inr(tg)} target (${scopeName})`;
          break;
        }
        case "ABOVE_TARGET_PCT": {
          const extra = Math.max(0, sales - (r.threshold ?? 0));
          const lakhs = Math.floor(extra / 100000);
          earned = (lakhs * 100000 * (r.pct ?? 0)) / 100;
          basis = extra > 0 ? `${lakhs} full lakh above ${inr(r.threshold ?? 0)} × ${r.pct}%` : `Starts after ${inr(r.threshold ?? 0)} (${scopeName})`;
          break;
        }
        case "SLAB": {
          const w = Math.max(1, r.windowDays ?? 10);
          const periods = Math.max(1, Math.floor(daysInMonth / w)); // last period runs to month end (e.g. 1-10, 11-20, 21-31)
          let hit = 0; const parts: string[] = [];
          for (let p = 0; p < periods; p++) {
            const lo = p * w + 1, hi = p === periods - 1 ? 31 : (p + 1) * w;
            const v = scoped.filter((l) => l.day >= lo && l.day <= hi).reduce((s, l) => s + l.value, 0);
            if (v >= (r.threshold ?? Infinity)) hit++;
            parts.push(`${lo}-${Math.min(hi, daysInMonth)}: ${inr(v)}`);
          }
          earned = hit * (r.amount ?? 0);
          basis = `${hit}/${periods} periods reached ${inr(r.threshold ?? 0)} · ${parts.join(" · ")}`;
          break;
        }
        case "ATTENDANCE": {
          const present = att.find((a) => a.userId === u.id)?.n ?? 0;
          const absent = Math.max(0, wd - present);
          earned = absent === 0 ? r.amount ?? 0 : absent === 1 ? r.partialAmount ?? 0 : 0;
          progress = wd ? Math.min(100, (present / wd) * 100) : 0;
          basis = `${present}/${wd} working days present${absent ? ` · ${absent} day(s) leave` : ""}`;
          break;
        }
        case "COLLECTION": {
          const b = billed.find((x) => x.repId === u.id)?.v ?? 0;
          const c = collected.find((x) => x.repId === u.id)?.v ?? 0;
          const pct = b ? (c / b) * 100 : 0;
          progress = Math.min(100, (pct / Math.max(1, r.threshold ?? 100)) * 100);
          earned = b > 0 && pct >= (r.threshold ?? 100) ? r.amount ?? 0 : 0;
          basis = `Collected ${inr(c)} of ${inr(b)} billed (${pct.toFixed(0)}%, needs ${r.threshold ?? 100}%)`;
          break;
        }
        case "DELIVERY_TAT": {
          const mineD = deliveries.filter((d) => d.userId === u.id);
          const ok = mineD.filter((d) => d.hours <= (r.threshold ?? 48)).length;
          progress = mineD.length ? (ok / mineD.length) * 100 : 0;
          earned = mineD.length > 0 && ok === mineD.length ? r.amount ?? 0 : 0;
          basis = `${ok}/${mineD.length} deliveries within ${r.threshold ?? 48} hrs`;
          break;
        }
        case "MANUAL": {
          const a = awards.find((x) => x.ruleId === r.id && x.userId === u.id);
          earned = a?.approved ? r.amount ?? 0 : 0;
          basis = a?.approved ? "Approved by admin" : "Waiting for admin approval";
          out.push({ ruleId: r.id, name: r.name, type: r.type, basis, earned, manual: { approved: !!a?.approved } });
          continue;
        }
      }
      out.push({ ruleId: r.id, name: r.name, type: r.type, basis, earned, progress, split: splitOf(r, earned) });
    }
    return {
      user: { id: u.id, name: u.name, role: u.role, designation: u.designation },
      lines: out, total: out.reduce((s, l) => s + l.earned, 0), sales: mine.reduce((s, l) => s + l.value, 0),
    };
  });
}

export async function incentiveFor(companyId: string, userId: string, month: string) {
  const [p] = await computePayouts(companyId, month, [userId]);
  return p?.total ?? 0;
}
