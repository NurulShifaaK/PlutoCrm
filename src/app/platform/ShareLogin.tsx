"use client";
import { useEffect, useState } from "react";
import { Copy, Check, MessageCircle, Mail } from "lucide-react";

/** Shows the login details for a business admin with Copy / WhatsApp / Email buttons. */
export function ShareLogin({ businessName, adminName, email, password, phone }: { businessName: string; adminName: string; email: string; password?: string; phone?: string | null }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/login`;
  const msg = [
    `Hi ${adminName},`,
    `Your Pluto CRM for ${businessName} is ready.`,
    ``,
    `Login: ${url}`,
    `Email: ${email}`,
    password ? `Password: ${password}` : `Password: (shared separately)`,
    ``,
    `Please change your password after the first login (Settings → Users).`,
  ].join("\n");
  const digits = (phone || "").replace(/\D/g, "");
  const wa = `https://wa.me/${digits ? (digits.length === 10 ? "91" + digits : digits) : ""}?text=${encodeURIComponent(msg)}`;
  async function copy() {
    try { await navigator.clipboard.writeText(msg); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  }
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-[#F4F5F7] p-4 text-sm space-y-1.5">
        <div className="flex justify-between gap-3"><span className="text-ink-soft">Login link</span><b className="text-right break-all">{url}</b></div>
        <div className="flex justify-between gap-3"><span className="text-ink-soft">Email</span><b className="break-all">{email}</b></div>
        <div className="flex justify-between gap-3"><span className="text-ink-soft">Password</span><b>{password || "Hidden – reset below to send a new one"}</b></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className="pill-dark">{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy message"}</button>
        <a href={wa} target="_blank" rel="noreferrer" className="pill-primary"><MessageCircle size={15} /> Send on WhatsApp</a>
        <a href={`mailto:${email}?subject=${encodeURIComponent("Your Pluto CRM login")}&body=${encodeURIComponent(msg)}`} className="pill-ghost"><Mail size={15} /> Email</a>
      </div>
      {password && <p className="text-[11px] text-ink-mute">The password is shown only now – Pluto stores it encrypted and can’t show it again. If it’s lost, reset it from the business page.</p>}
    </div>
  );
}
