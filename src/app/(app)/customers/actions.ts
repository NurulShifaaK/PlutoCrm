"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor, adminActor, str, numf } from "@/lib/actor";
import { activity, audit } from "@/lib/audit";
import { sendWhatsApp, placeAiCall } from "@/lib/messaging";
import { hasFeature, type PlanId } from "@/lib/plans";

function values(f: FormData) {
  const lat = str(f, "lat"), lng = str(f, "lng");
  return {
    name: str(f, "name")!, type: (str(f, "type") ?? "RETAILER") as "RETAILER", contactName: str(f, "contactName"), phone: str(f, "phone"),
    email: str(f, "email"), gstin: str(f, "gstin"), address: str(f, "address"), city: str(f, "city"),
    lat: lat ? Number(lat) : null, lng: lng ? Number(lng) : null, creditLimit: numf(f, "creditLimit"),
    whatsappOptIn: f.get("whatsappOptIn") === "on", ownerId: str(f, "ownerId"),
  };
}

export async function createCustomer(f: FormData) {
  const a = await actor();
  const [c] = await db.insert(t.customers).values({ companyId: a.companyId, ...values(f) }).returning();
  await audit(a.companyId, a.userId, "create", "customer", c.id);
  await activity(a.companyId, "customer", `Customer created`, { userId: a.userId, customerId: c.id });
  redirect(`/customers/${c.id}`);
}

export async function updateCustomer(id: string, f: FormData) {
  const a = await adminActor();
  await db.update(t.customers).set(values(f)).where(and(eq(t.customers.id, id), eq(t.customers.companyId, a.companyId)));
  await audit(a.companyId, a.userId, "update", "customer", id);
  redirect(`/customers/${id}`);
}

export async function messageCustomer(id: string, f: FormData) {
  const a = await actor();
  const c = await db.query.customers.findFirst({ where: and(eq(t.customers.id, id), eq(t.customers.companyId, a.companyId)) });
  if (!c?.phone) throw new Error("Customer has no phone number");
  const body = str(f, "body");
  const channel = str(f, "channel") ?? "WHATSAPP";
  if (!body) return;
  if (channel === "AI_CALL") {
    if (!hasFeature(a.company.plan as PlanId, "aiCalls")) throw new Error("AI calls need the Pro Max plan");
    await placeAiCall({ companyId: a.companyId, to: c.phone, toName: c.name, script: body, customerId: c.id });
    await activity(a.companyId, "call", `AI call placed: "${body.slice(0, 80)}"`, { userId: a.userId, customerId: id });
  } else {
    if (!c.whatsappOptIn) throw new Error("This customer has not agreed to WhatsApp messages");
    await sendWhatsApp({ companyId: a.companyId, to: c.phone, toName: c.name, body, customerId: c.id });
    await activity(a.companyId, "whatsapp", `WhatsApp sent: "${body.slice(0, 80)}"`, { userId: a.userId, customerId: id });
  }
  revalidatePath(`/customers/${id}`);
}

export async function addCustomerNote(id: string, f: FormData) {
  const a = await actor();
  const note = str(f, "note");
  if (note) await activity(a.companyId, "note", note, { userId: a.userId, customerId: id });
  revalidatePath(`/customers/${id}`);
}
