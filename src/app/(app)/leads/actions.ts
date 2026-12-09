"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor, str, numf } from "@/lib/actor";
import { activity, audit } from "@/lib/audit";
import { runTrigger } from "@/lib/workflows";

export async function createLead(f: FormData) {
  const a = await actor();
  const [lead] = await db.insert(t.leads).values({
    companyId: a.companyId, name: str(f, "name")!, businessName: str(f, "businessName"), phone: str(f, "phone"), email: str(f, "email"),
    city: str(f, "city"), source: str(f, "source") ?? "Walk-in", value: numf(f, "value"), notes: str(f, "notes"),
    nextFollowUp: str(f, "nextFollowUp") ? new Date(str(f, "nextFollowUp")!) : null, ownerId: str(f, "ownerId") ?? a.userId,
  }).returning();
  await activity(a.companyId, "lead", `New lead ${lead.businessName ?? lead.name} from ${lead.source}`, { userId: a.userId, leadId: lead.id });
  await audit(a.companyId, a.userId, "create", "lead", lead.id);
  await runTrigger(a.companyId, "LEAD_CREATED", { type: "lead", id: lead.id }, {
    data: { "lead.name": lead.businessName ?? lead.name, "lead.phone": lead.phone, "lead.source": lead.source, "lead.city": lead.city, "lead.value": lead.value },
    ownerId: lead.ownerId, leadId: lead.id,
  });
  redirect(`/leads/${lead.id}`);
}

export async function updateLead(id: string, f: FormData) {
  const a = await actor();
  await db.update(t.leads).set({
    name: str(f, "name")!, businessName: str(f, "businessName"), phone: str(f, "phone"), email: str(f, "email"), city: str(f, "city"),
    source: str(f, "source") ?? "Walk-in", value: numf(f, "value"), notes: str(f, "notes"), ownerId: str(f, "ownerId"),
    nextFollowUp: str(f, "nextFollowUp") ? new Date(str(f, "nextFollowUp")!) : null, updatedAt: new Date(),
  }).where(and(eq(t.leads.id, id), eq(t.leads.companyId, a.companyId)));
  await audit(a.companyId, a.userId, "update", "lead", id);
  revalidatePath(`/leads/${id}`);
}

export async function setLeadStatus(id: string, status: string) {
  const a = await actor();
  await db.update(t.leads).set({ status: status as never, updatedAt: new Date() }).where(and(eq(t.leads.id, id), eq(t.leads.companyId, a.companyId)));
  await activity(a.companyId, "lead", `Lead moved to ${status.toLowerCase()}`, { userId: a.userId, leadId: id });
  revalidatePath("/leads"); revalidatePath(`/leads/${id}`);
}

export async function addLeadNote(id: string, f: FormData) {
  const a = await actor();
  const note = str(f, "note");
  if (note) await activity(a.companyId, "note", note, { userId: a.userId, leadId: id });
  revalidatePath(`/leads/${id}`);
}

export async function convertLead(id: string) {
  const a = await actor();
  const lead = await db.query.leads.findFirst({ where: and(eq(t.leads.id, id), eq(t.leads.companyId, a.companyId)) });
  if (!lead) throw new Error("Lead not found");
  if (lead.customerId) redirect(`/customers/${lead.customerId}`);
  const [c] = await db.insert(t.customers).values({
    companyId: a.companyId, name: lead.businessName ?? lead.name, contactName: lead.name, phone: lead.phone, email: lead.email, city: lead.city, ownerId: lead.ownerId,
  }).returning();
  await db.update(t.leads).set({ status: "WON", customerId: c.id, updatedAt: new Date() }).where(eq(t.leads.id, id));
  await activity(a.companyId, "lead", `Lead converted to customer`, { userId: a.userId, leadId: id, customerId: c.id });
  redirect(`/customers/${c.id}`);
}

export async function deleteLead(id: string) {
  const a = await actor();
  await db.delete(t.leads).where(and(eq(t.leads.id, id), eq(t.leads.companyId, a.companyId)));
  await audit(a.companyId, a.userId, "delete", "lead", id);
  redirect("/leads");
}
