"use client";
import { useState } from "react";

export function LoginForm({ demo }: { demo: boolean }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setErr("");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: f.get("email"), password: f.get("password") }) });
    const j = await res.json();
    setBusy(false);
    if (!res.ok) return setErr(j.error ?? "Login failed");
    window.location.href = j.role === "REP" ? "/rep" : "/";
  }
  return (
    <form onSubmit={submit} className="space-y-4 max-w-sm">
      <label className="block"><span className="label">Email</span><input name="email" type="email" required defaultValue={demo ? "admin@pluto.app" : ""} className="input" /></label>
      <label className="block"><span className="label">Password</span><input name="password" type="password" required defaultValue={demo ? "pluto123" : ""} className="input" /></label>
      {err && <div className="text-sm text-[#C42B2B]">{err}</div>}
      <button disabled={busy} className="pill-primary w-full justify-center h-11">{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
