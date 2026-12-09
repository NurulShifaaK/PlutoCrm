"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor, str } from "@/lib/actor";
import { sendWhatsApp, placeAiCall } from "@/lib/messaging";
import { hasFeature, type PlanId } from "@/lib/plans";

export async function broadcast(f: FormData) {
  const a = await actor();
  const body = str(f, "body"); const city = str(f, "city"); const channel = str(f, "channel") ?? "WHATSAPP";
  if (!body) return;
  if (channel === "AI_CALL" && !hasFeature(a.company.plan as PlanId, "aiCalls")) throw new Error("AI calls need Pro Max");
  const list = await db.query.customers.findMany({ where: and(eq(t.customers.companyId, a.companyId), eq(t.customers.whatsappOptIn, true), city ? eq(t.customers.city, city) : undefined) });
  for (const c of list) {
    if (!c.phone) continue;
    const text = body.replace(/\{\{\s*customer\.name\s*\}\}/g, c.name);
    if (channel === "AI_CALL") await placeAiCall({ companyId: a.companyId, to: c.phone, toName: c.name, script: text, customerId: c.id });
    else await sendWhatsApp({ companyId: a.companyId, to: c.phone, toName: c.name, body: text, category: (str(f, "category") as "MARKETING") ?? "MARKETING", customerId: c.id });
  }
  revalidatePath("/messages");
}
