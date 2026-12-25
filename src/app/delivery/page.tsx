import { PlanBanner } from "@/components/PlanBanner";
import { and, desc, eq, gte, inArray, isNull, or } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { monthIST, startOfTodayIST, startOfMonthIST } from "@/lib/format";
import { incentiveFor } from "@/lib/incentives";
import { DeliveryApp } from "./DeliveryApp";

export const dynamic = "force-dynamic";

export default async function DeliveryPage() {
  const { user, company, access } = await requireUser(["DELIVERY", "ADMIN", "MANAGER"]);
  const pending = await db.query.orders.findMany({
    where: and(eq(t.orders.companyId, company.id), eq(t.orders.status, "CONFIRMED"), or(eq(t.orders.deliveryUserId, user.id), isNull(t.orders.deliveryUserId))),
    with: { customer: true, items: { with: { product: true } } }, orderBy: [t.orders.createdAt], limit: 100,
  });
  const done = await db.query.orders.findMany({
    where: and(eq(t.orders.companyId, company.id), eq(t.orders.deliveryUserId, user.id), gte(t.orders.deliveredAt, startOfMonthIST())),
    columns: { id: true, number: true, createdAt: true, deliveredAt: true, total: true }, with: { customer: { columns: { name: true } } }, orderBy: [desc(t.orders.deliveredAt)], limit: 200,
  });
  const today = startOfTodayIST();
  const incentive = await incentiveFor(company.id, user.id, monthIST());
  return (
    <>
    <div className="max-w-md mx-auto"><PlanBanner access={access} compact /></div>
    <DeliveryApp
      me={{ name: user.name }} company={company.name} incentive={incentive}
      pending={pending.map((o) => ({ id: o.id, number: o.number, total: o.total, createdAt: o.createdAt.toISOString(), mine: o.deliveryUserId === user.id,
        customer: { name: o.customer.name, phone: o.customer.phone, address: o.customer.address, city: o.customer.city, lat: o.customer.lat, lng: o.customer.lng },
        items: o.items.map((i) => `${i.product.name} × ${i.qty}`) }))}
      stats={{ today: done.filter((d) => d.deliveredAt! >= today).length, month: done.length,
        onTime: done.filter((d) => d.deliveredAt!.getTime() - d.createdAt.getTime() <= 48 * 3600000).length }}
    />
    </>
  );
}
