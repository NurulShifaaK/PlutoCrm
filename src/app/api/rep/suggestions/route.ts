import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { suggestionsForCustomer } from "@/lib/insights";
import { hasFeature, type PlanId } from "@/lib/plans";
export async function GET(req: Request) {
  const cur = await apiUser();
  if (!cur) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("customerId");
  if (!id || !hasFeature(cur.company.plan as PlanId, "ai")) return NextResponse.json({ suggestions: [] });
  return NextResponse.json({ suggestions: await suggestionsForCustomer(cur.company.id, id) });
}
