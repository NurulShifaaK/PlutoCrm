import Link from "next/link";
import type { CSSProperties } from "react";
import {
  ArrowUpRight, Check, ChevronRight, Plus, MapPin, Camera, ShoppingCart, Navigation, WifiOff, TrendingUp,
  Users, FileText, Route, ShieldCheck, Award, Truck, MessageCircle, Upload, Store, Warehouse, Wheat, Milk, CupSoda, Boxes, Phone, Mail,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { PLANS, FEATURES, type PlanId } from "@/lib/plans";
import { Reveal, Counter } from "./Motion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pluto CRM – Office + field sales in one simple app" };

const industries = [
  { icon: Store, name: "FMCG" },
  { icon: Warehouse, name: "Distributors" },
  { icon: Wheat, name: "Agro & Food" },
  { icon: Milk, name: "Dairy" },
  { icon: CupSoda, name: "Beverages" },
  { icon: Boxes, name: "Stockists" },
];

const features = [
  { icon: WifiOff, title: "Offline salesman app", text: "Beat list, check-in and 3-tap orders that work without signal and sync later.", tone: "bg-[#EEF4FF]" },
  { icon: ShieldCheck, title: "Fake-visit detection", text: "GPS distance, missing location and impossible travel are flagged for the ASM.", tone: "bg-[#F4F5F7]" },
  { icon: Award, title: "Automatic incentives", text: "Brand %, targets, slabs, collection, attendance and delivery – calculated daily.", tone: "bg-[#EAF6FF]" },
  { icon: FileText, title: "Orders & GST invoices", text: "Orders from field, office or WhatsApp become GST invoices with reminders.", tone: "bg-[#F4F5F7]" },
  { icon: Truck, title: "Delivery app", text: "Assign orders to delivery executives and track the 48-hour promise.", tone: "bg-[#EEF4FF]" },
  { icon: Route, title: "Beats & routes", text: "Plan weekly beats; Pluto orders the shops in the shortest route.", tone: "bg-[#EAF6FF]" },
  { icon: Upload, title: "Excel import & update", text: "Fill our template and upload – customers and products are added or updated.", tone: "bg-[#EAF6FF]" },
  { icon: MessageCircle, title: "WhatsApp & AI calls", text: "Order confirmations, overdue reminders and win-back calls run by themselves.", tone: "bg-[#EEF4FF]" },
  { icon: Users, title: "Roles for every team", text: "Admin, ASM, Sales Officer and Delivery Executive – each sees only what they need.", tone: "bg-[#F4F5F7]" },
];

const faqs = [
  ["Do salesmen need internet all the time?", "No. The salesman app saves check-ins, photos and orders on the phone and syncs automatically when the signal comes back."],
  ["Can we bring our customers and products from Excel?", "Yes. Download the Pluto template, fill it and upload. New rows are added; existing customers (by phone) and products (by SKU) are updated."],
  ["How are incentives calculated?", "Set your rules once – brand %, targets, 10-day slabs, collection %, attendance, on-time delivery or manual awards. Pluto works out every payout daily."],
  ["Is there a monthly fee?", "Pluto is a one-time licence with setup. We send a quote based on your team size and plan."],
  ["How do we get our login?", "After a short demo we create your company’s CRM and send the admin login. Your admin then adds staff and their logins."],
];

/* ---------- small UI pieces ---------- */
function FloatCard({ children, className = "", delay = "0s" }: { children: React.ReactNode; className?: string; delay?: string }) {
  return <div className={`absolute rounded-2xl bg-white shadow-[0_20px_50px_-15px_rgba(16,24,40,.25)] ring-1 ring-black/5 p-3.5 lp-float ${className}`} style={{ "--fd": delay } as CSSProperties}>{children}</div>;
}

function PhoneMock() {
  return (
    <div className="relative mx-auto w-[270px] md:w-[290px]">
      <div className="rounded-[44px] bg-[#0F1115] p-[10px] shadow-[0_40px_80px_-30px_rgba(16,24,40,.45)]">
        <div className="relative rounded-[36px] bg-white overflow-hidden h-[540px]">
          <div className="absolute left-1/2 -translate-x-1/2 top-2.5 h-6 w-24 rounded-full bg-[#0F1115]" />
          <div className="flex justify-between px-6 pt-3 text-[11px] font-semibold"><span>9:41</span><span>•••</span></div>
          <div className="px-5 pt-6">
            <div className="text-[11px] text-ink-mute">Today’s sales</div>
            <div className="text-[30px] font-semibold tracking-tight">₹<Counter to={184250} /></div>
            <div className="flex gap-2 mt-3">
              <span className="flex-1 h-9 rounded-full bg-[#0F1115] text-white text-[12px] font-medium flex items-center justify-center gap-1.5"><ShoppingCart size={13} /> Order</span>
              <span className="flex-1 h-9 rounded-full bg-[#F1F2F4] text-[12px] font-medium flex items-center justify-center gap-1.5"><Camera size={13} /> Check in</span>
            </div>
            <div className="mt-5 text-[11px] text-ink-mute">Beat progress</div>
            <div className="flex items-end justify-between"><div className="text-[24px] font-semibold">4 / 12 <span className="text-[13px] font-normal text-ink-mute">shops</span></div><span className="text-[11px] rounded-full bg-[#EEF4FF] text-brand px-2.5 py-1 font-medium">Tiruppur N</span></div>
            <div className="h-1.5 rounded-full bg-[#F1F2F4] mt-2 overflow-hidden"><div className="h-full w-1/3 rounded-full bg-brand" /></div>
            <div className="mt-4 space-y-2">
              {[["Sri Murugan Stores", "₹12,400", true], ["Anbu Traders", "₹8,950", true], ["Lakshmi Super Market", "0.8 km", false], ["KPR Agencies", "1.4 km", false]].map(([n, v, done]) => (
                <div key={n as string} className="flex items-center gap-2.5 py-1.5 border-b border-[#F1F2F4] last:border-0">
                  <span className={`h-7 w-7 rounded-full flex items-center justify-center ${done ? "bg-[#0F1115] text-white" : "bg-[#EEF4FF] text-brand"}`}>{done ? <Check size={13} /> : <Navigation size={12} />}</span>
                  <span className="flex-1 text-[12px] font-medium truncate">{n as string}</span>
                  <span className={`text-[11px] ${done ? "font-semibold" : "text-ink-mute"}`}>{v as string}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BarChartCard() {
  const bars = [40, 62, 35, 78, 55, 92, 70];
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_20px_50px_-15px_rgba(16,24,40,.2)] ring-1 ring-black/5 w-[260px]">
      <div className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="h-6 w-6 rounded-full bg-[#EEF4FF] text-brand flex items-center justify-center"><TrendingUp size={13} /></span><span className="text-[11px] text-ink-mute">Sales this week</span></div><span className="text-[10px] rounded-full bg-[#F1F2F4] px-2 py-0.5">7 days</span></div>
      <div className="text-xl font-semibold mt-1.5">₹2.4L</div>
      <div className="flex items-end gap-2 h-24 mt-3">
        {bars.map((h, i) => <div key={i} className={`lp-bar flex-1 rounded-md ${i === 5 ? "bg-brand" : i % 2 ? "bg-[#0F1115]" : "bg-[#C9D6F5]"}`} style={{ height: `${h}%`, "--d": `${200 + i * 90}ms` } as CSSProperties} />)}
      </div>
      <div className="flex justify-between text-[9px] text-ink-mute mt-1.5">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className="flex-1 text-center">{d}</span>)}</div>
    </div>
  );
}

function GaugeCard() {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_20px_50px_-15px_rgba(16,24,40,.2)] ring-1 ring-black/5 w-[250px]">
      <div className="text-[11px] text-ink-mute">Collections this month</div>
      <div className="relative mt-2 flex justify-center">
        <svg width="190" height="110" viewBox="0 0 200 110">
          <path d="M15 100 A85 85 0 0 1 185 100" fill="none" stroke="#EEF1F6" strokeWidth="14" strokeLinecap="round" />
          <path d="M15 100 A85 85 0 0 1 185 100" fill="none" stroke="#C9D6F5" strokeWidth="14" strokeLinecap="round" pathLength={100} strokeDasharray="100" style={{ "--to": 8 } as CSSProperties} className="lp-arc" />
          <path d="M15 100 A85 85 0 0 1 185 100" fill="none" stroke="#1E6BFF" strokeWidth="14" strokeLinecap="round" pathLength={100} strokeDasharray="100" style={{ "--to": 28 } as CSSProperties} className="lp-arc" />
          <path d="M33 100 A67 67 0 0 1 167 100" fill="none" stroke="#0F1115" strokeWidth="6" strokeLinecap="round" pathLength={100} strokeDasharray="100" style={{ "--to": 45 } as CSSProperties} className="lp-arc" />
        </svg>
        <div className="absolute bottom-1 text-center"><div className="text-xl font-semibold">₹1.96L</div><div className="text-[10px] text-ink-mute">of ₹2.7L billed</div></div>
      </div>
      <div className="space-y-1.5 mt-3 text-[11px]">
        {[["bg-brand", "Collected", "₹1.96L"], ["bg-[#C9D6F5]", "Due this week", "₹52K"], ["bg-[#0F1115]", "Overdue", "₹21K"]].map(([c, l, v]) => <div key={l} className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${c}`} /><span className="flex-1 text-ink-soft">{l}</span><b>{v}</b></div>)}
      </div>
    </div>
  );
}

export default function Welcome() {
  const phone = process.env.CONTACT_PHONE?.replace(/\D/g, "");
  const email = process.env.CONTACT_EMAIL;
  const contactHref = phone ? `https://wa.me/${phone.length === 10 ? "91" + phone : phone}?text=${encodeURIComponent("Hi, I'd like a demo of Pluto CRM")}` : email ? `mailto:${email}?subject=Pluto%20CRM%20demo` : "#contact";
  const H2 = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <h2 className={`text-[32px] md:text-[44px] leading-[1.1] font-semibold tracking-tight ${className}`}>{children}</h2>;

  return (
    <div className="min-h-screen bg-white text-ink">
      {/* ---------- NAV ---------- */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-black/[.04]">
        <div className="max-w-[1200px] mx-auto flex items-center gap-4 px-5 md:px-8 h-[72px]">
          <Link href="/" className="flex items-center gap-2"><Logo size={30} /><span className="text-lg font-semibold">Pluto</span></Link>
          <nav className="hidden md:flex items-center gap-8 mx-auto text-sm text-ink-soft">
            {[["#top", "Home"], ["#how", "How it works"], ["#features", "Features"], ["#plans", "Plans"], ["#faq", "FAQ"]].map(([h, l]) => <a key={h} href={h} className="hover:text-ink transition">{l}</a>)}
          </nav>
          <div className="ml-auto md:ml-0 flex items-center gap-2">
            <Link href="/login" className="text-sm font-medium px-4 h-10 inline-flex items-center hover:text-brand transition">Login</Link>
            <a href={contactHref} className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1115] text-white h-10 px-5 text-sm font-medium hover:bg-brand transition">Book a demo</a>
          </div>
        </div>
      </header>

      {/* ---------- HERO ---------- */}
      <section id="top" className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(45% 60% at 78% 40%, rgba(30,107,255,.14), transparent 70%), radial-gradient(35% 45% at 10% 10%, rgba(30,107,255,.06), transparent 70%)" }} />
        <div className="relative max-w-[1200px] mx-auto px-5 md:px-8 pt-14 md:pt-20 pb-6 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <Reveal><span className="inline-flex items-center gap-2 rounded-full bg-[#EEF4FF] text-brand px-3 py-1 text-xs font-semibold"><span className="h-1.5 w-1.5 rounded-full bg-brand" /> CRM for Indian distributors & FMCG teams</span></Reveal>
            <Reveal delay={80}><h1 className="mt-5 text-[42px] md:text-[60px] leading-[1.04] font-semibold tracking-tight">Sell Smarter,<br />Grow <span className="text-brand">Every Beat</span></h1></Reveal>
            <Reveal delay={160}><p className="mt-5 text-[16px] md:text-[17px] text-ink-soft max-w-[480px]">Your all-in-one CRM for office and field sales. Track every shop visit, book orders offline, send GST invoices and pay incentives automatically – with clarity and ease.</p></Reveal>
            <Reveal delay={240}>
              <div className="flex flex-wrap gap-3 mt-8">
                <a href={contactHref} className="inline-flex items-center gap-2 rounded-full bg-[#0F1115] text-white h-12 px-6 text-sm font-medium hover:bg-brand transition">Book a free demo <ArrowUpRight size={16} /></a>
                <a href="#how" className="inline-flex items-center rounded-full border border-[#E3E5E9] bg-white h-12 px-6 text-sm font-medium hover:border-ink transition">See how it works</a>
              </div>
            </Reveal>
            <Reveal delay={320}>
              <div className="flex flex-wrap gap-x-6 gap-y-2 mt-8 text-sm text-ink-soft">
                {["One-time licence", "Works offline", "Tamil & English support"].map((x) => <span key={x} className="flex items-center gap-1.5"><Check size={15} className="text-brand" />{x}</span>)}
              </div>
            </Reveal>
          </div>

          <Reveal scale className="relative h-[600px] md:h-[620px] flex items-start justify-center">
            <div className="relative pt-4"><PhoneMock /></div>
            <FloatCard className="right-0 md:right-2 top-24 w-[190px]" delay=".4s">
              <div className="flex items-center gap-2 text-[11px] text-ink-mute"><span className="h-2 w-2 rounded-full bg-brand" /> Orders today</div>
              <div className="text-[22px] font-semibold mt-1"><Counter to={42} /></div>
              <div className="text-[10px] text-[#178A4C]">↑ 12% vs yesterday</div>
            </FloatCard>
            <FloatCard className="left-0 md:-left-2 bottom-24 md:bottom-28 w-[330px] !p-3" delay="1.2s">
              <div className="grid grid-cols-2 gap-3">
                <div><div className="flex items-center gap-1.5 text-[11px] text-ink-mute"><MapPin size={12} className="text-brand" /> Checked in</div><div className="text-lg font-semibold mt-1">142</div><div className="text-[10px] text-[#178A4C]">↑ 86% beat coverage</div></div>
                <div className="border-l border-[#F1F2F4] pl-3"><div className="flex items-center gap-1.5 text-[11px] text-ink-mute"><Award size={12} className="text-brand" /> Incentive</div><div className="text-lg font-semibold mt-1">₹6,250</div><div className="text-[10px] text-ink-mute">earned this month</div></div>
              </div>
            </FloatCard>
          </Reveal>
        </div>

        {/* industries strip (instead of logos) */}
        <div className="relative max-w-[1200px] mx-auto px-5 md:px-8 pb-14">
          <div className="text-center text-xs text-ink-mute mb-6">Built for businesses that sell to shops</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6 items-center">
            {industries.map((x, i) => (
              <Reveal key={x.name} delay={i * 70}><div className="flex items-center justify-center gap-2 text-[#9AA1AC] hover:text-ink transition"><x.icon size={22} strokeWidth={2.2} /><span className="text-base md:text-xl font-bold tracking-tight whitespace-nowrap">{x.name}</span></div></Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- SPLIT 1 ---------- */}
      <section id="how" className="max-w-[1200px] mx-auto px-5 md:px-8 py-16 md:py-24 grid lg:grid-cols-2 gap-12 items-center">
        <Reveal scale>
          <div className="rounded-[32px] bg-[#EEF0F3] p-8 md:p-12">
            <div className="rounded-[22px] bg-white p-6 shadow-[0_20px_50px_-20px_rgba(16,24,40,.25)] max-w-[340px] mx-auto">
              <div className="flex items-center justify-between"><MapPin size={18} className="text-ink-mute" /><span className="flex items-center gap-1.5 text-sm font-semibold"><Logo size={18} /> Pluto</span></div>
              <div className="text-xs text-ink-mute mt-8">Visit verified · Sri Murugan Stores</div>
              <div className="text-[30px] font-semibold tracking-tight mt-1">32 m <span className="text-[#B4BAC4]">from shop</span></div>
              <div className="flex items-center gap-2 mt-3 text-[11px]"><span className="rounded-full bg-[#EEF4FF] text-brand px-2.5 py-1 font-medium">GPS ✓</span><span className="rounded-full bg-[#EEF4FF] text-brand px-2.5 py-1 font-medium">Photo ✓</span><span className="text-ink-mute ml-auto">10:42 AM</span></div>
            </div>
            <div className="text-center text-sm mt-8">Quick <b>actions</b></div>
            <div className="flex justify-center gap-3 mt-3">
              {[Camera, ShoppingCart, Navigation, Phone, MessageCircle].map((I, i) => <span key={i} className="h-11 w-11 rounded-xl bg-white shadow-sm flex items-center justify-center lp-card-hover"><I size={17} /></span>)}
            </div>
          </div>
        </Reveal>
        <div>
          <Reveal><H2>Every Shop Visit,<br />Verified And Recorded</H2></Reveal>
          <Reveal delay={100}><p className="text-ink-soft mt-4 max-w-[460px]">Salesmen check in with GPS and a photo at every shop. Pluto flags visits made from too far away, so ASMs know exactly who was where.</p></Reveal>
          <ul className="mt-6 space-y-3">
            {["Today’s beat in the shortest route", "GPS + photo check-in at every shop", "Fake and far-away visits flagged automatically"].map((x, i) => <Reveal key={x} delay={150 + i * 80}><li className="flex items-center gap-3 text-[15px]"><ChevronRight size={17} className="text-brand" />{x}</li></Reveal>)}
          </ul>
          <Reveal delay={420}><a href={contactHref} className="inline-flex items-center gap-2 mt-8 rounded-full bg-[#0F1115] text-white h-11 px-6 text-sm font-medium hover:bg-brand transition">Book a demo</a></Reveal>
        </div>
      </section>

      {/* ---------- SPLIT 2 ---------- */}
      <section className="max-w-[1200px] mx-auto px-5 md:px-8 pb-16 md:pb-24 grid lg:grid-cols-2 gap-12 items-center">
        <div className="order-2 lg:order-1">
          <Reveal><H2>Track Sales And<br />Collections, Live</H2></Reveal>
          <Reveal delay={100}><p className="text-ink-soft mt-4 max-w-[460px]">Every order becomes a GST invoice. See sales by salesman, brand and area, what’s collected and what’s overdue – without waiting for month end.</p></Reveal>
          <ul className="mt-6 space-y-3">
            {["Instant sales & collection insights", "WhatsApp payment reminders, automatically", "Orders work offline and sync later"].map((x, i) => <Reveal key={x} delay={150 + i * 80}><li className="flex items-center gap-3 text-[15px]"><ChevronRight size={17} className="text-brand" />{x}</li></Reveal>)}
          </ul>
          <Reveal delay={420}><a href="#features" className="inline-flex items-center gap-2 mt-8 rounded-full bg-[#0F1115] text-white h-11 px-6 text-sm font-medium hover:bg-brand transition">See details</a></Reveal>
        </div>
        <Reveal scale className="order-1 lg:order-2">
          <div className="relative flex flex-col items-center gap-4 md:block md:h-[460px]">
            <div className="absolute inset-0 rounded-[32px]" style={{ background: "radial-gradient(60% 60% at 60% 50%, rgba(30,107,255,.10), transparent 70%)" }} />
            <div className="md:absolute md:left-4 md:top-6 lp-float" style={{ "--fd": ".3s" } as CSSProperties}><BarChartCard /></div>
            <div className="md:absolute md:right-4 md:top-0 lp-float" style={{ "--fd": "1.1s" } as CSSProperties}><GaugeCard /></div>
            <div className="md:absolute md:left-24 md:bottom-4 rounded-2xl bg-white p-4 shadow-[0_20px_50px_-15px_rgba(16,24,40,.2)] ring-1 ring-black/5 w-[200px] lp-float" style={{ "--fd": "1.8s" } as CSSProperties}>
              <div className="flex justify-between text-[11px] text-ink-mute"><span>Invoices today</span><span>•••</span></div>
              <div className="flex items-end justify-between mt-1"><div className="text-[22px] font-semibold">₹50.8K</div><span className="h-8 w-8 rounded-full bg-[#EEF4FF] text-brand flex items-center justify-center"><FileText size={14} /></span></div>
              <div className="text-[10px] text-[#178A4C]">18 invoices · GST ready</div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- FEATURES ---------- */}
      <section id="features" className="max-w-[1200px] mx-auto px-5 md:px-8 pb-16 md:pb-24">
        <Reveal><H2 className="text-center">Our Features</H2></Reveal>
        <Reveal delay={80}><p className="text-center text-ink-soft mt-3 max-w-xl mx-auto">Everything your office, field and delivery teams need – in one simple CRM.</p></Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-12">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 90}>
              <div className={`group rounded-[24px] ${f.tone} p-6 h-full lp-card-hover`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="text-lg font-semibold leading-snug max-w-[200px]">{f.title}</div>
                  <span className="h-10 w-10 rounded-full bg-white flex items-center justify-center transition group-hover:bg-[#0F1115] group-hover:text-white"><ArrowUpRight size={17} /></span>
                </div>
                <p className="text-sm text-ink-soft mt-6">{f.text}</p>
                <f.icon size={22} className="text-brand mt-6" />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- ROLES / HOW ---------- */}
      <section className="max-w-[1200px] mx-auto px-5 md:px-8 pb-16 md:pb-24">
        <div className="rounded-[32px] bg-[#EEF0F3] p-6 md:p-12 grid lg:grid-cols-[1fr_1.4fr] gap-10 items-center">
          <Reveal><H2>The Right Screen<br />For Every Role</H2><p className="text-ink-soft mt-4 max-w-sm">Office staff get the full dashboard. Field staff get a fast mobile app that works without internet.</p></Reveal>
          <div className="grid sm:grid-cols-2 gap-3">
            {[["Owner / Admin", "Full control, settings, incentive rules, Excel imports"], ["ASM / Manager", "Team, beats, targets, live map and approvals"], ["Sales Officer", "Mobile app: beat, check-in, orders, own incentive"], ["Delivery Executive", "Mobile app: deliveries and on-time incentive"]].map(([r, d], i) => (
              <Reveal key={r} delay={i * 90}>
                <div className={`rounded-[22px] p-5 h-full lp-card-hover ${i === 0 ? "bg-[#0F1115] text-white" : "bg-white"}`}>
                  <div className="font-semibold flex items-center justify-between">{r}<ArrowUpRight size={16} className={i === 0 ? "text-brand" : "text-ink-mute"} /></div>
                  <div className={`text-sm mt-2 ${i === 0 ? "text-white/70" : "text-ink-soft"}`}>{d}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- PLANS ---------- */}
      <section id="plans" className="max-w-[1200px] mx-auto px-5 md:px-8 pb-16 md:pb-24">
        <Reveal><H2 className="text-center">Pay Once. Use It For Your Business.</H2></Reveal>
        <Reveal delay={80}><p className="text-center text-ink-soft mt-3">One-time licence with setup. Tell us your team size and we’ll send a quote.</p></Reveal>
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4 mt-12">
          {(Object.keys(PLANS) as PlanId[]).map((p, i) => (
            <Reveal key={p} delay={i * 90}>
              <div className={`rounded-[24px] p-6 flex flex-col h-full lp-card-hover ${p === "PRO" ? "bg-[#0F1115] text-white" : "bg-white ring-1 ring-[#E9EBEF]"}`}>
                <div className="flex items-center justify-between"><span className="text-xl font-semibold">{PLANS[p].name}</span>{p === "PRO" && <span className="text-[11px] rounded-full bg-brand px-2.5 py-0.5">Popular</span>}</div>
                <div className={`text-sm mt-1 ${p === "PRO" ? "text-white/60" : "text-ink-soft"}`}>{PLANS[p].users}</div>
                <ul className="mt-5 space-y-2 text-sm flex-1">{PLANS[p].features.map((f) => <li key={f} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-brand" />{FEATURES[f]}</li>)}</ul>
                <a href={contactHref} className={`mt-6 h-11 rounded-full inline-flex items-center justify-center text-sm font-medium transition ${p === "PRO" ? "bg-brand text-white hover:bg-white hover:text-ink" : "bg-[#F1F2F4] hover:bg-[#0F1115] hover:text-white"}`}>Get a quote</a>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="faq" className="max-w-[1200px] mx-auto px-5 md:px-8 pb-16 md:pb-24">
        <Reveal><H2 className="text-center">Frequently Asked Questions</H2></Reveal>
        <Reveal delay={80}><p className="text-center text-ink-soft mt-3">These are the questions we hear most often.</p></Reveal>
        <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6 mt-12">
          <div className="divide-y divide-[#ECEEF1] border-y border-[#ECEEF1]">
            {faqs.map(([q, a], i) => (
              <Reveal key={q} delay={i * 60}>
                <details className="lp-faq py-5">
                  <summary className="flex items-center justify-between gap-4 font-medium text-[15px]">{q}<span className="lp-plus h-8 w-8 shrink-0 rounded-full bg-[#F1F2F4] flex items-center justify-center"><Plus size={16} /></span></summary>
                  <p className="mt-3 text-sm text-ink-soft pr-10">{a}</p>
                </details>
              </Reveal>
            ))}
          </div>
          <Reveal delay={150}>
            <div className="rounded-[24px] bg-[#EEF0F3] p-8 h-full flex flex-col items-center justify-center text-center">
              <span className="h-12 w-12 rounded-full bg-white flex items-center justify-center text-brand"><MessageCircle size={20} /></span>
              <div className="text-lg font-semibold mt-4">Don’t see the answer you need?</div>
              <p className="text-sm text-ink-soft mt-2 max-w-[240px]">That’s ok. Just send us a message and we’ll get back to you quickly.</p>
              <a href={contactHref} className="mt-5 inline-flex items-center rounded-full bg-[#0F1115] text-white h-10 px-5 text-sm font-medium hover:bg-brand transition">Contact us</a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- BLACK CTA ---------- */}
      <section id="contact" className="max-w-[1200px] mx-auto px-5 md:px-8 pb-16">
        <Reveal scale>
          <div className="relative overflow-hidden rounded-[32px] bg-[#0F1115] text-white px-8 md:px-14 py-12 md:py-16">
            <div className="absolute right-[-40px] md:right-16 top-1/2 -translate-y-1/2 opacity-90 lp-float" aria-hidden>
              <svg width="220" height="220" viewBox="0 0 220 220"><defs><linearGradient id="tri" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1E6BFF" /><stop offset="1" stopColor="#0B3FB8" /></linearGradient></defs><path d="M60 30 L190 110 L60 190 Z" fill="url(#tri)" stroke="#5B8FFF" strokeWidth="2" strokeLinejoin="round" /></svg>
            </div>
            <div className="relative max-w-[560px]">
              <div className="text-[30px] md:text-[42px] leading-[1.1] font-semibold tracking-tight">Take Full Control Of Your Sales Team, Starting Today</div>
              <p className="text-white/65 mt-4">We set up Pluto, import your Excel and train your team – in Tamil or English.</p>
              <div className="flex flex-wrap gap-3 mt-7">
                <a href={contactHref} className="inline-flex items-center gap-2 rounded-full bg-white text-ink h-11 px-6 text-sm font-medium hover:bg-brand hover:text-white transition">Book a demo <ArrowUpRight size={15} /></a>
                <Link href="/login" className="inline-flex items-center rounded-full border border-white/25 h-11 px-6 text-sm font-medium hover:bg-white/10 transition">Customer login</Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- FOOTER ---------- */}
      <footer className="max-w-[1200px] mx-auto px-5 md:px-8 pb-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] gap-8 text-sm border-t border-[#ECEEF1] pt-10">
          <div><div className="flex items-center gap-2"><Logo size={26} /><span className="text-lg font-semibold">Pluto</span></div><p className="text-ink-soft mt-3 max-w-[260px]">Office and field sales CRM for Indian distributors and FMCG teams.</p></div>
          <div><div className="font-semibold mb-3">Product</div><div className="space-y-2 text-ink-soft">{[["#how", "How it works"], ["#features", "Features"], ["#plans", "Plans"], ["#faq", "FAQ"]].map(([h, l]) => <a key={h} href={h} className="block hover:text-ink">{l}</a>)}</div></div>
          <div><div className="font-semibold mb-3">For</div><div className="space-y-2 text-ink-soft">{industries.slice(0, 4).map((x) => <span key={x.name} className="block">{x.name}</span>)}</div></div>
          <div><div className="font-semibold mb-3">Contact</div><div className="space-y-2 text-ink-soft">
            {phone && <a href={`tel:${phone}`} className="flex items-center gap-2 hover:text-ink"><Phone size={14} /> {process.env.CONTACT_PHONE}</a>}
            {email && <a href={`mailto:${email}`} className="flex items-center gap-2 hover:text-ink"><Mail size={14} /> {email}</a>}
            <a href={contactHref} className="block hover:text-ink">Book a demo</a>
            <Link href="/login" className="block hover:text-ink">Customer login</Link>
          </div></div>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-ink-mute mt-10"><span>© {new Date().getFullYear()} Pluto CRM · Made in India</span><span className="ml-auto">Accounts are created by your Pluto provider – there is no public sign-up.</span></div>
      </footer>
    </div>
  );
}
