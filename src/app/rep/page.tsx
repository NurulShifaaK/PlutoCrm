import { PlanBanner } from "@/components/PlanBanner";
import { and, asc, eq, gte, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { dowIST, monthIST, startOfMonthIST, startOfTodayIST, todayIST } from "@/lib/format";
import { hasFeature, type PlanId } from "@/lib/plans";
import { RepApp } from "./RepApp";
import { incentiveFor } from "@/lib/incentives";

export const dynamic = "force-dynamic";

export default async function RepPage() {
  const { user, company, access } = await requireUser(["REP", "ADMIN", "MANAGER"]);
  const today = startOfTodayIST();
  const beats = await db.query.beats.findMany({ where: and(eq(t.beats.companyId, company.id), eq(t.beats.repId, user.id), eq(t.beats.dayOfWeek, dowIST())), with: { stops: { with: { customer: true }, orderBy: [t.beatStops.sequence] } } });
  const stops = beats.flatMap((b) => b.stops.map((s) => ({ id: s.customer.id, name: s.customer.name, city: s.customer.city, phone: s.customer.phone, lat: s.customer.lat, lng: s.customer.lng, beat: b.name })));
  const myShops = await db.query.customers.findMany({ where: and(eq(t.customers.companyId, company.id), eq(t.customers.ownerId, user.id)), orderBy: [asc(t.customers.name)], columns: { id: true, name: true, city: true, phone: true, lat: true, lng: true } });
  const products = await db.query.products.findMany({ where: and(eq(t.products.companyId, company.id), eq(t.products.active, true)), orderBy: [asc(t.products.category), asc(t.products.name)], columns: { id: true, name: true, price: true, gstRate: true, category: true, mustSell: true } });
  const visits = await db.query.visits.findMany({ where: and(eq(t.visits.repId, user.id), gte(t.visits.checkInAt, today)), columns: { customerId: true, outcome: true, clientId: true } });
  const att = await db.query.attendances.findFirst({ where: and(eq(t.attendances.userId, user.id), eq(t.attendances.date, todayIST())) });
  const [todaySales] = await db.select({ v: sql<number>`coalesce(sum(${t.orders.total}),0)::float` }).from(t.orders).where(and(eq(t.orders.repId, user.id), gte(t.orders.createdAt, today)));
  const [monthSales] = await db.select({ v: sql<number>`coalesce(sum(${t.orders.total}),0)::float` }).from(t.orders).where(and(eq(t.orders.repId, user.id), gte(t.orders.createdAt, startOfMonthIST())));
  const target = await db.query.targets.findFirst({ where: and(eq(t.targets.userId, user.id), eq(t.targets.month, monthIST())) });
  const incentive = await incentiveFor(company.id, user.id, monthIST());
  return (
    <>
    <div className="max-w-md mx-auto"><PlanBanner access={access} compact /></div>
    <RepApp
      me={{ name: user.name, role: user.role }}
      company={{ name: company.name, ai: hasFeature(company.plan as PlanId, "ai") }}
      date={todayIST()}
      started={!!att}
      stops={stops}
      shops={myShops}
      products={products}
      serverVisits={visits.map((v) => ({ customerId: v.customerId, outcome: v.outcome }))}
      stats={{ today: todaySales.v, month: monthSales.v, target: target?.salesAmount ?? 0, incentive }}
    />
    </>
  );
}
