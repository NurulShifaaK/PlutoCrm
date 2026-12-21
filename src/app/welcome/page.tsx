import Link from "next/link";
import { ArrowUpRight, Check, MapPin, Route, ShieldCheck, MessageCircle, Phone, FileText, Users, Sparkles, Upload, BarChart3, Truck, WifiOff, Award } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PLANS, FEATURES, type PlanId } from "@/lib/plans";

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

export default function Welcome() {
  const phone = process.env.CONTACT_PHONE?.replace(/\D/g, "");
  const email = process.env.CONTACT_EMAIL;
  const contactHref = phone ? `https://wa.me/${phone.length === 10 ? "91" + phone : phone}?text=${encodeURIComponent("Hi, I'd like a demo of Pluto CRM")}` : email ? `mailto:${email}?subject=Pluto%20CRM%20demo` : "#contact";
  return (
    <div className="min-h-screen p-3">
      <div className="rounded-[28px] bg-white overflow-hidden">
        {/* Nav */}
        <header className="flex items-center gap-3 px-6 md:px-10 py-5">
          <Link href="/" className="flex items-center gap-2"><Logo /><span className="text-xl font-semibold">Pluto</span></Link>
          <nav className="hidden md:flex items-center gap-1.5 ml-8">
            <a href="#features" className="pill-soft h-10">Features</a><a href="#roles" className="pill-soft h-10">Teams</a><a href="#plans" className="pill-soft h-10">Plans</a><a href="#contact" className="pill-soft h-10">Contact</a>
          </nav>
          <Link href="/login" className="pill-dark ml-auto">Log in <ArrowUpRight size={15} /></Link>
        </header>

        {/* Hero */}
        <section className="grid lg:grid-cols-2 gap-8 px-6 md:px-10 pt-6 pb-14 items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft text-brand px-3 py-1 text-xs font-semibold"><Sparkles size={13} /> Built for Indian distributors & FMCG teams</span>
            <h1 className="text-[44px] md:text-[56px] leading-[1.05] font-semibold tracking-tight mt-5">Office and field sales.<br /><span className="text-brand">One simple CRM.</span></h1>
            <p className="text-lg text-ink-soft mt-5 max-w-xl">Leads, orders, GST invoices, salesman beats with GPS check-in, delivery tracking, WhatsApp reminders and automatic incentives – all in Pluto.</p>
            <div className="flex flex-wrap gap-2 mt-8">
              <a href={contactHref} className="pill-primary h-12 px-6">Book a free demo <ArrowUpRight size={16} /></a>
              <Link href="/login" className="pill-ghost h-12 px-6">Customer login</Link>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-8 text-sm text-ink-soft">
              {["One-time licence", "Works offline", "Tamil-friendly support", "Your data in India"].map((x) => <span key={x} className="flex items-center gap-1.5"><Check size={15} className="text-brand" />{x}</span>)}
            </div>
          </div>
          <div className="rounded-[26px] bg-[#F1F2F4] p-5 md:p-7">
            <div className="grid grid-cols-2 gap-3">
              <div className="card"><div className="text-xs text-ink-soft">Today’s sales</div><div className="text-2xl font-semibold mt-1">₹1,84,250</div><div className="text-[11px] text-[#178A4C] mt-1">+18% vs last week</div></div>
              <div className="card-dark"><div className="text-xs text-white/70">Beat coverage</div><div className="text-2xl font-semibold mt-1">86%</div><div className="text-[11px] text-white/60 mt-1">142 of 165 shops</div></div>
              <div className="card col-span-2">
                <div className="flex items-center justify-between mb-3"><span className="text-sm font-medium">Sales by salesman</span><span className="pill-dark h-7 text-[11px]">7 days</span></div>
                <div className="flex items-end gap-3 h-36">
                  {[55, 32, 88, 62, 96, 70].map((h, i) => <div key={i} className={`flex-1 rounded-2xl ${["stripe-dark", "stripe-navy", "stripe-blue", "stripe-sky"][i % 4]}`} style={{ height: `${h}%` }} />)}
                </div>
              </div>
              <div className="card flex items-center gap-3"><MapPin className="text-brand" size={20} /><div><div className="text-sm font-medium">Checked in</div><div className="text-[11px] text-ink-mute">32 m from shop · 10:42</div></div></div>
              <div className="card flex items-center gap-3"><Award className="text-[#178A4C]" size={20} /><div><div className="text-sm font-medium">Incentive</div><div className="text-[11px] text-ink-mute">₹6,250 earned this month</div></div></div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="bg-[#F1F2F4] mx-3 rounded-[26px] px-6 md:px-10 py-14">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Everything your sales team needs</h2>
          <p className="text-ink-soft mt-2 max-w-2xl">Replace Excel sheets, paper order books and WhatsApp groups with one system your team will actually use.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-8">
            {features.map((f) => (
              <div key={f.title} className="card">
                <span className="h-10 w-10 rounded-full bg-brand-soft text-brand flex items-center justify-center"><f.icon size={18} /></span>
                <div className="font-medium mt-3">{f.title}</div>
                <div className="text-sm text-ink-soft mt-1">{f.text}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Roles */}
        <section id="roles" className="px-6 md:px-10 py-14 grid lg:grid-cols-2 gap-8 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">The right screen for every role</h2>
            <p className="text-ink-soft mt-2 max-w-xl">Office staff get the full dashboard. Field staff get a fast mobile app that works even without internet.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {roles.map(([r, d], i) => (
              <div key={r} className={i === 0 ? "card-dark" : "rounded-[22px] bg-[#F4F5F7] p-5"}>
                <div className="font-medium">{r}</div><div className={`text-sm mt-1 ${i === 0 ? "text-white/70" : "text-ink-soft"}`}>{d}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Plans */}
        <section id="plans" className="bg-[#F1F2F4] mx-3 rounded-[26px] px-6 md:px-10 py-14">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Pay once. Use it for your business.</h2>
          <p className="text-ink-soft mt-2">One-time licence with setup. Tell us your team size and we’ll send a quote.</p>
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3 mt-8">
            {(Object.keys(PLANS) as PlanId[]).map((p) => (
              <div key={p} className={`rounded-[22px] p-5 flex flex-col ${p === "PRO" ? "bg-ink text-white" : "bg-white"}`}>
                <div className="flex items-center justify-between"><span className="text-xl font-semibold">{PLANS[p].name}</span>{p === "PRO" && <span className="text-[11px] rounded-full bg-brand px-2 py-0.5">Popular</span>}</div>
                <div className={`text-sm mt-1 ${p === "PRO" ? "text-white/70" : "text-ink-soft"}`}>{PLANS[p].users}</div>
                <ul className="mt-4 space-y-1.5 text-sm flex-1">{PLANS[p].features.map((f) => <li key={f} className="flex gap-1.5"><Check size={14} className="mt-0.5 shrink-0 text-brand" />{FEATURES[f]}</li>)}</ul>
                <a href={contactHref} className={`${p === "PRO" ? "pill-primary" : "pill-ghost"} justify-center mt-5`}>Get a quote</a>
              </div>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="px-6 md:px-10 py-14">
          <div className="card-dark relative overflow-hidden p-8 md:p-10">
            <div className="absolute right-0 top-0 h-full w-1/2 opacity-60" style={{ background: "radial-gradient(60% 80% at 70% 30%, rgba(255,255,255,.18), transparent 70%)" }} />
            <div className="relative grid md:grid-cols-[1fr_auto] gap-6 items-center">
              <div>
                <div className="text-3xl font-semibold">See Pluto with your own data</div>
                <div className="text-white/70 mt-2">We set it up, import your Excel, and train your team.</div>
                <div className="flex flex-wrap gap-4 mt-5 text-sm">
                  {phone && <a href={`tel:${phone}`} className="flex items-center gap-2"><Phone size={16} /> {process.env.CONTACT_PHONE}</a>}
                  {email && <a href={`mailto:${email}`} className="flex items-center gap-2"><MessageCircle size={16} /> {email}</a>}
                </div>
              </div>
              <div className="flex gap-2"><a href={contactHref} className="pill-primary h-12 px-6">Book a demo</a><Link href="/login" className="pill h-12 px-6 bg-white text-ink">Log in</Link></div>
            </div>
          </div>
        </section>

        <footer className="px-6 md:px-10 pb-8 flex flex-wrap items-center gap-3 text-xs text-ink-mute">
          <Logo size={20} /><span>© {new Date().getFullYear()} Pluto CRM</span><span className="ml-auto">Accounts are created by your Pluto provider – there is no public sign-up.</span>
        </footer>
      </div>
    </div>
  );
}
