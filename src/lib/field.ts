// Field operations: attendance, GPS check-in with fraud checks, location pings.
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { distanceMeters } from "./geo";
import { activity } from "./audit";
import { runTrigger } from "./workflows";
import { todayIST } from "./format";

type Actor = { companyId: string; userId: string };

export async function startDay(actor: Actor, lat?: number | null, lng?: number | null) {
  const date = todayIST();
  await db.insert(t.attendances).values({ companyId: actor.companyId, userId: actor.userId, date, startLat: lat ?? null, startLng: lng ?? null }).onConflictDoNothing();
  if (lat != null && lng != null) await ping(actor, lat, lng);
}

export async function endDay(actor: Actor) {
  await db.update(t.attendances).set({ endAt: new Date() }).where(and(eq(t.attendances.userId, actor.userId), eq(t.attendances.date, todayIST())));
}

export async function ping(actor: Actor, lat: number, lng: number) {
  await db.insert(t.locationPings).values({ userId: actor.userId, lat, lng });
  await db.update(t.users).set({ lastLat: lat, lastLng: lng, lastSeenAt: new Date() }).where(eq(t.users.id, actor.userId));
}

export type CheckInInput = {
  customerId: string; lat?: number | null; lng?: number | null; accuracy?: number | null; mock?: boolean;
  photo?: string | null; clientId?: string | null; at?: string | null;
};

export async function checkIn(actor: Actor, input: CheckInInput) {
  if (input.clientId) {
    const ex = await db.query.visits.findFirst({ where: eq(t.visits.clientId, input.clientId) });
    if (ex) return ex;
  }
  const company = await db.query.companies.findFirst({ where: eq(t.companies.id, actor.companyId) });
  const customer = await db.query.customers.findFirst({ where: and(eq(t.customers.id, input.customerId), eq(t.customers.companyId, actor.companyId)) });
  if (!customer || !company) throw new Error("Customer not found");

  const reasons: string[] = [];
  let distanceM: number | null = null;
  if (input.lat == null || input.lng == null) reasons.push("No GPS location");
  else if (customer.lat != null && customer.lng != null) {
    distanceM = Math.round(distanceMeters(input.lat, input.lng, customer.lat, customer.lng));
    if (distanceM > company.geofenceMeters) reasons.push(`${distanceM} m away from shop (limit ${company.geofenceMeters} m)`);
  } else {
    // First visit geo-tags the shop
    await db.update(t.customers).set({ lat: input.lat, lng: input.lng }).where(eq(t.customers.id, customer.id));
  }
  if (input.mock) reasons.push("Fake GPS app detected");
  if (input.accuracy != null && input.accuracy > 250) reasons.push(`Weak GPS accuracy (${Math.round(input.accuracy)} m)`);

  // Impossible travel: compare with last visit of this rep today
  if (input.lat != null && input.lng != null) {
    const last = await db.query.visits.findFirst({ where: eq(t.visits.repId, actor.userId), orderBy: (v, { desc }) => [desc(v.checkInAt)] });
    if (last?.lat != null && last.lng != null) {
      const mins = (Date.now() - last.checkInAt.getTime()) / 60000;
      const km = distanceMeters(last.lat, last.lng, input.lat, input.lng) / 1000;
      if (mins > 0 && mins < 240 && km / (mins / 60) > 90) reasons.push(`Impossible travel (${km.toFixed(1)} km in ${Math.round(mins)} min)`);
    }
  }

  const [visit] = await db.insert(t.visits).values({
    companyId: actor.companyId, repId: actor.userId, customerId: customer.id,
    checkInAt: input.at ? new Date(input.at) : new Date(),
    lat: input.lat ?? null, lng: input.lng ?? null, accuracy: input.accuracy ?? null, distanceM,
    mockLocation: !!input.mock, flagged: reasons.length > 0, flagReason: reasons.join("; ") || null,
    photo: input.photo ?? null, clientId: input.clientId ?? null,
  }).returning();
  if (input.lat != null && input.lng != null) await ping(actor, input.lat, input.lng);
  await activity(actor.companyId, "visit", `Visited ${customer.name}${visit.flagged ? " (flagged)" : ""}`, { userId: actor.userId, customerId: customer.id });

  if (visit.flagged) {
    const rep = await db.query.users.findFirst({ where: eq(t.users.id, actor.userId) });
    await runTrigger(actor.companyId, "VISIT_FLAGGED", { type: "visit", id: visit.id }, {
      data: { "rep.name": rep?.name, "customer.name": customer.name, "visit.distanceM": distanceM ?? 0, "visit.reason": visit.flagReason },
      rep, customer: { ...customer, whatsappOptIn: false },
    });
  }
  return visit;
}

export async function checkOut(actor: Actor, visitId: string, outcome: "ORDER" | "NO_ORDER" | "COLLECTION" | "SHOP_CLOSED", noOrderReason?: string | null, notes?: string | null) {
  await db.update(t.visits).set({ checkOutAt: new Date(), outcome, noOrderReason: noOrderReason ?? null, notes: notes ?? null })
    .where(and(eq(t.visits.id, visitId), eq(t.visits.repId, actor.userId)));
}
