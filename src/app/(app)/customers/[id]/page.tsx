import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, sql } from "drizzle-orm";
import { Pencil, ShoppingBag, Phone, Sparkles } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, fmtDate, fmtDateTime } from "@/lib/format";
import { Card, PageHeader, StatusBadge, Badge } from "@/components/ui";
import { ClientMap } from "@/components/ClientMap";
import { suggestionsForCustomer } from "@/lib/insights";
import { hasFeature, type PlanId } from "@/lib/plans";
import { messageCustomer, addCustomerNote } from "../actions";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { company, user } = await requireUser();
  const c = await db.query.customers.findFirst({ where: and(eq(t.customers.id, id), eq(t.customers.companyId, company.id)), with: { owner: true } });
  if (!c) notFound();
  const [orders, invoices, visits, acts, msgs] = await Promise.all([
    db.query.orders.findMany({ where: eq(t.orders.customerId, id), with: { rep: true }, orderBy: [desc(t.orders.createdAt)], limit: 10 }),
    db.query.invoices.findMany({ where: eq(t.invoices.customerId, id), orderBy: [desc(t.invoices.issueDate)], limit: 10 }),
    db.query.visits.findMany({ where: eq(t.visits.customerId, id), with: { rep: true }, orderBy: [desc(t.visits.checkInAt)], limit: 8 }),
    db.query.activities.findMany({ where: eq(t.activities.customerId, id), with: { user: true }, orderBy: [desc(t.activities.createdAt)], limit: 15 }),
    db.query.messages.findMany({ where: eq(t.messages.customerId, id), orderBy: [desc(t.messages.createdAt)], limit: 5 }),
  ]);
  const [stats] = await db.select({
    lifetime: sql<number>`coalesce(sum(${t.orders.total}),0)::float`, n: sql<number>`count(*)::int`, avg: sql<number>`coalesce(avg(${t.orders.total}),0)::float`,
  }).from(t.orders).where(eq(t.orders.customerId, id));
  const [due] = await db.select({ v: sql<number>`coalesce(sum(${t.invoices.total} - ${t.invoices.paid}),0)::float` }).from(t.invoices)
    .where(and(eq(t.invoices.customerId, id), sql`${t.invoices.status} in ('UNPAID','PARTIAL','OVERDUE')`));
  const plan = company.plan as PlanId;
  const sugg = hasFeature(plan, "ai") ? await suggestionsForCustomer(company.id, id) : [];
  return (
    <>
      <PageHeader title={c.name} crumbs={["Sales", "Customers", c.city ?? ""]}>
        {c.phone && <a href={`tel:${c.phone}`} className="pill-ghost"><Phone size={15} /> Call</a>}
        {user.role === "ADMIN" && <Link href={`/customers/${id}/edit`} className="pill-ghost"><Pencil size={15} /> Edit</Link>}
        <Link href={`/orders/new?customerId=${id}`} className="pill-primary"><ShoppingBag size={15} /> New order</Link>
      </PageHeader>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div className="card"><div className="text-sm text-ink-soft">Lifetime sales</div><div className="text-2xl font-semibold mt-1">{inr(stats.lifetime, { compact: true })}</div><div className="text-xs text-ink-mute">{stats.n} orders</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Average order</div><div className="text-2xl font-semibold mt-1">{inr(stats.avg)}</div></div>
        <div className={`card ${c.creditLimit > 0 && due.v > c.creditLimit ? "ring-2 ring-[#E04848]" : ""}`}><div className="text-sm text-ink-soft">Outstanding</div><div className="text-2xl font-semibold mt-1">{inr(due.v)}</div><div className="text-xs text-ink-mute">Credit limit {inr(c.creditLimit)}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Last order</div><div className="text-2xl font-semibold mt-1">{fmtDate(c.lastOrderAt)}</div></div>
      </div>
      <div className="grid xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 space-y-4">
          {sugg.length > 0 && (
            <div className="card-dark">
              <div className="flex items-center gap-2 mb-3"><Sparkles size={18} /><span className="font-medium">Smart suggestions for next visit</span></div>
              <div className="grid md:grid-cols-2 gap-2">
                {sugg.map((s) => (
                  <div key={s.productId} className="rounded-2xl bg-white/10 p-3">
                    <div className="text-sm font-medium">{s.name} <span className="text-white/60">· {inr(s.price)}</span></div>
                    <div className="text-[11px] text-white/60 mt-0.5">{s.reason}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <Card title="Orders" href={`/orders?customerId=${id}`}>
            <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
              <thead><tr><th>Order</th><th>Date</th><th>Salesman</th><th>Status</th><th className="text-right">Total</th></tr></thead>
              <tbody>{orders.map((o) => <tr key={o.id}><td><Link href={`/orders/${o.id}`} className="font-medium hover:text-brand">{o.number}</Link></td><td>{fmtDate(o.createdAt)}</td><td>{o.rep?.name ?? "Office"}</td><td><StatusBadge s={o.status} /></td><td className="text-right font-semibold">{inr(o.total)}</td></tr>)}</tbody>
            </table></div>
          </Card>
          <Card title="Invoices" href={`/invoices?customerId=${id}`}>
            <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
              <thead><tr><th>Invoice</th><th>Due</th><th>Status</th><th className="text-right">Total</th><th className="text-right">Balance</th></tr></thead>
              <tbody>{invoices.map((i) => <tr key={i.id}><td><Link href={`/invoices/${i.id}`} className="font-medium hover:text-brand">{i.number}</Link></td><td>{fmtDate(i.dueDate)}</td><td><StatusBadge s={i.status} /></td><td className="text-right">{inr(i.total)}</td><td className="text-right font-semibold">{inr(i.total - i.paid)}</td></tr>)}</tbody>
            </table></div>
          </Card>
          <Card title="Recent visits" href="/field/visits">
            <div className="space-y-2">{visits.map((v) => (
              <div key={v.id} className="flex items-center justify-between text-sm">
                <span>{fmtDateTime(v.checkInAt)} · {v.rep.name}</span>
                <span className="flex items-center gap-2">{v.flagged && <Badge tone="red">Flagged</Badge>}<StatusBadge s={v.outcome} />{v.distanceM != null && <span className="text-[11px] text-ink-mute">{Math.round(v.distanceM)} m</span>}</span>
              </div>))}
              {!visits.length && <div className="text-sm text-ink-mute">No visits yet.</div>}
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Profile">
            <dl className="text-sm space-y-2">
              {[["Contact", c.contactName], ["Phone", c.phone], ["Email", c.email], ["GSTIN", c.gstin], ["Address", c.address], ["Type", c.type], ["Owner", c.owner?.name], ["WhatsApp consent", c.whatsappOptIn ? "Yes" : "No"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="text-ink-soft">{k}</dt><dd className="text-right">{v || "—"}</dd></div>
              ))}
            </dl>
            {c.lat != null && c.lng != null ? <div className="mt-4"><ClientMap markers={[{ lat: c.lat, lng: c.lng, label: c.name, big: true }]} height={200} zoom={15} /></div> : <div className="mt-4 text-xs text-ink-mute">No GPS pin yet – it’s saved on the first visit.</div>}
          </Card>
          <Card title="Message customer">
            <form action={messageCustomer.bind(null, id)} className="space-y-2">
              <select name="channel" className="input"><option value="WHATSAPP">WhatsApp message</option>{hasFeature(plan, "aiCalls") && <option value="AI_CALL">AI voice call (script)</option>}</select>
              <textarea name="body" rows={3} className="textarea" defaultValue={`Hi ${c.name}, `} />
              <button className="pill-primary">Send</button>
            </form>
            <div className="mt-3 space-y-1.5">{msgs.map((m) => <div key={m.id} className="text-[11px] text-ink-soft flex justify-between gap-2"><span className="truncate">{m.channel === "AI_CALL" ? "📞" : "💬"} {m.body}</span><StatusBadge s={m.status} /></div>)}</div>
          </Card>
          <Card title="Timeline">
            <form action={addCustomerNote.bind(null, id)} className="flex gap-2 mb-3"><input name="note" placeholder="Add a note…" className="input" /><button className="pill-dark">Add</button></form>
            <div className="space-y-3">{acts.map((a) => (
              <div key={a.id} className="text-sm border-l-2 border-brand pl-3"><div>{a.message}</div><div className="text-[11px] text-ink-mute">{a.user?.name ?? "System"} · {fmtDateTime(a.createdAt)}</div></div>
            ))}</div>
          </Card>
        </div>
      </div>
    </>
  );
}
