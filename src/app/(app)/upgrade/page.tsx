import Link from "next/link";
import { Lock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { FEATURES, PLANS, requiredPlan, type Feature } from "@/lib/plans";
const PATHS: Record<string, Feature> = { "/field/beats": "beats", "/field/map": "liveMap", "/targets": "targets" };
export default async function Upgrade({ searchParams }: { searchParams: Promise<{ feature?: string; from?: string }> }) {
  const { company } = await requireUser();
  const sp = await searchParams;
  const f = (sp.feature as Feature) ?? PATHS[sp.from ?? ""] ?? "ai";
  const need = requiredPlan(f);
  return (
    <div className="card max-w-xl mx-auto mt-10 text-center py-12">
      <span className="mx-auto h-14 w-14 rounded-full bg-brand-soft text-brand flex items-center justify-center"><Lock size={22} /></span>
      <h1 className="text-2xl font-semibold mt-4">{FEATURES[f]}</h1>
      <p className="text-ink-soft mt-2">This feature is part of the <b>{PLANS[need].name}</b> plan. You’re on <b>{PLANS[company.plan].name}</b>.</p>
      <p className="text-sm text-ink-mute mt-2">Contact your Pluto provider to upgrade.</p>
      <Link href="/settings#plan" className="pill-primary mt-6">See my plan</Link>
    </div>
  );
}
