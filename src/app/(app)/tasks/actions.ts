"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor, str } from "@/lib/actor";
export async function createTask(f: FormData) {
  const a = await actor();
  await db.insert(t.tasks).values({ companyId: a.companyId, title: str(f, "title")!, assigneeId: str(f, "assigneeId") ?? a.userId, customerId: str(f, "customerId"), leadId: str(f, "leadId"),
    dueAt: str(f, "dueAt") ? new Date(`${str(f, "dueAt")}T18:00:00+05:30`) : null, priority: str(f, "priority") ?? "NORMAL" });
  revalidatePath("/tasks");
}
export async function toggleTask(id: string, done: boolean) {
  const a = await actor();
  await db.update(t.tasks).set({ status: done ? "DONE" : "OPEN" }).where(and(eq(t.tasks.id, id), eq(t.tasks.companyId, a.companyId)));
  revalidatePath("/tasks");
}
