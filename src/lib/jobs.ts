// Scheduled jobs (call /api/cron every 15-60 minutes, or `npm run cron`).
import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { runTrigger } from "./workflows";
import { monthIST, todayIST } from "./format";

export async function runJobs() {
  const out: string[] = [];
  const now = new Date();
  // 1) Overdue invoices
  const overdue = await db.query.invoices.findMany({
    where: and(inArray(t.invoices.status, ["UNPAID", "PARTIAL"]), lt(t.invoices.dueDate, now)),
    with: { customer: true },
  });
  for (const inv of overdue) {
    await db.update(t.invoices).set({ status: "OVERDUE" }).where(eq(t.invoices.id, inv.id));
    const days = Math.floor((now.getTime() - inv.dueDate.getTime()) / 86400000);
    await runTrigger(inv.companyId, "INVOICE_OVERDUE", { type: "invoice", id: inv.id }, {
      data: { "invoice.number": inv.number, "invoice.balance": inv.total - inv.paid, "invoice.daysOverdue": days, "customer.name": inv.customer.name, "customer.city": inv.customer.city },
      customer: inv.customer, ownerId: inv.customer.ownerId,
    }, "overdue");
  }
  out.push(`overdue invoices: ${overdue.length}`);

  // 2) Inactive customers (once per customer per month)
  const companies = await db.query.companies.findMany();
  for (const c of companies) {
    const cutoff = new Date(now.getTime() - c.inactiveDays * 86400000);
    const idle = await db.query.customers.findMany({
      where: and(eq(t.customers.companyId, c.id), or(lt(t.customers.lastOrderAt, cutoff), and(isNull(t.customers.lastOrderAt), lt(t.customers.createdAt, cutoff)))),
      limit: 200,
    });
    for (const cu of idle) {
      const days = Math.floor((now.getTime() - (cu.lastOrderAt ?? cu.createdAt).getTime()) / 86400000);
      await runTrigger(c.id, "CUSTOMER_INACTIVE", { type: "customer", id: cu.id }, {
        data: { "customer.name": cu.name, "customer.daysSinceOrder": days, "customer.city": cu.city }, customer: cu, ownerId: cu.ownerId,
      }, monthIST());
    }
    out.push(`${c.name}: inactive customers ${idle.length}`);

    // 3) Reps who haven't started work by day start hour (IST)
    const hourIST = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }).format(now));
    const dow = new Date(`${todayIST()}T12:00:00+05:30`).getDay();
    if (hourIST >= c.dayStartHour && dow !== 0) {
      const reps = await db.select().from(t.users).where(and(eq(t.users.companyId, c.id), eq(t.users.role, "REP"), eq(t.users.active, true),
        sql`not exists (select 1 from attendances a where a.user_id = "users"."id" and a.date = ${todayIST()})`));
      for (const r of reps) {
        await runTrigger(c.id, "REP_NOT_STARTED", { type: "user", id: r.id }, { data: { "rep.name": r.name }, rep: r }, todayIST());
      }
      out.push(`${c.name}: reps not started ${reps.length}`);
    }
  }
  return out;
}
