import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { buildTemplate, TEMPLATES } from "@/lib/sheets";

export async function GET(_: Request, { params }: { params: Promise<{ kind: string }> }) {
  const cur = await apiUser();
  if (!cur || cur.user.role !== "ADMIN") return NextResponse.json({ error: "Admins only" }, { status: 401 });
  const { kind } = await params;
  if (!TEMPLATES[kind]) return NextResponse.json({ error: "unknown template" }, { status: 404 });
  const buf = await buildTemplate(kind);
  return new NextResponse(buf, { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": `attachment; filename="pluto-${kind}-template.xlsx"`,
  } });
}
