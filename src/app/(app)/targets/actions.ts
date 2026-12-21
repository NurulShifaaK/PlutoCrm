"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor, adminActor, numf, str } from "@/lib/actor";
import { audit } from "@/lib/audit";
import { sampleIncentiveRules } from "@/lib/business";

export async function saveTarget(f: FormData) {
  const a = await adminActor();
  const userId = str(f, "userId")!, month = str(f, "month")!;
  const v = { salesAmount: numf(f, "salesAmount"), visitTarget: Math.round(numf(f, "visitTarget")), incentivePct: 0 };
  await db.insert(t.targets).values({ companyId: a.companyId, userId, month, ...v }).onConflictDoUpdate({ target: [t.targets.userId, t.targets.month], set: v });
  revalidatePath("/targets");
}

const n = (f: FormData, k: string) => { const v = str(f, k); return v == null ? null : Number(v); };

export async function saveRule(id: string | null, f: FormData) {
  const a = await adminActor();
  const v = {
    name: str(f, "name") ?? "Incentive", type: str(f, "type") ?? "PRODUCT_PCT", appliesTo: str(f, "appliesTo") ?? "SALES",
    scopeType: str(f, "scopeType") ?? "ALL", scopeValue: str(f, "scopeValue"), pct: n(f, "pct"), amount: n(f, "amount"),
    threshold: n(f, "threshold"), partialAmount: n(f, "partialAmount"), windowDays: n(f, "windowDays"), split: str(f, "split"),
  };
  if (id) await db.update(t.incentiveRules).set(v).where(and(eq(t.incentiveRules.id, id), eq(t.incentiveRules.companyId, a.companyId)));
  else await db.insert(t.incentiveRules).values({ companyId: a.companyId, sortOrder: Date.now() % 100000, ...v });
  await audit(a.companyId, a.userId, id ? "update" : "create", "incentive_rule", id ?? undefined, v);
  revalidatePath("/targets");
}

export async function toggleRule(id: string, active: boolean) {
  const a = await adminActor();
  await db.update(t.incentiveRules).set({ active }).where(and(eq(t.incentiveRules.id, id), eq(t.incentiveRules.companyId, a.companyId)));
  revalidatePath("/targets");
}

export async function deleteRule(id: string) {
  const a = await adminActor();
  await db.delete(t.incentiveRules).where(and(eq(t.incentiveRules.id, id), eq(t.incentiveRules.companyId, a.companyId)));
  await audit(a.companyId, a.userId, "delete", "incentive_rule", id);
  revalidatePath("/targets");
}

export async function loadSamplePolicy() {
  const a = await adminActor();
  await db.insert(t.incentiveRules).values(sampleIncentiveRules(a.companyId));
  revalidatePath("/targets");
}

export async function setAward(ruleId: string, userId: string, month: string, approved: boolean) {
  const a = await adminActor();
  const rule = await db.query.incentiveRules.findFirst({ where: and(eq(t.incentiveRules.id, ruleId), eq(t.incentiveRules.companyId, a.companyId)) });
  if (!rule) throw new Error("Rule not found");
  await db.insert(t.incentiveAwards).values({ ruleId, userId, month, approved }).onConflictDoUpdate({ target: [t.incentiveAwards.ruleId, t.incentiveAwards.userId, t.incentiveAwards.month], set: { approved } });
  await audit(a.companyId, a.userId, approved ? "approve" : "unapprove", "incentive", ruleId, { userId, month });
  revalidatePath("/targets");
}

export async function noop() { await actor(); }
