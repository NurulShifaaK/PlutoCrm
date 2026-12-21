import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowUpRight, Check, MapPin, Route, ShieldCheck, MessageCircle, Phone, FileText, Users, Upload, BarChart3, Truck, WifiOff, Award, Camera, IndianRupee, Bell, Navigation } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PLANS, FEATURES, type PlanId } from "@/lib/plans";
import { HeroSlider, Reveal, Words, Counter, Tilt, RotatingWord, Ticker, type Slide } from "./Motion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pluto CRM – Office + field sales in one simple app" };

const features = [
  { icon: Users, title: "Leads & customers", text: "Every shop, distributor and lead with history, outstanding and follow-ups." },
  { icon: FileText, title: "Orders & GST invoices", text: "Orders from office, field or WhatsApp become GST invoices and payment reminders." },
  { icon: WifiOff, title: "Salesman app that works offline", text: "Beat list, GPS check-in, photo and 3-tap orders – syncs when signal returns." },
  { icon: Route, title: "Beats & route optimisation", text: "Plan weekly beats and let Pluto put shops in the shortest order." },
  { icon: ShieldCheck, title: "Fake-visit detection", text: "Distance from shop, missing GPS and impossible travel are flagged automatically." },
  { icon: Award, title: "Automatic incentives", text: "Brand %, targets, slabs, collection, attendance and on-time delivery – calculated every day." },
  { icon: Truck, title: "Delivery app", text: "Delivery executives see pending orders and mark them delivered, with 48-hour tracking." },
  { icon: MessageCircle, title: "WhatsApp & AI calls", text: "Order confirmations, overdue reminders and win-back calls run by themselves." },
  { icon: Upload, title: "Excel import & update", text: "Download the template, fill it, upload – customers and products are added or updated." },
  { icon: BarChart3, title: "Live dashboard & reports", text: "Sales by salesman, brand and area, collections, strike rate and payouts." },
];
const roles = [
  ["Owner / Admin", "Full control, settings, incentive rules, imports"],
  ["ASM / Manager", "Team, beats, targets, live map and approvals"],
  ["Sales Officer", "Mobile app: beat, check-in, orders, own incentive"],
  ["Delivery Executive", "Mobile app: deliveries and on-time incentive"],
];
const steps = [
  ["Plan the beat", "Monday’s shops in the shortest route, pushed to every salesman’s phone."],
  ["Visit & check in", "GPS + photo at the shop. Too far away? Pluto flags it."],
  ["Book the order", "3 taps, even with no signal. Office sees it the moment it syncs."],
  ["Invoice, deliver, collect", "GST invoice, delivery app and WhatsApp reminders until it’s paid."],
  ["Pay incentives", "Brand %, slabs, targets and collection bonus – calculated for you."],
];

/* ---------- hero visuals (pure markup, animated with CSS) ---------- */
function DashVisual() {
  return (
    <Tilt>
      <div className="rounded-[26px] bg-white/95 backdrop-blur p-5 shadow-2xl shadow-black/20">
        <div className="grid grid-cols-2 gap-3">
          <div className="card lp-float"><div className="text-xs text-ink-soft">Today’s sales</div><div className="text-2xl font-semibold mt-1">₹1,84,250</div><div className="text-[11px] text-[#178A4C] mt-1">▲ 18% vs last week</div></div>
          <div className="card-dark lp-float" style={{ "--fd": "1.2s" } as CSSProperties}><div className="text-xs text-white/70">Beat coverage</div><div className="text-2xl font-semibold mt-1">86%</div><div className="text-[11px] text-white/60 mt-1">142 of 165 shops</div></div>
          <div className="card col-span-2">
            <div className="flex items-center justify-between mb-3"><span className="text-sm font-medium">Sales by salesman</span><span className="pill-dark h-7 text-[11px]">7 days</span></div>
            <div className="flex items-end gap-3 h-32">
              {[55, 32, 88, 62, 96, 70].map((h, i) => <div key={i} className={`lp-bar flex-1 rounded-2xl ${["stripe-dark", "stripe-navy", "stripe-blue", "stripe-sky"][i % 4]}`} style={{ height: `${h}%`, "--d": `${400 + i * 120}ms` } as CSSProperties} />)}
            </div>
          </div>
          <div className="card col-span-2 flex items-center gap-3"><span className="h-2.5 w-2.5 rounded-full bg-[#22C55E] lp-pulse text-[#22C55E]" /><div className="flex-1 min-w-0"><Ticker items={["Ravi booked ₹12,400 at Sri Murugan Stores", "Order #1042 delivered in 6 hours", "Priya checked in · 18 m from shop", "₹48,000 collected from Anbu Traders"]} /></div></div>
        </div>
      </div>
    </Tilt>
  );
}
function PhoneVisual() {
  return (
    <div className="relative flex justify-center">
      <div className="absolute left-2 top-16 card w-52 lp-float z-20 shadow-xl" style={{ "--fd": ".6s" } as CSSProperties}><div className="flex items-center gap-2"><MapPin size={16} className="text-brand" /><span className="text-sm font-medium">Checked in</span></div><div className="text-[11px] text-ink-mute mt-1">32 m from shop · 10:42 AM</div></div>
      <div className="absolute right-0 bottom-20 card w-52 lp-float z-20 shadow-xl" style={{ "--fd": "1.8s" } as CSSProperties}><div className="flex items-center gap-2"><WifiOff size={16} className="text-[#C2410C]" /><span className="text-sm font-medium">No signal? No problem</span></div><div className="text-[11px] text-ink-mute mt-1">3 orders waiting · syncs automatically</div></div>
      <Tilt className="relative z-10">
        <div className="w-[260px] rounded-[40px] bg-ink p-3 shadow-2xl shadow-black/30">
          <div className="rounded-[30px] bg-[#F1F2F4] overflow-hidden">
            <div className="bg-brand text-white px-4 pt-5 pb-4"><div className="text-[11px] opacity-80">Monday beat · Tiruppur North</div><div className="text-lg font-semibold">12 shops · 4 done</div><div className="h-1.5 rounded-full bg-white/30 mt-2 overflow-hidden"><div className="h-full w-1/3 bg-white rounded-full lp-shine" /></div></div>
            <div className="p-3 space-y-2">
              {["Sri Murugan Stores", "Anbu Traders", "Lakshmi Super Market", "KPR Agencies"].map((s, i) => (
                <div key={s} className="rounded-2xl bg-white p-3 flex items-center gap-2">
                  <span className={`h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-semibold ${i < 2 ? "bg-[#DCFCE7] text-[#178A4C]" : "bg-brand-soft text-brand"}`}>{i < 2 ? <Check size={13} /> : i + 1}</span>
                  <div className="flex-1 min-w-0"><div className="text-[12px] font-medium truncate">{s}</div><div className="text-[10px] text-ink-mute">{i < 2 ? "Order booked" : `${((i + 1) * 0.6).toFixed(1)} km`}</div></div>
                  {i === 2 && <Navigation size={14} className="text-brand" />}
                </div>
              ))}
              <div className="flex gap-2 pt-1"><span className="flex-1 pill-primary h-9 justify-center text-[12px]"><Camera size={14} /> Check in</span><span className="flex-1 pill-dark h-9 justify-center text-[12px]">Order</span></div>
            </div>
          </div>
        </div>
      </Tilt>
    </div>
  );
}
function IncentiveVisual() {
  const rows: [string, number, string][] = [["Jayam target bonus", 100, "₹5,000"], ["Ayngaran 1.5%", 72, "₹1,860"], ["Collection 100%", 100, "₹1,000"], ["Attendance", 85, "₹500"]];
  return (
    <Tilt>
      <div className="rounded-[26px] bg-white/95 p-5 shadow-2xl shadow-black/20">
        <div className="flex items-center justify-between"><div><div className="text-xs text-ink-soft">Ravi Kumar · Sales Officer</div><div className="text-3xl font-semibold mt-1">₹8,360</div><div className="text-[11px] text-ink-mute">Incentive this month · auto-calculated</div></div>
          <svg width="92" height="92" viewBox="0 0 100 100" className="-rotate-90"><circle cx="50" cy="50" r="45" fill="none" stroke="#E8EEFF" strokeWidth="10" /><circle cx="50" cy="50" r="45" fill="none" stroke="#1E6BFF" strokeWidth="10" strokeLinecap="round" className="lp-gauge" style={{ "--to": "45" } as CSSProperties} /></svg>
        </div>
        <div className="space-y-3 mt-5">
          {rows.map(([n, p, v], i) => (
            <div key={n}>
              <div className="flex justify-between text-[12px]"><span>{n}</span><span className="font-semibold">{v}</span></div>
              <div className="h-2.5 rounded-full bg-[#F1F2F4] mt-1 overflow-hidden"><div className="h-full rounded-full stripe-blue lp-barx" style={{ width: `${p}%`, "--d": `${300 + i * 150}ms` } as CSSProperties} /></div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-2 rounded-2xl bg-ink text-white p-3 lp-shine"><Bell size={16} /><span className="text-[12px]">WhatsApp sent: “Your incentive for Dec is ₹8,360”</span></div>
      </div>
    </Tilt>
  );
}

export default function Welcome() {
  const phone = process.env.CONTACT_PHONE?.replace(/\D/g, "");
  const email = process.env.CONTACT_EMAIL;
  const contactHref = phone ? `https://wa.me/${phone.length === 10 ? "91" + phone : phone}?text=${encodeURIComponent("Hi, I'd like a demo of Pluto CRM")}` : email ? `mailto:${email}?subject=Pluto%20CRM%20demo` : "#contact";

  const slides: Slide[] = [
    { kicker: "Welcome to Pluto CRM", line1: "Office and field", line2: "sales in one CRM", text: "Leads, orders, GST invoices, beats, deliveries and incentives – one simple app for your whole team.", visual: <DashVisual /> },
    { kicker: "For your salesmen", line1: "Every shop.", line2: "Every order. Offline", text: "Beat list, GPS check-in with photo and 3-tap orders that sync the moment the signal returns.", visual: <PhoneVisual /> },
    { kicker: "For owners & ASMs", line1: "Incentives that", line2: "calculate themselves", text: "Brand %, targets, slabs, collection, attendance and on-time delivery – worked out every day, no Excel.", visual: <IncentiveVisual /> },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#0B1A3A]">
      {/* moving blue aurora behind everything (like the reference) */}
      <div className="lp-aurora" aria-hidden><div className="lp-blob b1" /><div className="lp-blob b2" /><div className="lp-blob b3" /></div>
      <div className="lp-grain" aria-hidden />

      <div className="relative p-3 md:p-5">
        {/* ---------- HERO CARD ---------- */}
        <div className="relative rounded-[30px] overflow-hidden bg-gradient-to-br from-[#0E2A6B] via-[#123C9C] to-[#1E6BFF] ring-1 ring-white/15 shadow-[0_40px_120px_-30px_rgba(0,0,0,.6)]">
          <div className="absolute inset-0 opacity-50" style={{ background: "radial-gradient(50% 60% at 80% 20%, rgba(255,255,255,.25), transparent 70%), radial-gradient(40% 50% at 10% 90%, rgba(122,168,255,.35), transparent 70%)" }} />
          <div className="absolute inset-0 opacity-[.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />

          <header className="relative z-20 flex items-center gap-3 px-6 md:px-10 py-5">
            <Link href="/" className="flex items-center gap-2 text-white"><span className="h-10 w-10 rounded-full bg-white flex items-center justify-center"><Logo size={26} /></span><span className="text-xl font-semibold">Pluto</span></Link>
            <nav className="hidden md:flex items-center gap-1 ml-8 text-sm text-white/80">
              {[["#features", "Features"], ["#how", "How it works"], ["#roles", "Teams"], ["#plans", "Plans"], ["#contact", "Contact"]].map(([h, l]) => <a key={h} href={h} className="rounded-full px-4 py-2 hover:bg-white/10 hover:text-white transition">{l}</a>)}
            </nav>
            <Link href="/login" className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white text-ink h-10 px-5 text-sm font-medium hover:gap-2.5 transition-all">Log in <ArrowUpRight size={15} /></Link>
          </header>

          <div className="relative z-10 px-6 md:px-10 pt-6 md:pt-10 pb-8">
            <HeroSlider slides={slides} />
            <div className="flex flex-wrap items-center gap-3 mt-8">
              <a href={contactHref} className="group inline-flex items-center gap-2 rounded-full bg-white text-ink h-12 px-6 font-medium hover:shadow-lg hover:shadow-black/20 transition">Book a free demo <span className="h-7 w-7 rounded-full bg-ink text-white flex items-center justify-center transition-transform group-hover:rotate-45"><ArrowUpRight size={15} /></span></a>
              <Link href="/login" className="inline-flex items-center rounded-full border border-white/40 text-white h-12 px-6 font-medium hover:bg-white/10 transition">Customer login</Link>
              <span className="text-white/70 text-sm ml-1">Built for <RotatingWord className="text-white font-semibold" words={["FMCG distributors", "food brands", "stockists", "dealers", "manufacturers"]} /></span>
            </div>
          </div>

          {/* feature marquee at the bottom of the hero */}
          <div className="relative z-10 border-t border-white/15 py-4 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
            <div className="lp-marquee gap-3">
              {[...features, ...features].map((f, i) => (
                <span key={i} className="inline-flex items-center gap-2 rounded-full bg-white/10 text-white/90 px-4 h-10 text-sm whitespace-nowrap mr-3"><f.icon size={15} />{f.title}</span>
              ))}
            </div>
          </div>
        </div>

        {/* ---------- WHITE CONTENT ---------- */}
        <div className="rounded-[30px] bg-white overflow-hidden mt-3 md:mt-5">
          {/* numbers */}
          <section className="px-6 md:px-10 py-14 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { n: 3, s: " taps", l: "to book an order in the field" },
              { n: 48, s: " hrs", l: "delivery promise tracked per order" },
              { n: 8, s: "", l: "incentive rule types, calculated daily" },
              { n: 100, s: "%", l: "works offline on the salesman app" },
            ].map((x, i) => (
              <Reveal key={x.l} delay={i * 100} className={`rounded-[22px] p-6 ${i === 1 ? "bg-ink text-white" : "bg-[#F1F2F4]"}`}>
                <div className="text-4xl md:text-5xl font-semibold tracking-tight"><Counter to={x.n} suffix={x.s} /></div>
                <div className={`text-sm mt-2 ${i === 1 ? "text-white/70" : "text-ink-soft"}`}>{x.l}</div>
              </Reveal>
            ))}
          </section>

          {/* Features */}
          <section id="features" className="bg-[#F1F2F4] mx-3 rounded-[26px] px-6 md:px-10 py-16">
            <Reveal><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="Everything your" /><br /><Words text="sales team needs" start={240} fadeFrom={2} light /></h2></Reveal>
            <Reveal delay={150}><p className="text-ink-soft mt-3 max-w-2xl">Replace Excel sheets, paper order books and WhatsApp groups with one system your team will actually use.</p></Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-10">
              {features.map((f, i) => (
                <Reveal key={f.title} delay={(i % 5) * 90}>
                  <div className="card h-full lp-card-hover group">
                    <span className="h-11 w-11 rounded-full bg-brand-soft text-brand flex items-center justify-center transition-all duration-500 group-hover:bg-brand group-hover:text-white group-hover:rotate-[360deg]"><f.icon size={18} /></span>
                    <div className="font-medium mt-3">{f.title}</div>
                    <div className="text-sm text-ink-soft mt-1">{f.text}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* How it works */}
          <section id="how" className="px-6 md:px-10 py-16">
            <Reveal><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="From beat to" /><br /><Words text="payout, automatically" start={240} fadeFrom={1} light /></h2></Reveal>
            <div className="relative mt-10 grid md:grid-cols-5 gap-3">
              <div className="hidden md:block absolute left-0 right-0 top-[26px] h-[2px] bg-[#E6E8EC] overflow-hidden"><div className="h-full w-1/3 bg-gradient-to-r from-transparent via-brand to-transparent" style={{ animation: "lp-line 3.5s linear infinite" }} /></div>
              {steps.map(([t, d], i) => (
                <Reveal key={t} delay={i * 140} className="relative">
                  <span className={`relative z-10 h-[54px] w-[54px] rounded-full flex items-center justify-center text-lg font-semibold ring-8 ring-white ${i === 4 ? "bg-brand text-white" : "bg-ink text-white"}`}>{i + 1}</span>
                  <div className="font-medium mt-4">{t}</div>
                  <div className="text-sm text-ink-soft mt-1 pr-4">{d}</div>
                </Reveal>
              ))}
            </div>
            <style>{`@keyframes lp-line { from { transform: translateX(-100%) } to { transform: translateX(300%) } }`}</style>
          </section>

          {/* Roles */}
          <section id="roles" className="mx-3 rounded-[26px] bg-ink text-white px-6 md:px-10 py-16 grid lg:grid-cols-2 gap-10 items-center relative overflow-hidden">
            <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand/40 blur-3xl lp-float" />
            <Reveal className="relative">
              <h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="The right screen" /><br /><Words text="for every role" start={240} fadeFrom={2} /></h2>
              <p className="text-white/70 mt-3 max-w-xl">Office staff get the full dashboard. Field staff get a fast mobile app that works even without internet.</p>
            </Reveal>
            <div className="relative grid sm:grid-cols-2 gap-3">
              {roles.map(([r, d], i) => (
                <Reveal key={r} delay={i * 110}>
                  <div className={`rounded-[22px] p-5 h-full lp-card-hover ${i === 0 ? "bg-brand" : "bg-white/[.07] ring-1 ring-white/10"}`}>
                    <div className="font-medium flex items-center justify-between">{r}<ArrowUpRight size={16} className="opacity-60" /></div>
                    <div className="text-sm mt-1 text-white/70">{d}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* Plans */}
          <section id="plans" className="px-6 md:px-10 py-16">
            <Reveal><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="Pay once." /><br /><Words text="Use it for your business" start={160} fadeFrom={3} light /></h2></Reveal>
            <Reveal delay={120}><p className="text-ink-soft mt-3">One-time licence with setup. Tell us your team size and we’ll send a quote.</p></Reveal>
            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3 mt-10">
              {(Object.keys(PLANS) as PlanId[]).map((p, i) => (
                <Reveal key={p} delay={i * 110} scale>
                  <div className={`rounded-[22px] p-5 flex flex-col h-full lp-card-hover ${p === "PRO" ? "bg-ink text-white" : "bg-[#F1F2F4]"}`}>
                    <div className="flex items-center justify-between"><span className="text-xl font-semibold">{PLANS[p].name}</span>{p === "PRO" && <span className="text-[11px] rounded-full bg-brand px-2 py-0.5 lp-shine">Popular</span>}</div>
                    <div className={`text-sm mt-1 ${p === "PRO" ? "text-white/70" : "text-ink-soft"}`}>{PLANS[p].users}</div>
                    <ul className="mt-4 space-y-1.5 text-sm flex-1">{PLANS[p].features.map((f) => <li key={f} className="flex gap-1.5"><Check size={14} className="mt-0.5 shrink-0 text-brand" />{FEATURES[f]}</li>)}</ul>
                    <a href={contactHref} className={`${p === "PRO" ? "pill-primary" : "pill-ghost bg-white"} justify-center mt-5`}>Get a quote</a>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* Contact */}
          <section id="contact" className="px-3 pb-3">
            <Reveal scale>
              <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0E2A6B] via-[#123C9C] to-[#1E6BFF] text-white p-8 md:p-14">
                <div className="lp-aurora opacity-60" aria-hidden><div className="lp-blob b2" /><div className="lp-blob b1" /></div>
                <div className="relative grid md:grid-cols-[1fr_auto] gap-8 items-end">
                  <div>
                    <div className="text-white/70 text-sm">Let’s talk</div>
                    <div className="text-3xl md:text-6xl font-semibold uppercase tracking-tight leading-[1] mt-3"><Words text="See Pluto with" /><br /><Words text="your own data" start={240} fadeFrom={2} /></div>
                    <div className="text-white/75 mt-4 max-w-lg">We set it up, import your Excel, and train your team – in Tamil or English.</div>
                    <div className="flex flex-wrap gap-4 mt-5 text-sm">
                      {phone && <a href={`tel:${phone}`} className="flex items-center gap-2"><Phone size={16} /> {process.env.CONTACT_PHONE}</a>}
                      {email && <a href={`mailto:${email}`} className="flex items-center gap-2"><MessageCircle size={16} /> {email}</a>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <a href={contactHref} className="group inline-flex items-center gap-2 rounded-full bg-white text-ink h-12 px-6 font-medium">Book a demo <span className="h-7 w-7 rounded-full bg-ink text-white flex items-center justify-center transition-transform group-hover:rotate-45"><ArrowUpRight size={15} /></span></a>
                    <Link href="/login" className="inline-flex items-center rounded-full border border-white/40 h-12 px-6 font-medium hover:bg-white/10 transition">Log in</Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>

          <footer className="px-6 md:px-10 py-6 flex flex-wrap items-center gap-3 text-xs text-ink-mute">
            <Logo size={20} /><span>© {new Date().getFullYear()} Pluto CRM</span><span className="flex items-center gap-1"><IndianRupee size={12} /> Made in India</span><span className="ml-auto">Accounts are created by your Pluto provider – there is no public sign-up.</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
