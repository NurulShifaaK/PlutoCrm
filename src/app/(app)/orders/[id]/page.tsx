import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { FileText, MapPin } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, fmtDateTime } from "@/lib/format";
import { Card, PageHeader, StatusBadge, Badge } from "@/components/ui";
import { setOrderStatus, makeInvoice, assignDelivery } from "../actions";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { company } = await requireUser();
  const o = await db.query.orders.findFirst({ where: and(eq(t.orders.id, id), eq(t.orders.companyId, company.id)), with: { customer: true, rep: true, invoice: true, deliveryUser: true, items: { with: { product: true } } } });
  if (!o) notFound();
  const drivers = await db.query.users.findMany({ where: and(eq(t.users.companyId, company.id), eq(t.users.role, "DELIVERY"), eq(t.users.active, true)) });
  const tat = o.deliveredAt ? (o.deliveredAt.getTime() - o.createdAt.getTime()) / 3600000 : null;
  const visit = o.visitId ? await db.query.visits.findFirst({ where: eq(t.visits.id, o.visitId) }) : null;
  return (
    <>
      <PageHeader title={`Order ${o.number}`} crumbs={["Sales", "Orders", o.number]}>
        {o.status !== "CANCELLED" && o.status !== "DELIVERED" && <form action={setOrderStatus.bind(null, id, "DELIVERED")}><button className="pill-ghost">Mark delivered</button></form>}
        {o.status !== "CANCELLED" && !o.invoice && <form action={setOrderStatus.bind(null, id, "CANCELLED")}><button className="pill-ghost">Cancel</button></form>}
        {o.invoice ? <Link href={`/invoices/${o.invoice.id}`} className="pill-primary"><FileText size={15} /> {o.invoice.number}</Link>
          : o.status !== "CANCELLED" && <form action={makeInvoice.bind(null, id)}><button className="pill-primary"><FileText size={15} /> Create invoice</button></form>}
      </PageHeader>
      <div className="grid xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Items">
          <div className="overflow-x-auto -mx-5"><table className="tbl">
            <thead><tr><th>Product</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">GST</th><th className="text-right">Total</th></tr></thead>
            <tbody>{o.items.map((i) => <tr key={i.id}><td>{i.product.name}<div className="text-[11px] text-ink-mute">{i.product.sku}</div></td><td className="text-right">{i.qty}</td><td className="text-right">{inr(i.price)}</td><td className="text-right">{i.gstRate}%</td><td className="text-right font-semibold">{inr(i.lineTotal)}</td></tr>)}</tbody>
          </table></div>
          <div className="ml-auto max-w-xs space-y-1.5 mt-4 text-sm">
            <div className="flex justify-between"><span className="text-ink-soft">Subtotal</span><span>{inr(o.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink-soft">GST</span><span>{inr(o.tax)}</span></div>
            <div className="flex justify-between text-lg font-semibold pt-2 border-t border-line"><span>Total</span><span>{inr(o.total)}</span></div>
          </div>
        </Card>
        <Card title="Summary">
          <dl className="text-sm space-y-2.5">
            <div className="flex justify-between"><dt className="text-ink-soft">Customer</dt><dd><Link className="text-brand" href={`/customers/${o.customerId}`}>{o.customer.name}</Link></dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">Salesman</dt><dd>{o.rep?.name ?? "Office"}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">Placed</dt><dd>{fmtDateTime(o.createdAt)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">Source</dt><dd><StatusBadge s={o.source} /></dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">Status</dt><dd><StatusBadge s={o.status} /></dd></div>
            {o.notes && <div><dt className="text-ink-soft">Notes</dt><dd className="mt-1">{o.notes}</dd></div>}
            {o.deliveredAt && <div className="flex justify-between"><dt className="text-ink-soft">Delivered</dt><dd>{fmtDateTime(o.deliveredAt)} {tat != null && <Badge tone={tat <= 48 ? "green" : "red"}>{Math.round(tat)} hrs</Badge>}</dd></div>}
          </dl>
          <form action={assignDelivery.bind(null, id)} className="mt-4 flex gap-2">
            <select name="deliveryUserId" defaultValue={o.deliveryUserId ?? ""} className="input h-10"><option value="">Delivery person…</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
            <button className="pill-dark h-10">Assign</button>
          </form>
          {!drivers.length && <p className="text-[11px] text-ink-mute mt-1">Add employees with “Delivery” access in Settings → Team.</p>}
          {visit && (
            <div className="mt-4 rounded-2xl bg-[#F4F5F7] p-3 text-sm">
              <div className="flex items-center gap-2 font-medium"><MapPin size={15} /> Taken during a visit</div>
              <div className="text-[12px] text-ink-soft mt-1">{fmtDateTime(visit.checkInAt)} · {visit.distanceM != null ? `${Math.round(visit.distanceM)} m from shop` : "no GPS"} {visit.flagged && <Badge tone="red">Flagged</Badge>}</div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
