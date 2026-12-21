import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { apiUser } from "@/lib/auth";
import { computePayouts } from "@/lib/incentives";
import { monthIST } from "@/lib/format";

const esc = (v: unknown) => { const s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (rows: unknown[][]) => rows.map((r) => r.map(esc).join(",")).join("\n");

export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const cur = await apiUser();
  if (!cur || cur.user.role === "REP") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const C = cur.company.id;
  const { kind } = await params;
  let body = "";
  if (kind === "orders") {
    const list = await db.query.orders.findMany({ where: eq(t.orders.companyId, C), with: { customer: true, rep: true }, orderBy: [desc(t.orders.createdAt)] });
    body = csv([["Order", "Date", "Customer", "City", "Salesman", "Source", "Status", "Subtotal", "GST", "Total"], ...list.map((o) => [o.number, o.createdAt, o.customer.name, o.customer.city, o.rep?.name ?? "Office", o.source, o.status, o.subtotal, o.tax, o.total])]);
  } else if (kind === "invoices") {
    const list = await db.query.invoices.findMany({ where: eq(t.invoices.companyId, C), with: { customer: true }, orderBy: [desc(t.invoices.issueDate)] });
    body = csv([["Invoice", "Issued", "Due", "Customer", "GSTIN", "Taxable", "GST", "Total", "Paid", "Balance", "Status"], ...list.map((i) => [i.number, i.issueDate, i.dueDate, i.customer.name, i.customer.gstin, i.subtotal, i.tax, i.total, i.paid, i.total - i.paid, i.status])]);
  } else if (kind === "customers") {
    const list = await db.query.customers.findMany({ where: eq(t.customers.companyId, C) });
    body = csv([["name", "type", "contact", "phone", "email", "gstin", "address", "city", "lat", "lng", "credit_limit", "last_order"], ...list.map((c) => [c.name, c.type, c.contactName, c.phone, c.email, c.gstin, c.address, c.city, c.lat, c.lng, c.creditLimit, c.lastOrderAt])]);
  } else if (kind === "incentives") {
    const month = new URL(req.url).searchParams.get("month") ?? monthIST();
    const payouts = await computePayouts(C, month);
    const rows: unknown[][] = [["Month", "Employee", "Designation", "Incentive", "Earned", "Calculation"]];
    for (const p of payouts) {
      for (const l of p.lines) rows.push([month, p.user.name, p.user.designation, l.name, Math.round(l.earned), l.basis]);
      if (p.lines.length) rows.push([month, p.user.name, p.user.designation, "TOTAL", Math.round(p.total), ""]);
    }
    body = csv(rows);
  } else if (kind === "products") {
    const list = await db.query.products.findMany({ where: eq(t.products.companyId, C) });
    body = csv([["sku", "name", "brand", "category", "price", "gst", "stock", "unit"], ...list.map((p) => [p.sku, p.name, p.brand, p.category, p.price, p.gstRate, p.stock, p.unit])]);
  } else return NextResponse.json({ error: "unknown export" }, { status: 404 });
  return new NextResponse("﻿" + body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pluto-${kind}-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
