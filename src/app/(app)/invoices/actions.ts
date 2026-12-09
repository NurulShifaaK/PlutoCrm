"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor, str, numf } from "@/lib/actor";
import { recordPayment } from "@/lib/sales";
import { sendWhatsApp } from "@/lib/messaging";
import { activity } from "@/lib/audit";

export async function addPayment(id: string, f: FormData) {
  const a = await actor();
  await recordPayment(a, id, numf(f, "amount"), str(f, "method") ?? "UPI", str(f, "reference"));
  revalidatePath(`/invoices/${id}`);
}

export async function sendReminder(id: string) {
  const a = await actor();
  const inv = await db.query.invoices.findFirst({ where: and(eq(t.invoices.id, id), eq(t.invoices.companyId, a.companyId)), with: { customer: true } });
  if (!inv?.customer.phone) throw new Error("No phone number");
  if (!inv.customer.whatsappOptIn) throw new Error("Customer has not agreed to WhatsApp messages");
  const bal = (inv.total - inv.paid).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  await sendWhatsApp({ companyId: a.companyId, to: inv.customer.phone, toName: inv.customer.name, customerId: inv.customerId,
    body: `Dear ${inv.customer.name}, a gentle reminder that ₹${bal} is pending on invoice ${inv.number} (due ${inv.dueDate.toLocaleDateString("en-IN")}). Thank you – ${a.company.name}` });
  await activity(a.companyId, "whatsapp", `Payment reminder sent for ${inv.number}`, { userId: a.userId, customerId: inv.customerId });
  revalidatePath(`/invoices/${id}`);
}
