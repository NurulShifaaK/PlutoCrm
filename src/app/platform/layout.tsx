import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { backToPlatform } from "./actions";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const { user, impersonating } = await requireSuperAdmin();
  return (
    <div className="p-3 min-h-screen">
      <div className="rounded-[28px] bg-[#F1F2F4] min-h-[calc(100vh-24px)]">
        <header className="flex flex-wrap items-center gap-3 px-6 pt-5 pb-3">
          <Link href="/platform" className="flex items-center gap-2 mr-4"><Logo /><span className="text-lg font-semibold">Pluto Platform</span></Link>
          <Link href="/platform" className="pill-soft h-10">Businesses</Link>
          <Link href="/platform/invoices" className="pill-soft h-10">Invoices & receipts</Link>
          <div className="ml-auto flex items-center gap-2">
            {impersonating ? <form action={backToPlatform}><button className="pill-ghost">Back to my CRM</button></form> : <Link href="/" className="pill-ghost">My CRM</Link>}
            <span className="text-sm text-ink-soft hidden sm:inline">{user.email}</span>
            <form action="/api/auth/logout" method="post"><button className="pill-dark">Log out</button></form>
          </div>
        </header>
        <div className="px-6 pb-10">{children}</div>
      </div>
    </div>
  );
}
