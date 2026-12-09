"use server";
import { revalidatePath } from "next/cache";
import { db, t } from "@/db";
import { actor, numf, str } from "@/lib/actor";
export async function saveTarget(f: FormData) {
  const a = await actor();
  const userId = str(f, "userId")!, month = str(f, "month")!;
  const v = { salesAmount: numf(f, "salesAmount"), visitTarget: Math.round(numf(f, "visitTarget")), incentivePct: numf(f, "incentivePct", 2) };
  await db.insert(t.targets).values({ companyId: a.companyId, userId, month, ...v }).onConflictDoUpdate({ target: [t.targets.userId, t.targets.month], set: v });
  revalidatePath("/targets");
}
