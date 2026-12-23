"use client";
import { useActionState, useState } from "react";
import { RefreshCw, KeyRound } from "lucide-react";
import { resetPasswordShare } from "./actions";
import { ShareLogin } from "./ShareLogin";

export function ResetLogin({ userId, businessName, adminName, email, phone }: { userId: string; businessName: string; adminName: string; email: string; phone?: string | null }) {
  const [state, action, pending] = useActionState(resetPasswordShare.bind(null, userId), null);
  const [pw, setPw] = useState("");
  const gen = () => { const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; const r = new Uint32Array(10); crypto.getRandomValues(r); setPw(Array.from(r, (n) => a[n % a.length]).join("")); };
  return (
    <div className="space-y-3">
      <ShareLogin businessName={businessName} adminName={adminName} email={email} password={state?.ok ? state.password : undefined} phone={phone} />
      <form action={action} className="flex flex-wrap gap-2 pt-2 border-t border-line">
        <input name="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" minLength={6} required className="input h-10 flex-1 min-w-[140px]" />
        <button type="button" onClick={gen} className="pill-ghost h-10"><RefreshCw size={14} /></button>
        <button disabled={pending} className="pill-dark h-10"><KeyRound size={14} /> {pending ? "Saving…" : "Reset password"}</button>
      </form>
      {state?.error && <div className="text-sm text-[#C42B2B]">{state.error}</div>}
      {state?.ok && <div className="text-sm text-[#178A4C]">Password changed. Send the new details above.</div>}
    </div>
  );
}
