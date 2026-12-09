"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { actor, str, numf } from "@/lib/actor";
import { audit } from "@/lib/audit";
import { optimiseRoute } from "@/lib/geo";

async function own(beatId: string, companyId: string) {
  const b = await db.query.beats.findFirst({ where: and(eq(t.beats.id, beatId), eq(t.beats.companyId, companyId)) });
  if (!b) throw new Error("Beat not found");
  return b;
}
export async function createBeat(f: FormData) {
  const a = await actor();
  const [b] = await db.insert(t.beats).values({ companyId: a.companyId, name: str(f, "name")!, repId: str(f, "repId"), dayOfWeek: numf(f, "dayOfWeek", 1) }).returning();
  await audit(a.companyId, a.userId, "create", "beat", b.id);
  redirect(`/field/beats/${b.id}`);
}
export async function updateBeat(id: string, f: FormData) {
  const a = await actor(); await own(id, a.companyId);
  await db.update(t.beats).set({ name: str(f, "name")!, repId: str(f, "repId"), dayOfWeek: numf(f, "dayOfWeek", 1) }).where(eq(t.beats.id, id));
  revalidatePath(`/field/beats/${id}`);
}
export async function addStop(id: string, f: FormData) {
  const a = await actor(); await own(id, a.companyId);
  const customerId = str(f, "customerId"); if (!customerId) return;
  const [{ m }] = await db.select({ m: sql<number>`coalesce(max(${t.beatStops.sequence}),0)::int` }).from(t.beatStops).where(eq(t.beatStops.beatId, id));
  await db.insert(t.beatStops).values({ beatId: id, customerId, sequence: m + 1 }).onConflictDoNothing();
  revalidatePath(`/field/beats/${id}`);
}
export async function removeStop(id: string, stopId: string) {
  const a = await actor(); await own(id, a.companyId);
  await db.delete(t.beatStops).where(and(eq(t.beatStops.id, stopId), eq(t.beatStops.beatId, id)));
  revalidatePath(`/field/beats/${id}`);
}
export async function moveStop(id: string, stopId: string, dir: -1 | 1) {
  const a = await actor(); await own(id, a.companyId);
  const stops = await db.query.beatStops.findMany({ where: eq(t.beatStops.beatId, id), orderBy: [t.beatStops.sequence] });
  const i = stops.findIndex((s) => s.id === stopId), j = i + dir;
  if (i < 0 || j < 0 || j >= stops.length) return;
  [stops[i], stops[j]] = [stops[j], stops[i]];
  for (const [k, s] of stops.entries()) await db.update(t.beatStops).set({ sequence: k + 1 }).where(eq(t.beatStops.id, s.id));
  revalidatePath(`/field/beats/${id}`);
}
export async function optimiseBeat(id: string) {
  const a = await actor(); await own(id, a.companyId);
  const stops = await db.query.beatStops.findMany({ where: eq(t.beatStops.beatId, id), with: { customer: true }, orderBy: [t.beatStops.sequence] });
  const { order } = optimiseRoute(stops.map((s) => ({ id: s.id, lat: s.customer.lat, lng: s.customer.lng })));
  for (const [k, s] of order.entries()) await db.update(t.beatStops).set({ sequence: k + 1 }).where(eq(t.beatStops.id, s.id));
  await audit(a.companyId, a.userId, "optimise", "beat", id);
  revalidatePath(`/field/beats/${id}`);
}
export async function deleteBeat(id: string) {
  const a = await actor(); await own(id, a.companyId);
  await db.delete(t.beats).where(eq(t.beats.id, id));
  redirect("/field/beats");
}
