import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowUpRight, Check, X, Plus, MapPin, Store, Warehouse, Wheat, Package, Route, ShieldCheck, MessageCircle, Phone, FileText, Users, Upload, BarChart3, Truck, WifiOff, Award, Camera, IndianRupee, Bell, Navigation } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PLANS, FEATURES, type PlanId } from "@/lib/plans";
import { PhotoHero, ClipImage, Reveal, Words, Counter, Tilt, RotatingWord, Ticker, type PhotoSlide } from "./Motion";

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

/* Photos: free Unsplash images (hotlinked). To use your own, put files in /public/landing and change these paths, e.g. "/landing/hero-1.jpg". */
const U = (id: string, w = 1800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
const IMG = {
  heroSales: U("1640701027660-120641572910"),
  heroWarehouse: U("1794941437452-4abd10d9d58a"),
  heroDelivery: U("1783866708223-769a356bc2ab"),
  heroOffice: U("1573497701119-52dbe8832c17"),
  storefront: U("1739066598279-1297113f5c6a", 1200),
  crates: U("1706186101257-818a4bbfd8bb", 1200),
  vendor: U("1607868431640-8540f29f7d29", 1200),
  handover: U("1648824572347-517357c9c44e", 1200),
  fieldMan: U("1570472050159-7c0ab6f219b0", 1400),
  owner: U("1694871420416-9feeb629dda4", 1400),
  elder: U("1572079757625-132046cc8973", 1400),
};

const GlassCard = ({ icon: Icon, title, sub, value }: { icon: typeof MapPin; title: string; sub: string; value?: string }) => (
  <div className="lp-glass rounded-[22px] p-4 w-[300px] text-white shadow-2xl lp-float">
    <div className="flex items-center gap-3"><span className="h-10 w-10 rounded-full bg-white text-brand flex items-center justify-center"><Icon size={18} /></span><div className="flex-1"><div className="text-sm font-semibold">{title}</div><div className="text-[12px] text-white/75">{sub}</div></div>{value && <div className="text-lg font-semibold">{value}</div>}</div>
  </div>
);

const industries = [
  { img: IMG.storefront, icon: Store, title: "FMCG & kirana supply", text: "Beats across hundreds of shops, must-sell SKUs and daily orders." },
  { img: IMG.crates, icon: Warehouse, title: "Distributors & stockists", text: "Secondary sales, stock, outstanding and collections in one place." },
  { img: IMG.vendor, icon: Wheat, title: "Agro & food brands", text: "Oil, rice, spices and coconut products – brand-wise targets and incentives." },
  { img: IMG.handover, icon: Package, title: "Delivery & logistics", text: "Assign orders, track the 48-hour promise and reward on-time delivery." },
];
const compare: [string, string, string, string][] = [
  ["Salesman app that works offline", "no", "some", "yes"],
  ["GPS check-in + fake-visit detection", "no", "extra cost", "yes"],
  ["Brand-wise incentives, slabs & split payouts", "no", "no", "yes"],
  ["Delivery app with on-time tracking", "no", "no", "yes"],
  ["GST invoices & WhatsApp reminders", "manual", "add-ons", "yes"],
  ["Excel import & bulk update", "yes", "yes", "yes"],
  ["Pricing", "free but messy", "monthly per user", "one-time licence"],
];
const faqs = [
  ["Do salesmen need internet all the time?", "No. The salesman app saves check-ins, photos and orders on the phone and syncs automatically when the signal comes back."],
  ["Can we bring our customer and product list from Excel?", "Yes. Download the Pluto Excel template, fill it and upload. New rows are added and existing customers (by phone) or products (by SKU) are updated."],
  ["How are incentives calculated?", "You set rules once – brand %, targets, 10-day slabs, collection %, attendance, on-time delivery or manual awards. Pluto calculates every salesperson’s payout daily, before GST, excluding cancelled orders."],
  ["Is there a monthly fee?", "Pluto is a one-time licence with setup. We send a quote based on your team size and the plan you choose."],
  ["Who can see and edit what?", "Admins control everything. ASMs see their team. Sales Officers and Delivery Executives only get their own mobile screens. Customer edits and imports are admin-only."],
  ["Can I sign up myself?", "Accounts are created by your Pluto provider after a demo, so your data and setup are ready from day one."],
];

export default function Welcome() {
  const phone = process.env.CONTACT_PHONE?.replace(/\D/g, "");
  const email = process.env.CONTACT_EMAIL;
  const contactHref = phone ? `https://wa.me/${phone.length === 10 ? "91" + phone : phone}?text=${encodeURIComponent("Hi, I'd like a demo of Pluto CRM")}` : email ? `mailto:${email}?subject=Pluto%20CRM%20demo` : "#contact";

  const slides: PhotoSlide[] = [
    { img: IMG.heroSales, pos: "60% 30%", kicker: "Pluto CRM · Office + field sales", line1: "Grow every", line2: "beat & every shop", text: "Leads, orders, GST invoices, salesman beats, deliveries and incentives – one simple CRM for Indian distributors and FMCG teams.", card: <GlassCard icon={IndianRupee} title="Today’s sales" sub="+18% vs last week" value="₹1.84L" /> },
    { img: IMG.heroWarehouse, pos: "center 40%", kicker: "Orders, stock & invoices", line1: "From order", line2: "to invoice in seconds", text: "Orders from the field, office or WhatsApp become GST invoices automatically – with stock, outstanding and reminders.", card: <GlassCard icon={FileText} title="Invoice INV-1042 created" sub="Sri Murugan Stores · GST 5%" value="₹12,400" /> },
    { img: IMG.heroDelivery, pos: "center 35%", kicker: "Delivery executives", line1: "Delivered on", line2: "time, every time", text: "Assign orders to delivery staff, mark them delivered from the phone and track the 48-hour promise for every order.", card: <GlassCard icon={Truck} title="Order #1042 delivered" sub="6 hours after billing · on time" /> },
    { img: IMG.heroOffice, pos: "center 30%", kicker: "Owners, admins & ASMs", line1: "Incentives that", line2: "calculate themselves", text: "Brand %, targets, slabs, collection, attendance and on-time delivery – worked out every day. No more Excel at month end.", card: <GlassCard icon={Award} title="Ravi’s incentive" sub="Jayam target + Ayngaran 1.5%" value="₹8,360" /> },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#0B1A3A]">
      <div className="lp-aurora" aria-hidden><div className="lp-blob b1" /><div className="lp-blob b2" /><div className="lp-blob b3" /></div>
      <div className="lp-grain" aria-hidden />

      <div className="relative p-3 md:p-5">
        {/* ---------- PHOTO HERO (like the reference) ---------- */}
        <div className="relative rounded-[30px] overflow-hidden h-[calc(100svh-24px)] md:h-[calc(100svh-40px)] min-h-[640px] max-h-[920px] ring-1 ring-white/15 shadow-[0_40px_120px_-30px_rgba(0,0,0,.7)] bg-[#0b1f55]">
          <PhotoHero slides={slides}>
            <header className="flex items-center gap-3 px-6 md:px-12 py-5">
              <Link href="/" className="flex items-center gap-2 text-white"><span className="h-10 w-10 rounded-full bg-white flex items-center justify-center"><Logo size={26} /></span><span className="text-xl font-semibold">Pluto</span></Link>
              <nav className="hidden md:flex items-center gap-1 ml-8 text-sm text-white/85 lp-glass rounded-full p-1">
                {[["#features", "Features"], ["#field", "Field app"], ["#industries", "Industries"], ["#plans", "Plans"], ["#faq", "FAQ"]].map(([h, l]) => <a key={h} href={h} className="rounded-full px-4 py-1.5 hover:bg-white hover:text-ink transition">{l}</a>)}
              </nav>
              <div className="ml-auto flex items-center gap-2">
                <a href={contactHref} className="hidden sm:inline-flex items-center rounded-full lp-glass text-white h-10 px-5 text-sm font-medium hover:bg-white/25 transition">Book a demo</a>
                <Link href="/login" className="inline-flex items-center gap-1.5 rounded-full bg-white text-ink h-10 px-5 text-sm font-medium hover:gap-2.5 transition-all">Log in <ArrowUpRight size={15} /></Link>
              </div>
            </header>
          </PhotoHero>
        </div>

        {/* marquee strip */}
        <div className="relative mt-3 md:mt-5 rounded-full lp-glass py-3 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
          <div className="lp-marquee">
            {[...features, ...features].map((f, i) => <span key={i} className="inline-flex items-center gap-2 rounded-full bg-white/10 text-white/90 px-4 h-9 text-sm whitespace-nowrap mr-3"><f.icon size={15} />{f.title}</span>)}
          </div>
        </div>

        {/* ---------- WHITE CONTENT ---------- */}
        <div className="rounded-[30px] bg-white overflow-hidden mt-3 md:mt-5">
          {/* intro + stats */}
          <section className="px-6 md:px-12 pt-16 pb-10 grid lg:grid-cols-[1.1fr_1fr] gap-10 items-end">
            <Reveal>
              <div className="text-sm font-medium text-brand">Why Pluto</div>
              <h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase mt-3 leading-[1]"><Words text="Stop running sales on" /><br /><Words text="WhatsApp and Excel" start={320} fadeFrom={2} light /></h2>
            </Reveal>
            <Reveal delay={150}><p className="text-ink-soft text-lg">Orders lost in chats, salesmen marking visits they never made, incentives argued over every month. Pluto puts your office, field team and delivery staff on one system – built for <RotatingWord className="text-ink font-semibold" words={["FMCG distributors", "food brands", "stockists", "dealers", "manufacturers"]} />.</p></Reveal>
          </section>
          <section className="px-6 md:px-12 pb-16 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[{ n: 3, s: " taps", l: "to book an order in the field" }, { n: 48, s: " hrs", l: "delivery promise tracked per order" }, { n: 8, s: "", l: "incentive rule types, calculated daily" }, { n: 100, s: "%", l: "works offline on the salesman app" }].map((x, i) => (
              <Reveal key={x.l} delay={i * 100} className={`rounded-[22px] p-6 ${i === 1 ? "bg-ink text-white" : "bg-[#F1F2F4]"}`}>
                <div className="text-4xl md:text-5xl font-semibold tracking-tight"><Counter to={x.n} suffix={x.s} /></div>
                <div className={`text-sm mt-2 ${i === 1 ? "text-white/70" : "text-ink-soft"}`}>{x.l}</div>
              </Reveal>
            ))}
          </section>

          {/* big image band with overlay */}
          <section className="px-3">
            <Reveal scale>
              <div className="relative rounded-[26px] overflow-hidden h-[420px] md:h-[520px] lp-img-zoom">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={IMG.storefront} alt="Indian retail shop front" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute left-6 md:left-12 bottom-8 md:bottom-12 right-6 text-white">
                  <div className="text-3xl md:text-6xl font-semibold uppercase tracking-tight leading-[0.95] max-w-3xl">Every shop on your beat, <span className="lp-fadeword">in your pocket</span></div>
                  <div className="flex flex-wrap gap-2 mt-6">
                    {["Shop history", "Outstanding", "Last order", "Must-sell SKUs", "Photos"].map((t) => <span key={t} className="lp-glass rounded-full px-4 h-9 inline-flex items-center text-sm">{t}</span>)}
                  </div>
                </div>
                <div className="absolute right-6 top-6 hidden md:block"><GlassCard icon={MapPin} title="Checked in · 32 m from shop" sub="Photo + GPS verified · 10:42 AM" /></div>
              </div>
            </Reveal>
          </section>

          {/* Field app */}
          <section id="field" className="px-6 md:px-12 py-20 grid lg:grid-cols-2 gap-12 items-center">
            <div className="relative">
              <ClipImage src={IMG.fieldMan} alt="Salesman using the Pluto app on his phone" className="h-[520px] rounded-[28px]" pos="center 30%" />
              <div className="absolute -right-2 md:-right-8 bottom-8 scale-[.82] origin-bottom-right"><PhoneVisual /></div>
            </div>
            <div>
              <Reveal><div className="text-sm font-medium text-brand">Salesman app</div><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase mt-3 leading-[1]"><Words text="Built for the road," /><br /><Words text="not the office" start={300} fadeFrom={2} light /></h2></Reveal>
              <div className="mt-8 space-y-3">
                {[[Route, "Today’s beat in the shortest route", "Shops are ordered automatically, with distance and last visit."], [Camera, "GPS + photo check-in", "Too far from the shop? Pluto flags it for the ASM."], [WifiOff, "Orders without signal", "3 taps to book. Everything syncs when the network returns."], [Award, "My incentive, live", "Salesmen see what they’ve earned and what’s left to hit target."]].map(([I, t, d], i) => {
                  const Icon = I as typeof Route;
                  return (
                    <Reveal key={t as string} delay={i * 110}>
                      <div className="flex gap-4 rounded-[20px] bg-[#F4F5F7] p-4 lp-card-hover"><span className="h-11 w-11 shrink-0 rounded-full bg-brand text-white flex items-center justify-center"><Icon size={18} /></span><div><div className="font-medium">{t as string}</div><div className="text-sm text-ink-soft">{d as string}</div></div></div>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Features */}
          <section id="features" className="bg-[#F1F2F4] mx-3 rounded-[26px] px-6 md:px-12 py-16">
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

          {/* Office dashboard */}
          <section className="px-6 md:px-12 py-20 grid lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1">
              <Reveal><div className="text-sm font-medium text-brand">For the office</div><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase mt-3 leading-[1]"><Words text="See the whole" /><br /><Words text="business live" start={240} fadeFrom={1} light /></h2></Reveal>
              <Reveal delay={150}><p className="text-ink-soft mt-4 max-w-lg">Sales by salesman, brand and area. Who checked in, who didn’t. Pending deliveries, overdue payments and this month’s payouts – on one screen.</p></Reveal>
              <Reveal delay={250}><div className="flex flex-wrap gap-2 mt-6">{["Live rep map", "Collections", "Strike rate", "Brand-wise sales", "Payout CSV"].map((t) => <span key={t} className="rounded-full bg-[#F1F2F4] px-4 h-9 inline-flex items-center text-sm">{t}</span>)}</div></Reveal>
            </div>
            <div className="order-1 lg:order-2 relative">
              <ClipImage src={IMG.heroOffice} alt="Office admin working on a laptop" className="h-[460px] rounded-[28px]" pos="center 25%" />
              <Reveal delay={300} className="absolute -left-2 md:-left-10 -bottom-8 w-[88%] md:w-[80%]"><DashVisual /></Reveal>
            </div>
          </section>

          {/* Delivery + warehouse split */}
          <section className="px-3 pt-8 grid md:grid-cols-2 gap-3">
            {[{ img: IMG.handover, t: "Warehouse to shop", d: "Assign each order to a delivery executive in one click.", c: <GlassCard icon={Truck} title="12 orders out for delivery" sub="Tiruppur North · 2 executives" /> }, { img: IMG.heroDelivery, t: "On-time, rewarded", d: "Delivered within 48 hours? The incentive is added automatically.", c: <GlassCard icon={Award} title="On-time bonus unlocked" sub="All deliveries within 48 hrs" value="₹1,000" /> }].map((x, i) => (
              <Reveal key={x.t} delay={i * 150} scale>
                <div className="relative rounded-[26px] overflow-hidden h-[460px] lp-img-zoom">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={x.img} alt={x.t} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  <div className="absolute left-6 right-6 top-6">{x.c}</div>
                  <div className="absolute left-6 bottom-6 right-6 text-white"><div className="text-2xl md:text-4xl font-semibold uppercase tracking-tight">{x.t}</div><div className="text-white/80 mt-2">{x.d}</div></div>
                </div>
              </Reveal>
            ))}
          </section>

          {/* Incentives */}
          <section className="px-6 md:px-12 py-20 grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <Reveal><div className="text-sm font-medium text-brand">Targets & incentives</div><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase mt-3 leading-[1]"><Words text="No more month-end" /><br /><Words text="Excel fights" start={300} fadeFrom={1} light /></h2></Reveal>
              <Reveal delay={150}><p className="text-ink-soft mt-4 max-w-lg">Set your incentive policy once. Pluto calculates every payout daily, shows a clear breakdown to each person, and splits it the way you pay – for example 50 / 25 / 25.</p></Reveal>
              <div className="grid grid-cols-2 gap-2 mt-6">
                {["Product / brand %", "Target bonus", "10-day slabs", "Above-target %", "Collection %", "Attendance", "On-time delivery", "Manual awards"].map((t, i) => <Reveal key={t} delay={i * 60}><div className="rounded-full bg-[#F1F2F4] px-4 h-10 flex items-center gap-2 text-sm"><Check size={14} className="text-brand" />{t}</div></Reveal>)}
              </div>
            </div>
            <Reveal scale><div className="rounded-[28px] bg-gradient-to-br from-[#0E2A6B] via-[#123C9C] to-[#1E6BFF] p-6 md:p-10"><IncentiveVisual /></div></Reveal>
          </section>

          {/* How it works */}
          <section id="how" className="bg-[#F1F2F4] mx-3 rounded-[26px] px-6 md:px-12 py-16">
            <Reveal><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="From beat to" /><br /><Words text="payout, automatically" start={240} fadeFrom={1} light /></h2></Reveal>
            <div className="relative mt-10 grid md:grid-cols-5 gap-3">
              <div className="hidden md:block absolute left-0 right-0 top-[26px] h-[2px] bg-[#DCDFE5] overflow-hidden"><div className="h-full w-1/3 bg-gradient-to-r from-transparent via-brand to-transparent" style={{ animation: "lp-line 3.5s linear infinite" }} /></div>
              {steps.map(([t, d], i) => (
                <Reveal key={t} delay={i * 140} className="relative">
                  <span className={`relative z-10 h-[54px] w-[54px] rounded-full flex items-center justify-center text-lg font-semibold ring-8 ring-[#F1F2F4] ${i === 4 ? "bg-brand text-white" : "bg-ink text-white"}`}>{i + 1}</span>
                  <div className="font-medium mt-4">{t}</div>
                  <div className="text-sm text-ink-soft mt-1 pr-4">{d}</div>
                </Reveal>
              ))}
            </div>
            <style>{`@keyframes lp-line { from { transform: translateX(-100%) } to { transform: translateX(300%) } }`}</style>
          </section>

          {/* Industries */}
          <section id="industries" className="px-6 md:px-12 py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <Reveal><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="Made for businesses" /><br /><Words text="that sell to shops" start={300} fadeFrom={3} light /></h2></Reveal>
              <Reveal delay={150}><p className="text-ink-soft max-w-sm">Small teams of 5 or large teams of 200+ – the same app, with the plan that fits.</p></Reveal>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-10">
              {industries.map((x, i) => (
                <Reveal key={x.title} delay={i * 120}>
                  <div className="group relative rounded-[24px] overflow-hidden h-[420px] lp-img-zoom">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={x.img} alt={x.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <span className="absolute left-5 top-5 h-11 w-11 rounded-full lp-glass text-white flex items-center justify-center"><x.icon size={18} /></span>
                    <div className="absolute left-5 right-5 bottom-5 text-white">
                      <div className="text-xl font-semibold">{x.title}</div>
                      <div className="text-sm text-white/80 mt-1 max-h-0 opacity-0 group-hover:max-h-24 group-hover:opacity-100 transition-all duration-500 overflow-hidden">{x.text}</div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* Roles */}
          <section id="roles" className="mx-3 rounded-[26px] bg-ink text-white overflow-hidden grid lg:grid-cols-2 relative">
            <div className="relative min-h-[360px] lg:min-h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={IMG.owner} alt="Business owner" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-ink" />
            </div>
            <div className="px-6 md:px-12 py-16 relative">
              <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand/40 blur-3xl lp-float" />
              <Reveal className="relative"><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="The right screen" /><br /><Words text="for every role" start={240} fadeFrom={2} /></h2>
                <p className="text-white/70 mt-3 max-w-xl">Office staff get the full dashboard. Field staff get a fast mobile app that works even without internet.</p></Reveal>
              <div className="relative grid sm:grid-cols-2 gap-3 mt-8">
                {roles.map(([r, d], i) => (
                  <Reveal key={r} delay={i * 110}>
                    <div className={`rounded-[22px] p-5 h-full lp-card-hover ${i === 0 ? "bg-brand" : "bg-white/[.07] ring-1 ring-white/10"}`}>
                      <div className="font-medium flex items-center justify-between">{r}<ArrowUpRight size={16} className="opacity-60" /></div>
                      <div className="text-sm mt-1 text-white/70">{d}</div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* Comparison */}
          <section className="px-6 md:px-12 py-20">
            <Reveal><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="Why teams switch" /><br /><Words text="to Pluto" start={240} fadeFrom={1} light /></h2></Reveal>
            <Reveal delay={150} className="mt-10">
              <div className="overflow-x-auto rounded-[24px] ring-1 ring-[#E6E8EC]">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="text-left"><th className="p-5 font-medium text-ink-soft">What you need</th><th className="p-5 font-medium">Excel + WhatsApp</th><th className="p-5 font-medium">Generic CRM</th><th className="p-5 font-semibold bg-ink text-white rounded-tr-[24px]">Pluto CRM</th></tr></thead>
                  <tbody>
                    {compare.map(([k, a, b, c]) => (
                      <tr key={k} className="border-t border-[#EEF0F3]">
                        <td className="p-5 font-medium">{k}</td>
                        {[a, b].map((v, j) => <td key={j} className="p-5 text-ink-soft">{v === "no" ? <X size={16} className="text-[#E11D48]" /> : v === "yes" ? <Check size={16} className="text-[#178A4C]" /> : v}</td>)}
                        <td className="p-5 bg-[#0F1115] text-white">{c === "yes" ? <span className="inline-flex items-center gap-1.5"><Check size={16} className="text-[#4ADE80]" /> Included</span> : c}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Reveal>
          </section>

          {/* Plans */}
          <section id="plans" className="bg-[#F1F2F4] mx-3 rounded-[26px] px-6 md:px-12 py-16">
            <Reveal><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="Pay once." /><br /><Words text="Use it for your business" start={160} fadeFrom={3} light /></h2></Reveal>
            <Reveal delay={120}><p className="text-ink-soft mt-3">One-time licence with setup. Tell us your team size and we’ll send a quote.</p></Reveal>
            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3 mt-10">
              {(Object.keys(PLANS) as PlanId[]).map((p, i) => (
                <Reveal key={p} delay={i * 110} scale>
                  <div className={`rounded-[22px] p-5 flex flex-col h-full lp-card-hover ${p === "PRO" ? "bg-ink text-white" : "bg-white"}`}>
                    <div className="flex items-center justify-between"><span className="text-xl font-semibold">{PLANS[p].name}</span>{p === "PRO" && <span className="text-[11px] rounded-full bg-brand px-2 py-0.5 lp-shine">Popular</span>}</div>
                    <div className={`text-sm mt-1 ${p === "PRO" ? "text-white/70" : "text-ink-soft"}`}>{PLANS[p].users}</div>
                    <ul className="mt-4 space-y-1.5 text-sm flex-1">{PLANS[p].features.map((f) => <li key={f} className="flex gap-1.5"><Check size={14} className="mt-0.5 shrink-0 text-brand" />{FEATURES[f]}</li>)}</ul>
                    <a href={contactHref} className={`${p === "PRO" ? "pill-primary" : "pill-ghost"} justify-center mt-5`}>Get a quote</a>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* FAQ */}
          <section id="faq" className="px-6 md:px-12 py-20 grid lg:grid-cols-[1fr_1.4fr] gap-10">
            <Reveal><h2 className="text-3xl md:text-5xl font-semibold tracking-tight uppercase"><Words text="Questions," /><br /><Words text="answered" start={160} fadeFrom={0} light /></h2><p className="text-ink-soft mt-4 max-w-sm">Anything else? Message us on WhatsApp and we’ll show you on a call.</p></Reveal>
            <div className="space-y-2">
              {faqs.map(([q, a], i) => (
                <Reveal key={q} delay={i * 70}>
                  <details className="lp-faq group rounded-[20px] bg-[#F4F5F7] px-5 py-4 open:bg-ink open:text-white transition-colors">
                    <summary className="flex items-center justify-between gap-4 font-medium">{q}<span className="lp-plus h-8 w-8 shrink-0 rounded-full bg-white text-ink flex items-center justify-center"><Plus size={16} /></span></summary>
                    <p className="mt-3 text-sm text-white/75">{a}</p>
                  </details>
                </Reveal>
              ))}
            </div>
          </section>

          {/* Contact CTA with photo */}
          <section id="contact" className="px-3 pb-3">
            <Reveal scale>
              <div className="relative overflow-hidden rounded-[26px] text-white min-h-[460px] flex items-end">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={IMG.elder} alt="Smiling shop owner" loading="lazy" className="absolute inset-0 h-full w-full object-cover lp-kb" style={{ objectPosition: "center 35%" }} />
                <div className="absolute inset-0 bg-gradient-to-r from-[#06122e]/95 via-[#0b1f55]/70 to-[#1E6BFF]/20" />
                <div className="relative w-full p-8 md:p-14 grid md:grid-cols-[1fr_auto] gap-8 items-end">
                  <div>
                    <div className="text-white/70 text-sm">Let’s talk</div>
                    <div className="text-3xl md:text-6xl font-semibold uppercase tracking-tight leading-[1] mt-3"><Words text="See Pluto with" /><br /><Words text="your own data" start={240} fadeFrom={2} /></div>
                    <div className="text-white/80 mt-4 max-w-lg">We set it up, import your Excel, and train your team – in Tamil or English.</div>
                    <div className="flex flex-wrap gap-4 mt-5 text-sm">
                      {phone && <a href={`tel:${phone}`} className="flex items-center gap-2"><Phone size={16} /> {process.env.CONTACT_PHONE}</a>}
                      {email && <a href={`mailto:${email}`} className="flex items-center gap-2"><MessageCircle size={16} /> {email}</a>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <a href={contactHref} className="group inline-flex items-center gap-2 rounded-full bg-white text-ink h-12 px-6 font-medium">Book a demo <span className="h-7 w-7 rounded-full bg-ink text-white flex items-center justify-center transition-transform group-hover:rotate-45"><ArrowUpRight size={15} /></span></a>
                    <Link href="/login" className="inline-flex items-center rounded-full lp-glass h-12 px-6 font-medium hover:bg-white/25 transition">Log in</Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>

          <footer className="px-6 md:px-12 pt-10 pb-8">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
              <div><div className="flex items-center gap-2"><Logo size={26} /><span className="text-lg font-semibold">Pluto</span></div><p className="text-ink-soft mt-3">Office and field sales CRM for Indian distributors and FMCG teams.</p></div>
              <div><div className="font-medium mb-3">Product</div><div className="space-y-2 text-ink-soft">{[["#field", "Salesman app"], ["#features", "Features"], ["#how", "How it works"], ["#plans", "Plans"]].map(([h, l]) => <a key={h} href={h} className="block hover:text-ink">{l}</a>)}</div></div>
              <div><div className="font-medium mb-3">For</div><div className="space-y-2 text-ink-soft">{industries.map((x) => <a key={x.title} href="#industries" className="block hover:text-ink">{x.title}</a>)}</div></div>
              <div><div className="font-medium mb-3">Get started</div><div className="space-y-2 text-ink-soft"><a href={contactHref} className="block hover:text-ink">Book a demo</a><Link href="/login" className="block hover:text-ink">Customer login</Link><a href="#faq" className="block hover:text-ink">FAQ</a></div></div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-mute mt-10 pt-6 border-t border-[#EEF0F3]">
              <span>© {new Date().getFullYear()} Pluto CRM</span><span className="flex items-center gap-1"><IndianRupee size={12} /> Made in India</span><span>Photos: Unsplash</span><span className="ml-auto">Accounts are created by your Pluto provider – there is no public sign-up.</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
