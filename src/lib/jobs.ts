// Scheduled jobs (call /api/cron every 15-60 minutes, or `npm run cron`).
import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { runTrigger } from "./workflows";
import { monthIST, todayIST } from "./format";
import { accessFor } from "./subscription";
import { sendWhatsApp } from "./messaging";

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
    if (!accessFor(c).canWrite) continue; // expired businesses: no automations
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
  out.push(...(await licenceReminders()));
  return out;
}

/** WhatsApp reminders to each business admin: 10, 5, 3 and 1 day before expiry, on the first read-only day and the day before blocking. Once per day. */
export async function licenceReminders() {
  const out: string[] = [];
  const owner = await db.query.users.findFirst({ where: eq(t.users.isSuperAdmin, true) });
  if (!owner) return out;
  const day = todayIST();
  const all = await db.query.companies.findMany({ with: { users: { where: eq(t.users.role, "ADMIN"), columns: { name: true, phone: true, isSuperAdmin: true } } } });
  for (const c of all) {
    if (c.users.some((u) => u.isSuperAdmin)) continue;
    const a = accessFor(c);
    if (!a.validUntil) continue;
    const left = a.daysLeft ?? 0;
    const afterDays = -left; // days since expiry
    const remind = (a.status === "EXPIRING" && [10, 5, 3, 1].includes(left)) || (a.status === "READ_ONLY" && [1, 6].includes(afterDays));
    if (!remind) continue;
    const key = `${c.id}:${day}`;
    const done = await db.query.auditLogs.findFirst({ where: and(eq(t.auditLogs.action, "licence_reminder"), eq(t.auditLogs.entityId, key)) });
    if (done) continue;
    const admin = c.users[0];
    const to = admin?.phone || c.phone;
    if (!to) continue;
    const d = a.validUntil.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
    const b = a.blockOn!.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
    const body = a.status === "EXPIRING"
      ? `Hi ${admin?.name ?? ""}, your Pluto CRM plan for ${c.name} ends on ${d} (${left} day${left === 1 ? "" : "s"} left). Please renew to avoid interruption for your team.`
      : `Hi ${admin?.name ?? ""}, your Pluto CRM plan for ${c.name} expired on ${d}. The CRM is read-only now and all logins will stop on ${b}. Please renew – your data is safe.`;
    // Logged in your own (platform) outbox, not the customer's.
    await sendWhatsApp({ companyId: owner.companyId, to, toName: admin?.name ?? c.name, body });
    await db.insert(t.auditLogs).values({ companyId: owner.companyId, userId: null, action: "licence_reminder", entity: "company", entityId: key });
    out.push(`licence reminder: ${c.name}`);
  }
  return out;
}
