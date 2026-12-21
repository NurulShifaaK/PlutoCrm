import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const demo = process.env.SEED_DEMO !== "false";
  return (
    <div className="min-h-screen p-3">
      <div className="grid lg:grid-cols-2 min-h-[calc(100vh-24px)] rounded-[28px] bg-white overflow-hidden">
        <div className="flex flex-col justify-center px-8 sm:px-16 py-12">
          <a href="/" className="flex items-center gap-2 mb-12"><Logo /><span className="text-xl font-semibold">Pluto</span></a>
          <h1 className="text-4xl font-semibold tracking-tight leading-tight">Welcome back</h1>
          <p className="text-ink-soft mt-2 mb-8">Sign in to your field-first CRM.</p>
          <LoginForm demo={demo} />
          {demo && <div className="mt-8 rounded-2xl bg-[#F4F5F7] p-4 text-xs text-ink-soft leading-relaxed">
            <b className="text-ink">Demo logins</b> (password <code>pluto123</code>)<br />
            Admin: admin@pluto.app · Manager: manager@pluto.app · Salesman: rep1@pluto.app
          </div>}
        </div>
        <div className="hidden lg:flex relative bg-[#F1F2F4] m-3 rounded-[24px] p-10 flex-col justify-end overflow-hidden">
          <div className="absolute top-10 right-10 left-10 grid grid-cols-2 gap-4">
            <div className="card"><div className="text-sm text-ink-soft">Today’s Sales</div><div className="text-3xl font-semibold mt-2">₹1,84,250</div><div className="text-xs text-[#178A4C] mt-1">+18% vs last week</div></div>
            <div className="card-dark"><div className="text-sm text-white/70">Beat coverage</div><div className="text-3xl font-semibold mt-2">86%</div><div className="text-xs text-white/60 mt-1">142 of 165 shops</div></div>
            <div className="col-span-2 card flex items-end gap-3 h-44">
              {[50, 30, 85, 60, 95, 70, 40].map((h, i) => <div key={i} className={`flex-1 rounded-2xl ${["stripe-dark", "stripe-navy", "stripe-blue", "stripe-sky"][i % 4]}`} style={{ height: `${h}%` }} />)}
            </div>
          </div>
          <div className="relative">
            <div className="text-3xl font-semibold leading-tight">Office + field sales.<br />One simple app.</div>
            <div className="text-ink-soft mt-2">Beats, GPS check-ins, orders, invoices, WhatsApp and AI calls.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
