"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Bell, Settings, LogOut, Menu } from "lucide-react";
import { useState } from "react";

const tabs = [
  { href: "/", label: "Dashboard", match: (p: string) => p === "/" },
  { href: "/orders", label: "Sales", match: (p: string) => ["/orders", "/invoices", "/customers", "/leads", "/products"].some((x) => p.startsWith(x)) },
  { href: "/field/visits", label: "Field", match: (p: string) => p.startsWith("/field") || p.startsWith("/targets") },
  { href: "/automation", label: "Automation", match: (p: string) => ["/automation", "/messages", "/tasks"].some((x) => p.startsWith(x)) },
  { href: "/reports", label: "Reports", match: (p: string) => p.startsWith("/reports") },
];

const mobileLinks = [
  ["/", "Overview"], ["/leads", "Leads"], ["/customers", "Customers"], ["/orders", "Orders"], ["/invoices", "Invoices"], ["/products", "Products"],
  ["/field/beats", "Beats"], ["/field/visits", "Visits"], ["/field/map", "Live Map"], ["/targets", "Targets & Incentives"], ["/automation", "Workflows"],
  ["/messages", "WhatsApp & Calls"], ["/tasks", "Tasks"], ["/reports", "Reports"], ["/import", "Import"], ["/settings", "Settings"],
];

export function TopBar({ name, email, openTasks }: { name: string; email: string; openTasks: number }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="flex items-center gap-3 px-6 pt-5 pb-3">
      <button className="icon-btn lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu"><Menu size={18} /></button>
      <nav className="hidden md:flex items-center gap-1.5">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} className={clsx("pill h-10", t.match(path) ? "bg-brand text-white" : "bg-[#EDEEF0] text-ink-soft hover:bg-[#e2e4e7]")}>{t.label}</Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <Link href="/settings" className="icon-btn" aria-label="Settings"><Settings size={17} /></Link>
        <Link href="/tasks" className="icon-btn relative" aria-label="Tasks">
          <Bell size={17} />
          {openTasks > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-brand text-white text-[10px] font-semibold flex items-center justify-center px-1">{openTasks}</span>}
        </Link>
        <div className="flex items-center gap-2.5 pl-1">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white text-sm font-semibold">{name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
          <div className="hidden sm:block leading-tight">
            <div className="text-sm font-semibold">{name}</div>
            <div className="text-[11px] text-ink-mute">{email}</div>
          </div>
          <form action="/api/auth/logout" method="post">
            <button className="icon-btn h-9 w-9 ml-1" aria-label="Log out" title="Log out"><LogOut size={15} /></button>
          </form>
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/30 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute left-3 top-3 bottom-3 w-64 rounded-3xl bg-white p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {mobileLinks.map(([h, l]) => (
              <Link key={h} href={h} onClick={() => setOpen(false)} className={clsx("block rounded-full px-4 py-2.5 text-sm", path === h ? "bg-ink text-white" : "hover:bg-gray-100")}>{l}</Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
