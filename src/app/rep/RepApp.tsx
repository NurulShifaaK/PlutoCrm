"use client";
// Salesman app: works offline. Every action is queued in localStorage and synced to /api/rep/sync.
import { useCallback, useEffect, useMemo, useState } from "react";
import { MapPin, Camera, Check, X, Plus, Minus, Wifi, WifiOff, RefreshCw, LogOut, Sparkles, Store, Navigation, Phone, Search, Play } from "lucide-react";
import { Logo } from "@/components/Logo";

type Shop = { id: string; name: string; city: string | null; phone: string | null; lat: number | null; lng: number | null; beat?: string };
type Product = { id: string; name: string; price: number; gstRate: number; category: string | null; mustSell: boolean };
type Op = { opId: string; type: string; [k: string]: unknown };
type Props = {
  me: { name: string; role: string }; company: { name: string; ai: boolean }; date: string; started: boolean;
  stops: Shop[]; shops: Shop[]; products: Product[]; serverVisits: { customerId: string; outcome: string | null }[];
  stats: { today: number; month: number; target: number; incentive: number };
};

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now());
const QKEY = "pluto_queue";
const loadQ = (): Op[] => { try { return JSON.parse(localStorage.getItem(QKEY) ?? "[]"); } catch { return []; } };
const saveQ = (q: Op[]) => localStorage.setItem(QKEY, JSON.stringify(q));

function getPosition(): Promise<{ lat: number; lng: number; accuracy: number } | null> {
  return new Promise((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }), () => res(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  });
}

async function compressPhoto(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 480 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * scale; c.height = img.height * scale;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.6);
}

export function RepApp(p: Props) {
  const [online, setOnline] = useState(true);
  const [queue, setQueue] = useState<Op[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [expired, setExpired] = useState(false);
  const [started, setStarted] = useState(p.started);
  const [tab, setTab] = useState<"beat" | "shops" | "add">("beat");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Shop | null>(null);
  const [extraShops, setExtraShops] = useState<Shop[]>([]);
  const dayKey = `pluto_day_${p.date}`;
  const [done, setDone] = useState<Record<string, { outcome: string; total: number }>>({});
  const [todayLocal, setTodayLocal] = useState(0);

  useEffect(() => {
    setQueue(loadQ());
    try { const d = JSON.parse(localStorage.getItem(dayKey) ?? "{}"); setDone(d.done ?? {}); setTodayLocal(d.total ?? 0); setExtraShops(d.extra ?? []); } catch {}
    setOnline(navigator.onLine);
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, [dayKey]);

  const persistDay = (d: typeof done, total: number, extra = extraShops) => localStorage.setItem(dayKey, JSON.stringify({ done: d, total, extra }));

  const enqueue = useCallback((op: Omit<Op, "opId">) => {
    const q2 = [...loadQ(), { ...op, opId: uid() } as Op];
    saveQ(q2); setQueue(q2);
  }, []);

  const flush = useCallback(async () => {
    const q0 = loadQ();
    if (!q0.length || !navigator.onLine) return;
    setSyncing(true);
    try {
      const res = await fetch("/api/rep/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: q0 }) });
      if (res.status === 401) { window.location.href = "/login"; return; }
      if (res.status === 402) { setExpired(true); return; } // plan expired: keep orders on the phone until renewed
      const { results } = await res.json();
      const okIds = new Set(results.filter((r: { ok: boolean; error?: string }) => r.ok || /not found/i.test(r.error ?? "")).map((r: { opId: string }) => r.opId));
      const rest = loadQ().filter((o) => !okIds.has(o.opId));
      saveQ(rest); setQueue(rest);
    } catch { /* still offline */ } finally { setSyncing(false); }
  }, []);

  useEffect(() => { const i = setInterval(flush, 15000); flush(); return () => clearInterval(i); }, [flush]);
  useEffect(() => { if (online) flush(); }, [online, flush]);
  // location ping every 5 minutes while working
  useEffect(() => {
    if (!started) return;
    const i = setInterval(async () => { const pos = await getPosition(); if (pos) enqueue({ type: "ping", lat: pos.lat, lng: pos.lng }); }, 5 * 60000);
    return () => clearInterval(i);
  }, [started, enqueue]);

  const serverDone = useMemo(() => Object.fromEntries(p.serverVisits.map((v) => [v.customerId, v.outcome ?? "VISITED"])), [p.serverVisits]);
  const status = (id: string) => done[id]?.outcome ?? serverDone[id];
  const stops = p.stops;
  const visited = stops.filter((s) => status(s.id)).length;
  const today = Math.max(p.stats.today, todayLocal);
  const month = p.stats.month + Math.max(0, todayLocal - p.stats.today);
  const pct = p.stats.target ? (month / p.stats.target) * 100 : 0;
  const incentive = p.stats.incentive; // calculated by the incentive rules on the server

  async function startDay() {
    const pos = await getPosition();
    enqueue({ type: "startDay", lat: pos?.lat, lng: pos?.lng });
    setStarted(true); flush();
  }

  function finishVisit(shop: Shop, outcome: string, total: number) {
    const d = { ...done, [shop.id]: { outcome, total } };
    const nt = todayLocal + total;
    setDone(d); setTodayLocal(nt); persistDay(d, nt); setOpen(null); flush();
  }

  const allShops = [...extraShops, ...p.shops];
  const list = tab === "beat" ? stops : allShops.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()) || (s.city ?? "").toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="min-h-screen bg-[#F1F2F4] pb-24 max-w-md mx-auto">
      {expired && <div className="mx-4 mt-3 rounded-2xl bg-[#FDE8E8] text-[#A11D1D] px-4 py-2.5 text-sm">Plan expired – your orders are saved on this phone and will sync after your company renews Pluto.</div>}
      {/* Header */}
      <div className="bg-white rounded-b-[28px] px-5 pt-5 pb-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><Logo size={26} /><span className="font-semibold">Pluto</span></div>
          <div className="flex items-center gap-2">
            <button onClick={flush} className={`flex items-center gap-1.5 rounded-full px-3 h-8 text-xs font-medium ${online ? "bg-[#E4F7EC] text-[#178A4C]" : "bg-[#FDE8E8] text-[#C42B2B]"}`}>
              {online ? <Wifi size={13} /> : <WifiOff size={13} />}{online ? "Online" : "Offline"}{queue.length > 0 && ` · ${queue.length} to sync`}{syncing && <RefreshCw size={12} className="animate-spin" />}
            </button>
            <form action="/api/auth/logout" method="post"><button className="icon-btn h-8 w-8"><LogOut size={14} /></button></form>
          </div>
        </div>
        <div className="mt-4"><div className="text-[26px] font-semibold leading-tight">Hi, {p.me.name.split(" ")[0]}!</div><div className="text-xs text-ink-mute">{new Date(p.date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · {p.company.name}</div></div>
        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="rounded-2xl bg-ink text-white p-3"><div className="text-[10px] opacity-70">Today</div><div className="font-semibold">{inr(today)}</div></div>
          <div className="rounded-2xl bg-brand text-white p-3"><div className="text-[10px] opacity-70">Visits</div><div className="font-semibold">{visited}/{stops.length}</div></div>
          <div className="rounded-2xl bg-[#F4F5F7] p-3"><div className="text-[10px] text-ink-soft">Target</div><div className="font-semibold">{pct.toFixed(0)}%</div></div>
        </div>
        <div className="mt-3 rounded-2xl bg-brand-soft px-3 py-2 text-xs text-brand flex justify-between"><span>Incentive earned this month</span><b>{inr(incentive)}</b></div>
      </div>

      {!started ? (
        <div className="px-5 mt-6">
          <button onClick={startDay} className="w-full rounded-[22px] bg-brand text-white py-6 flex flex-col items-center gap-2 shadow-lg shadow-brand/30">
            <Play size={28} /><span className="text-lg font-semibold">Start my day</span><span className="text-xs opacity-80">Marks attendance with your location</span>
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2 px-5 mt-4">
            {([["beat", `Today's beat (${stops.length})`], ["shops", "All shops"], ["add", "Add shop"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`flex-1 h-10 rounded-full text-xs font-medium ${tab === k ? "bg-ink text-white" : "bg-white"}`}>{l}</button>
            ))}
          </div>
          {tab === "add" ? <AddShop onAdd={(s) => { enqueue({ type: "newShop", clientId: s.id, name: s.name, phone: s.phone, city: s.city, lat: s.lat, lng: s.lng }); const ex = [s, ...extraShops]; setExtraShops(ex); persistDay(done, todayLocal, ex); setTab("shops"); flush(); }} /> : (
            <div className="px-5 mt-3 space-y-2">
              {tab === "shops" && <div className="relative"><Search size={15} className="absolute left-4 top-3.5 text-ink-mute" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search shop or area" className="input pl-10 rounded-full" /></div>}
              {tab === "beat" && !stops.length && <div className="card text-sm text-ink-soft text-center">No beat planned for today. Use “All shops”.</div>}
              {list.map((s, i) => {
                const st = status(s.id);
                return (
                  <button key={s.id} onClick={() => !st && setOpen(s)} className={`w-full text-left rounded-[20px] p-3.5 flex items-center gap-3 ${st ? "bg-white/60" : "bg-white active:scale-[.99]"}`}>
                    <span className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-sm font-semibold ${st === "ORDER" ? "bg-[#22A35A] text-white" : st ? "bg-[#C9CDD3] text-white" : "bg-ink text-white"}`}>{st ? <Check size={16} /> : tab === "beat" ? i + 1 : <Store size={15} />}</span>
                    <div className="flex-1 min-w-0"><div className="font-medium text-sm truncate">{s.name}</div><div className="text-[11px] text-ink-mute">{s.city ?? ""}{st && ` · ${st.replace("_", " ").toLowerCase()}`}{done[s.id]?.total ? ` · ${inr(done[s.id].total)}` : ""}</div></div>
                    {s.lat != null && !st && <a onClick={(e) => e.stopPropagation()} href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" className="icon-btn h-9 w-9"><Navigation size={14} /></a>}
                  </button>
                );
              })}
            </div>
          )}
          <div className="px-5 mt-6"><button onClick={() => { enqueue({ type: "endDay" }); flush(); alert("Day ended. Great work!"); }} className="w-full pill-ghost justify-center">End my day</button></div>
        </>
      )}
      {open && <VisitSheet shop={open} products={p.products} ai={p.company.ai && online} onClose={() => setOpen(null)} enqueue={enqueue} onDone={(o, total) => finishVisit(open, o, total)} />}
    </div>
  );
}

function VisitSheet({ shop, products, ai, onClose, enqueue, onDone }: { shop: Shop; products: Product[]; ai: boolean; onClose: () => void; enqueue: (op: Omit<Op, "opId">) => void; onDone: (outcome: string, total: number) => void }) {
  const [step, setStep] = useState<"checkin" | "order">("checkin");
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [gps, setGps] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [visitId] = useState(uid);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [sugg, setSugg] = useState<{ productId: string; reason: string; qty: number }[]>([]);
  const [noOrder, setNoOrder] = useState(false);
  const [cat, setCat] = useState("All");

  useEffect(() => { if (step === "order" && ai) fetch(`/api/rep/suggestions?customerId=${shop.id}`).then((r) => r.json()).then((j) => setSugg(j.suggestions ?? [])).catch(() => {}); }, [step, ai, shop.id]);

  async function doCheckIn() {
    setBusy(true);
    const pos = await getPosition();
    setGps(pos);
    enqueue({ type: "checkIn", clientId: visitId, customerId: shop.id, lat: pos?.lat, lng: pos?.lng, accuracy: pos?.accuracy, mock: false, photo, at: new Date().toISOString() });
    setBusy(false); setStep("order");
  }
  const total = products.reduce((s, p) => s + (qty[p.id] ?? 0) * p.price * (1 + p.gstRate / 100), 0);
  const items = Object.entries(qty).filter(([, q]) => q > 0).map(([productId, q]) => ({ productId, qty: q }));
  const cats = ["All", ...Array.from(new Set(products.map((p) => p.category ?? "Other")))];

  function placeOrder() {
    enqueue({ type: "order", clientId: uid(), visitClientId: visitId, customerId: shop.id, items });
    enqueue({ type: "checkOut", visitClientId: visitId, outcome: "ORDER" });
    onDone("ORDER", total);
  }
  function close(outcome: string, reason?: string) {
    enqueue({ type: "checkOut", visitClientId: visitId, outcome, reason });
    onDone(outcome, 0);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end" onClick={onClose}>
      <div className="w-full max-w-md mx-auto bg-[#F1F2F4] rounded-t-[28px] max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="bg-white rounded-t-[28px] px-5 pt-4 pb-4 sticky top-0 z-10">
          <div className="mx-auto h-1 w-10 rounded-full bg-[#D5D8DD] mb-3" />
          <div className="flex items-center justify-between"><div><div className="font-semibold">{shop.name}</div><div className="text-[11px] text-ink-mute">{shop.city}</div></div>
            <div className="flex gap-2">{shop.phone && <a href={`tel:${shop.phone}`} className="icon-btn h-9 w-9"><Phone size={14} /></a>}<button onClick={onClose} className="icon-btn h-9 w-9"><X size={15} /></button></div></div>
        </div>
        {step === "checkin" ? (
          <div className="p-5 space-y-3">
            <label className="block rounded-[20px] bg-white p-4 text-center cursor-pointer">
              {photo ? <img src={photo} alt="" className="mx-auto h-40 rounded-2xl object-cover" /> : <><Camera className="mx-auto text-ink-soft" /><div className="text-sm mt-2">Take shop photo (optional)</div></>}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await compressPhoto(f)); }} />
            </label>
            <button disabled={busy} onClick={doCheckIn} className="w-full rounded-[20px] bg-brand text-white h-14 font-semibold flex items-center justify-center gap-2"><MapPin size={18} />{busy ? "Getting location…" : "Check in here"}</button>
            <p className="text-[11px] text-ink-mute text-center">Your GPS location is saved with this visit.</p>
          </div>
        ) : noOrder ? (
          <div className="p-5 space-y-2">
            <div className="text-sm font-medium mb-1">Why no order?</div>
            {["Enough stock", "Owner not available", "Price issue", "Will order next visit", "Competitor offer"].map((r) => <button key={r} onClick={() => close("NO_ORDER", r)} className="w-full rounded-2xl bg-white h-12 text-sm text-left px-4">{r}</button>)}
            <button onClick={() => close("SHOP_CLOSED")} className="w-full rounded-2xl bg-white h-12 text-sm text-left px-4">Shop was closed</button>
            <button onClick={() => close("COLLECTION")} className="w-full rounded-2xl bg-white h-12 text-sm text-left px-4">Only collected payment</button>
            <button onClick={() => setNoOrder(false)} className="w-full pill-ghost justify-center mt-2">Back to order</button>
          </div>
        ) : (
          <div className="p-4 pb-28">
            {gps === null && <div className="rounded-2xl bg-[#FFF3DC] text-[#A86A00] text-xs p-3 mb-3">No GPS – the visit will be flagged for your manager.</div>}
            {sugg.length > 0 && (
              <div className="rounded-[20px] bg-ink text-white p-3.5 mb-3">
                <div className="flex items-center gap-2 text-sm font-medium mb-2"><Sparkles size={15} /> Suggested for this shop</div>
                {sugg.map((s) => { const pr = products.find((x) => x.id === s.productId); if (!pr) return null; return (
                  <button key={s.productId} onClick={() => setQty({ ...qty, [s.productId]: (qty[s.productId] ?? 0) + s.qty })} className="w-full flex items-center justify-between text-left rounded-2xl bg-white/10 px-3 py-2 mb-1.5">
                    <span><span className="text-sm">{pr.name}</span><span className="block text-[10px] text-white/60">{s.reason}</span></span><Plus size={16} />
                  </button>); })}
              </div>
            )}
            <div className="flex gap-1.5 overflow-x-auto pb-2 mb-1">{cats.map((c) => <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3 h-8 text-xs ${cat === c ? "bg-ink text-white" : "bg-white"}`}>{c}</button>)}</div>
            <div className="space-y-1.5">
              {products.filter((pr) => cat === "All" || (pr.category ?? "Other") === cat).map((pr) => (
                <div key={pr.id} className="rounded-2xl bg-white px-3.5 py-2.5 flex items-center gap-3">
                  <div className="flex-1 min-w-0"><div className="text-sm truncate">{pr.name}{pr.mustSell && <span className="ml-1.5 text-[9px] rounded-full bg-brand-soft text-brand px-1.5 py-0.5 align-middle">MUST SELL</span>}</div><div className="text-[11px] text-ink-mute">{inr(pr.price)} + {pr.gstRate}% GST</div></div>
                  <button onClick={() => setQty({ ...qty, [pr.id]: Math.max(0, (qty[pr.id] ?? 0) - 1) })} className="h-8 w-8 rounded-full bg-[#F1F2F4] flex items-center justify-center"><Minus size={14} /></button>
                  <input inputMode="numeric" value={qty[pr.id] ?? 0} onChange={(e) => setQty({ ...qty, [pr.id]: Math.max(0, Number(e.target.value) || 0) })} className="w-10 text-center text-sm font-semibold bg-transparent" />
                  <button onClick={() => setQty({ ...qty, [pr.id]: (qty[pr.id] ?? 0) + 1 })} className="h-8 w-8 rounded-full bg-ink text-white flex items-center justify-center"><Plus size={14} /></button>
                </div>
              ))}
            </div>
            <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white rounded-t-[24px] p-4 flex gap-2 shadow-[0_-8px_24px_rgba(0,0,0,.06)]">
              <button onClick={() => setNoOrder(true)} className="pill-ghost h-12">No order</button>
              <button disabled={!items.length} onClick={placeOrder} className="flex-1 rounded-full bg-brand text-white h-12 font-semibold disabled:opacity-40">Place order · {inr(total)}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AddShop({ onAdd }: { onAdd: (s: Shop) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <form className="px-5 mt-3 space-y-2" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true);
      const f = new FormData(e.currentTarget); const pos = await getPosition();
      onAdd({ id: uid(), name: String(f.get("name")), phone: String(f.get("phone") || "") || null, city: String(f.get("city") || "") || null, lat: pos?.lat ?? null, lng: pos?.lng ?? null });
      setBusy(false);
    }}>
      <div className="card space-y-2">
        <input name="name" required placeholder="Shop name" className="input" />
        <input name="phone" placeholder="Owner phone (WhatsApp)" className="input" />
        <input name="city" placeholder="Area" className="input" />
        <button disabled={busy} className="pill-primary w-full justify-center">{busy ? "Saving location…" : "Add shop at my location"}</button>
      </div>
    </form>
  );
}
