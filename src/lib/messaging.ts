// WhatsApp + AI voice call senders. If provider keys are not set, messages are stored as LOGGED
// in the outbox so the whole flow can be tested without spending money.
import { db, t } from "@/db";

type Common = { companyId: string; to: string; toName?: string | null; customerId?: string | null };

function normalisePhone(p: string) {
  const d = p.replace(/\D/g, "");
  if (d.length === 10) return "91" + d;
  return d;
}

export async function sendWhatsApp(m: Common & { body: string; category?: "UTILITY" | "MARKETING" }) {
  const to = normalisePhone(m.to);
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  let status: "SENT" | "FAILED" | "LOGGED" = "LOGGED";
  let providerId: string | undefined;
  let error: string | undefined;
  if (token && phoneId) {
    try {
      // NOTE: business-initiated messages outside the 24h window must use an approved template.
      // Map your approved template names here when going live.
      const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: m.body } }),
      });
      const j = await res.json();
      if (res.ok) { status = "SENT"; providerId = j.messages?.[0]?.id; } else { status = "FAILED"; error = JSON.stringify(j.error ?? j).slice(0, 500); }
    } catch (e) { status = "FAILED"; error = String(e).slice(0, 500); }
  }
  const [row] = await db.insert(t.messages).values({
    companyId: m.companyId, channel: "WHATSAPP", category: m.category ?? "UTILITY", to, toName: m.toName,
    body: m.body, status, providerId, error, customerId: m.customerId ?? null,
  }).returning();
  return row;
}

export async function placeAiCall(m: Common & { script: string; language?: string }) {
  const to = normalisePhone(m.to);
  const url = process.env.VOICE_AI_WEBHOOK_URL;
  let status: "SENT" | "FAILED" | "LOGGED" = "LOGGED";
  let error: string | undefined;
  let providerId: string | undefined;
  if (url) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.VOICE_AI_API_KEY ?? ""}` },
        body: JSON.stringify({ to, name: m.toName, script: m.script, language: m.language ?? "auto" }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { status = "SENT"; providerId = j.id ?? j.call_id; } else { status = "FAILED"; error = JSON.stringify(j).slice(0, 500); }
    } catch (e) { status = "FAILED"; error = String(e).slice(0, 500); }
  }
  const [row] = await db.insert(t.messages).values({
    companyId: m.companyId, channel: "AI_CALL", category: "CALL", to, toName: m.toName, body: m.script,
    status, providerId, error, customerId: m.customerId ?? null,
  }).returning();
  return row;
}
