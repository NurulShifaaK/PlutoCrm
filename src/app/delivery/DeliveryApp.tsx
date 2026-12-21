"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, Navigation, Check, LogOut, Clock, Package } from "lucide-react";
import { Logo } from "@/components/Logo";

type O = { id: string; number: string; total: number; createdAt: string; mine: boolean; items: string[];
  customer: { name: string; phone: string | null; address: string | null; city: string | null; lat: number | null; lng: number | null } };
const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export function DeliveryApp({ me, company, pending, stats, incentive }: { me: { name: string }; company: string; pending: O[]; stats: { today: number; month: number; onTime: number }; incentive: number }) {
  const r = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  async function act(id: string, action: "deliver" | "take") {
    setBusy(id); setErr("");
    const res = await fetch("/api/delivery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) });
    setBusy(null);
    if (!res.ok) setErr((await res.json().catch(() => ({}))).error ?? "Failed – check internet");
    r.refresh();
  }
  return (
    <div className="min-h-screen bg-[#F1F2F4] pb-16 max-w-md mx-auto">
      <div className="bg-white rounded-b-[28px] px-5 pt-5 pb-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><Logo size={26} /><span className="font-semibold">Pluto Delivery</span></div>
          <form action="/api/auth/logout" method="post"><button className="icon-btn h-8 w-8"><LogOut size={14} /></button></form>
        </div>
        <div className="mt-4"><div className="text-[26px] font-semibold leading-tight">Hi, {me.name.split(" ")[0]}!</div><div className="text-xs text-ink-mute">{company}</div></div>
        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="rounded-2xl bg-ink text-white p-3"><div className="text-[10px] opacity-70">To deliver</div><div className="font-semibold">{pending.length}</div></div>
          <div className="rounded-2xl bg-brand text-white p-3"><div className="text-[10px] opacity-70">Today</div><div className="font-semibold">{stats.today}</div></div>
          <div className="rounded-2xl bg-[#F4F5F7] p-3"><div className="text-[10px] text-ink-soft">On time (month)</div><div className="font-semibold">{stats.onTime}/{stats.month}</div></div>
        </div>
        <div className="mt-3 rounded-2xl bg-brand-soft px-3 py-2 text-xs text-brand flex justify-between"><span>Incentive earned this month</span><b>{inr(incentive)}</b></div>
      </div>
      {err && <div className="mx-5 mt-3 rounded-2xl bg-[#FDE8E8] text-[#C42B2B] text-sm p-3">{err}</div>}
      <div className="px-5 mt-4 space-y-2.5">
        {!pending.length && <div className="card text-center text-sm text-ink-soft">No orders waiting for delivery 🎉</div>}
        {pending.map((o) => {
          const hrs = (Date.now() - new Date(o.createdAt).getTime()) / 3600000;
          return (
            <div key={o.id} className="rounded-[20px] bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div><div className="font-medium">{o.customer.name}</div><div className="text-[11px] text-ink-mute">{o.number} · {o.customer.address ?? o.customer.city ?? ""}</div></div>
                <span className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${hrs > 48 ? "bg-[#FDE8E8] text-[#C42B2B]" : hrs > 36 ? "bg-[#FFF3DC] text-[#A86A00]" : "bg-[#E4F7EC] text-[#178A4C]"}`}><Clock size={11} />{Math.floor(hrs)}h</span>
              </div>
              <div className="text-xs text-ink-soft mt-2 flex gap-1.5"><Package size={13} className="mt-0.5 shrink-0" />{o.items.join(", ")}</div>
              <div className="flex items-center gap-2 mt-3">
                <span className="font-semibold mr-auto">{inr(o.total)}</span>
                {o.customer.phone && <a href={`tel:${o.customer.phone}`} className="icon-btn h-9 w-9"><Phone size={14} /></a>}
                {o.customer.lat != null && <a target="_blank" href={`https://www.google.com/maps/dir/?api=1&destination=${o.customer.lat},${o.customer.lng}`} className="icon-btn h-9 w-9"><Navigation size={14} /></a>}
                {!o.mine && <button disabled={busy === o.id} onClick={() => act(o.id, "take")} className="pill-ghost h-9 text-xs">Take</button>}
                <button disabled={busy === o.id} onClick={() => act(o.id, "deliver")} className="pill-primary h-9 text-xs"><Check size={14} /> Delivered</button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-ink-mute text-center mt-6 px-8">Deliver within 48 hours of the order to earn the on-time delivery incentive.</p>
    </div>
  );
}
