"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  LayoutGrid, Users, Store, Building2, ShoppingBag, FileText, Package, Route, MapPin, Map, Target,
  Workflow, MessageCircle, ListChecks, BarChart3, Upload, Settings, Lock, ArrowUpRight, Smartphone, ChevronDown,
} from "lucide-react";
import { Logo } from "./Logo";

type Item = { href: string; label: string; icon: React.ElementType; locked?: boolean };

export function Sidebar({ firstName, locked, plan, superAdmin, isAdmin }: { firstName: string; locked: string[]; plan: string; superAdmin?: boolean; isAdmin?: boolean }) {
  const path = usePathname();
  const L = (href: string) => locked.includes(href);
  const sections: { title: string; items: Item[] }[] = [
    { title: "Home", items: [
      { href: "/", label: "Overview", icon: LayoutGrid },
      { href: "/leads", label: "Leads", icon: Users },
      { href: "/customers", label: "Customers", icon: Store },
      { href: "/orders", label: "Orders", icon: ShoppingBag },
      { href: "/invoices", label: "Invoices", icon: FileText },
      { href: "/products", label: "Products", icon: Package },
    ] },
    { title: "Field", items: [
      { href: "/field/beats", label: "Beats & Routes", icon: Route, locked: L("/field/beats") },
      { href: "/field/visits", label: "Visits", icon: MapPin },
      { href: "/field/map", label: "Live Map", icon: Map, locked: L("/field/map") },
      { href: "/targets", label: "Targets & Incentives", icon: Target, locked: L("/targets") },
    ] },
    { title: "Automate", items: [
      { href: "/automation", label: "Workflows", icon: Workflow },
      { href: "/messages", label: "WhatsApp & Calls", icon: MessageCircle },
      { href: "/tasks", label: "Tasks", icon: ListChecks },
    ] },
    { title: "Insights", items: [
      { href: "/reports", label: "Reports", icon: BarChart3 },
      ...(isAdmin ? [{ href: "/import", label: "Import Excel", icon: Upload }] : []),
      { href: "/settings", label: "Settings", icon: Settings },
      ...(superAdmin ? [{ href: "/platform", label: "Platform admin", icon: Building2 }] : []),
    ] },
  ];
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <aside className="hidden lg:flex w-[250px] shrink-0 flex-col bg-white rounded-l-[28px] px-5 py-6 sticky top-0 h-[calc(100vh-24px)] overflow-y-auto">
      <Link href="/" className="flex items-center gap-2 mb-7">
        <Logo />
        <span className="text-[19px] font-semibold tracking-tight">Pluto</span>
      </Link>
      <div className="mb-6">
        <div className="text-[28px] leading-[1.1] font-semibold tracking-tight">Welcome<br />Back, {firstName}!</div>
        <div className="text-xs text-ink-mute mt-1.5">Here’s your sales summary</div>
      </div>
      <nav className="flex-1 space-y-5">
        {sections.map((s) => (
          <div key={s.title}>
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-ink-mute mb-2 px-1">{s.title}</div>
            <ul className="space-y-0.5">
              {s.items.map((i) => {
                const active = isActive(i.href);
                const Icon = i.icon;
                return (
                  <li key={i.href}>
                    <Link href={i.locked ? `/upgrade?from=${i.href}` : i.href}
                      className={clsx("flex items-center gap-3 rounded-full px-3.5 h-10 text-[13.5px] transition",
                        active ? "bg-ink text-white" : "text-ink hover:bg-[#F2F3F5]")}>
                      <Icon size={17} strokeWidth={1.8} />
                      <span className="flex-1">{i.label}</span>
                      {i.locked && <Lock size={13} className="text-ink-mute" />}
                      {active && i.href === "/" && <ChevronDown size={15} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      {plan === "BASIC" || plan === "PRO" ? (
        <Link href="/upgrade?feature=ai" className="mt-6 block rounded-[22px] bg-brand p-4 text-white relative overflow-hidden">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
          <div className="text-[19px] font-semibold leading-tight">Unlock<br />Pro Max</div>
          <div className="text-[11px] text-white/70 mt-1">AI calls, AI routes, distributors</div>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-3 h-8 text-xs">See plans <ArrowUpRight size={13} /></span>
        </Link>
      ) : (
        <Link href="/rep" className="mt-6 block rounded-[22px] bg-brand p-4 text-white relative overflow-hidden">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
          <Smartphone size={20} />
          <div className="text-[18px] font-semibold leading-tight mt-2">Salesman App</div>
          <div className="text-[11px] text-white/70 mt-1">Offline beats, GPS check-in, orders</div>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-3 h-8 text-xs">Open app <ArrowUpRight size={13} /></span>
        </Link>
      )}
    </aside>
  );
}
