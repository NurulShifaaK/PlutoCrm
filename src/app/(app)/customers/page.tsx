import Link from "next/link";
import { and, asc, desc, eq, ilike, isNull, lt, or, sql } from "drizzle-orm";
import { Plus, Download, Pencil, Upload } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { PageHeader, Card, Badge, SearchBox, Tabs } from "@/components/ui";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string; city?: string }> }) {
  const { company, user } = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const { q, filter, city } = await searchParams;
  const cutoff = new Date(Date.now() - company.inactiveDays * 86400000);
  const where = and(
    eq(t.customers.companyId, company.id),
    q ? or(ilike(t.customers.name, `%${q}%`), ilike(t.customers.phone, `%${q}%`), ilike(t.customers.contactName, `%${q}%`)) : undefined,
    city ? eq(t.customers.city, city) : undefined,
    filter === "at-risk" ? lt(t.customers.lastOrderAt, cutoff) : filter === "distributors" ? eq(t.customers.type, "DISTRIBUTOR") : filter === "no-gps" ? isNull(t.customers.lat) : undefined,
  );
  const rows = await db.select({
    c: t.customers, owner: t.users.name,
    outstanding: sql<number>`coalesce((select sum(i.total - i.paid) from invoices i where i.customer_id = "customers"."id" and i.status in ('UNPAID','PARTIAL','OVERDUE')),0)::float`,
    sales90: sql<number>`coalesce((select sum(o.total) from orders o where o.customer_id = "customers"."id" and o.created_at > now() - interval '90 days'),0)::float`,
  }).from(t.customers).leftJoin(t.users, eq(t.users.id, t.customers.ownerId)).where(where)
    .orderBy(filter === "at-risk" ? asc(t.customers.lastOrderAt) : desc(sql`4`)).limit(500);
  const cities = await db.selectDistinct({ city: t.customers.city }).from(t.customers).where(eq(t.customers.companyId, company.id));
  return (
    <>
      <PageHeader title="Customers" crumbs={["Sales", "Customers"]}>
        <form className="flex gap-2"><SearchBox defaultValue={q} placeholder="Search name, phone…" />
          <select name="city" defaultValue={city ?? ""} className="input h-10 w-40 rounded-full"><option value="">All areas</option>{cities.filter((c) => c.city).map((c) => <option key={c.city!}>{c.city}</option>)}</select>
          {filter && <input type="hidden" name="filter" value={filter} />}
          <button className="pill-dark">Go</button></form>
        <a href="/api/export/customers" className="pill-ghost"><Download size={15} /> Export</a>
        {isAdmin && <Link href="/import" className="pill-ghost"><Upload size={15} /> Import Excel</Link>}
        <Link href="/customers/new" className="pill-primary"><Plus size={16} /> New customer</Link>
      </PageHeader>
      <Tabs active={filter === "at-risk" ? "Going quiet" : filter === "distributors" ? "Distributors" : filter === "no-gps" ? "No GPS pin" : "All"} items={[
        { href: "/customers", label: "All" }, { href: "/customers?filter=at-risk", label: "Going quiet" },
        { href: "/customers?filter=distributors", label: "Distributors" }, { href: "/customers?filter=no-gps", label: "No GPS pin" },
      ]} />
      <Card>
        <div className="overflow-x-auto -mx-5 -my-2">
          <table className="tbl">
            <thead><tr><th>Customer</th><th>Area</th><th>Owner</th><th>Last order</th><th className="text-right">Sales (90d)</th><th className="text-right">Outstanding</th><th></th></tr></thead>
            <tbody>
              {rows.map(({ c, owner, outstanding, sales90 }) => {
                const quiet = c.lastOrderAt && c.lastOrderAt < cutoff;
                return (
                  <tr key={c.id}>
                    <td><Link href={`/customers/${c.id}`} className="font-medium hover:text-brand">{c.name}</Link><div className="text-[11px] text-ink-mute">{c.contactName} · {c.phone}</div></td>
                    <td>{c.city}</td><td>{owner ?? "—"}</td>
                    <td><span className={quiet ? "text-[#C42B2B]" : ""}>{fmtDate(c.lastOrderAt)}</span></td>
                    <td className="text-right">{inr(sales90)}</td>
                    <td className="text-right font-semibold">{outstanding > 0 ? inr(outstanding) : "—"}</td>
                    <td className="text-right space-x-1 whitespace-nowrap">{isAdmin && <Link href={`/customers/${c.id}/edit`} title="Edit" className="icon-btn h-8 w-8 align-middle"><Pencil size={13} /></Link>}{c.type === "DISTRIBUTOR" && <Badge tone="violet">Distributor</Badge>}{quiet && <Badge tone="red">Quiet</Badge>}{c.creditLimit > 0 && outstanding > c.creditLimit && <Badge tone="amber">Over limit</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <div className="text-center text-sm text-ink-mute py-10">No customers found.</div>}
        </div>
      </Card>
    </>
  );
}
