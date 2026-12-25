"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, Receipt, Settings } from "lucide-react";

const items = [
  { href: "/platform", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/platform/businesses", label: "Businesses", icon: Building2 },
  { href: "/platform/invoices", label: "Receipts", icon: Receipt },
  { href: "/platform/settings", label: "My details", icon: Settings },
];
export function PlatformNav() {
  const path = usePathname();
  return (
    <nav className="flex flex-wrap gap-1.5">
      {items.map((i) => {
        const on = i.exact ? path === i.href : path.startsWith(i.href);
        return <Link key={i.href} href={i.href} className={`inline-flex items-center gap-1.5 rounded-full h-10 px-4 text-sm font-medium transition ${on ? "bg-ink text-white" : "bg-white hover:bg-white/70"}`}><i.icon size={15} />{i.label}</Link>;
      })}
    </nav>
  );
}
