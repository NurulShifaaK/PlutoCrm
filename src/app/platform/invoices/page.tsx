import Link from "next/link";
import { desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
export default async function Invoices() {
  await requireSuperAdmin();
  const list = await db.query.platformInvoices.findMany({ with: { company: true }, orderBy: [desc(t.platformInvoices.issueDate)] });
  return (
    <>
      <PageHeader title="Invoices & Receipts" crumbs={["Platform", "Invoices"]}><Link href="/platform/invoices/new" className="pill-primary"><Plus size={16} /> New invoice</Link></PageHeader>
      <Card>
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>Invoice</th><th>Business</th><th>Date</th><th>Status</th><th>Paid on</th><th className="text-right">Total</th></tr></thead>
          <tbody>{list.map((i) => (
            <tr key={i.id}><td><Link href={`/platform/invoices/${i.id}`} className="font-medium hover:text-brand">{i.number}</Link></td><td>{i.company.name}</td><td>{fmtDate(i.issueDate)}</td><td><StatusBadge s={i.status} /></td><td>{i.paidAt ? `${fmtDate(i.paidAt)} · ${i.paymentMethod ?? ""}` : "—"}</td><td className="text-right font-semibold">{i.status === "FREE" ? "Free" : inr(i.total)}</td></tr>
          ))}</tbody>
        </table></div>
        {!list.length && <div className="text-center text-sm text-ink-mute py-10">No invoices yet.</div>}
      </Card>
    </>
  );
}
