"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor } from "@/lib/actor";
import { audit } from "@/lib/audit";
import { runJobs } from "@/lib/jobs";
import { hasFeature, type PlanId } from "@/lib/plans";
import type { WfAction, WfCondition } from "@/db/schema";
import { TRIGGERS } from "@/lib/workflows";

type Payload = { name: string; trigger: string; conditions: WfCondition[]; actions: WfAction[]; active: boolean };

export async function saveWorkflow(id: string | null, p: Payload) {
  const a = await actor();
  if (!hasFeature(a.company.plan as PlanId, "workflowBuilder")) return { ok: false as const, error: "Custom workflows need the Pro plan. Basic includes the ready-made templates." };
  if (!p.name || !TRIGGERS[p.trigger]) return { ok: false as const, error: "Give the workflow a name and a trigger" };
  if (!p.actions.length) return { ok: false as const, error: "Add at least one action" };
  if (id) {
    await db.update(t.workflows).set(p).where(and(eq(t.workflows.id, id), eq(t.workflows.companyId, a.companyId)));
  } else {
    const [w] = await db.insert(t.workflows).values({ companyId: a.companyId, ...p }).returning();
    id = w.id;
  }
  await audit(a.companyId, a.userId, "save", "workflow", id);
  revalidatePath("/automation");
  return { ok: true as const, id };
}

export async function toggleWorkflow(id: string, active: boolean) {
  const a = await actor();
  await db.update(t.workflows).set({ active }).where(and(eq(t.workflows.id, id), eq(t.workflows.companyId, a.companyId)));
  revalidatePath("/automation");
}

export async function deleteWorkflow(id: string) {
  const a = await actor();
  await db.delete(t.workflows).where(and(eq(t.workflows.id, id), eq(t.workflows.companyId, a.companyId)));
  redirect("/automation");
}

export async function runChecksNow() {
  await actor();
  await runJobs();
  revalidatePath("/automation");
}
