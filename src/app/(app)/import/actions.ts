"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { adminActor, str } from "@/lib/actor";
import { audit } from "@/lib/audit";
import { parseSheet, pick, TEMPLATES } from "@/lib/sheets";

type Result = { ok: boolean; msg: string; errors?: string[] } | null;
const yes = (v: string) => /^(y|yes|true|1)$/i.test(v);
const isExample = (kind: string, r: Record<string, string>) => {
  const cols = TEMPLATES[kind]?.columns.filter((c) => c.example !== "") ?? [];
  return cols.length > 0 && cols.every((c) => (r[c.header.toLowerCase()] ?? "") === String(c.example));
};
const digits = (p: string) => p.replace(/\D/g, "").slice(-10);

export async function importData(_: Result, f: FormData): Promise<Result> {
  const a = await adminActor();
  const kind = str(f, "kind") ?? "customers";
  let rows: Record<string, string>[];
  try { rows = await parseSheet(f.get("file") as File | null, str(f, "csv")); }
  catch { return { ok: false, msg: "Could not read the file. Use the .xlsx template or a .csv file." }; }
  rows = rows.filter((r) => !isExample(kind, r));
  if (!rows.length) return { ok: false, msg: "No rows found. Check the file has a header row and at least one filled row." };
  let created = 0, updated = 0;
  const errors: string[] = [];

  if (kind === "customers") {
    const existing = await db.query.customers.findMany({ where: eq(t.customers.companyId, a.companyId) });
    const users = await db.query.users.findMany({ where: eq(t.users.companyId, a.companyId) });
    for (const [i, r] of rows.entries()) {
      const name = pick(r, "name *", "name", "account name", "company", "ledger name", "customer name");
      if (!name) { errors.push(`Row ${i + 2}: name is empty`); continue; }
      const phone = pick(r, "phone", "mobile", "phone number", "mobile number");
      const typeRaw = pick(r, "type").toUpperCase();
      const sales = pick(r, "salesman email", "salesman", "owner").toLowerCase();
      const owner = sales ? users.find((u) => u.email === sales || u.name.toLowerCase() === sales) : undefined;
      if (sales && !owner) errors.push(`Row ${i + 2}: salesman "${sales}" not found – left unassigned`);
      const lat = Number(pick(r, "latitude", "lat")) || null, lng = Number(pick(r, "longitude", "lng")) || null;
      const credit = Number(pick(r, "credit limit").replace(/[,₹]/g, "")) || null;
      const v = {
        name, contactName: pick(r, "contact person", "contact", "contact name", "full name") || null, phone: phone || null,
        email: pick(r, "email", "email address") || null, gstin: pick(r, "gstin", "gst number", "gstin/uin") || null,
        address: pick(r, "address", "billing street", "mailing street") || null, city: pick(r, "area / city", "city", "area", "billing city", "mailing city") || null,
        type: (["RETAILER", "DISTRIBUTOR", "BUSINESS"].includes(typeRaw) ? typeRaw : null) as "RETAILER" | null,
        lat, lng, creditLimit: credit, ownerId: owner?.id ?? null,
      };
      const match = (phone && existing.find((c) => c.phone && digits(c.phone) === digits(phone))) || existing.find((c) => c.name.toLowerCase() === name.toLowerCase());
      // Only overwrite fields that are filled in the sheet
      const filled = Object.fromEntries(Object.entries(v).filter(([, x]) => x != null && x !== ""));
      if (match) { await db.update(t.customers).set(filled).where(eq(t.customers.id, match.id)); updated++; }
      else { const [c] = await db.insert(t.customers).values({ companyId: a.companyId, ...filled, name, type: v.type ?? "RETAILER" }).returning(); existing.push(c); created++; }
    }
  } else if (kind === "products") {
    for (const [i, r] of rows.entries()) {
      const sku = pick(r, "sku *", "sku", "product code", "item code", "code");
      const name = pick(r, "name *", "name", "product name", "item name", "stock item");
      if (!sku && !name) continue;
      const priceRaw = pick(r, "price (before gst) *", "price", "unit price", "rate", "selling price").replace(/[,₹]/g, "");
      const gstRaw = pick(r, "gst %", "gst", "gst rate", "tax", "gst %").replace("%", "");
      const stockRaw = pick(r, "stock", "qty", "quantity", "closing balance").replace(/,/g, "");
      const v: Record<string, unknown> = {
        name: name || undefined, brand: pick(r, "brand") || undefined, category: pick(r, "category", "group", "stock group") || undefined,
        price: priceRaw ? Number(priceRaw) : undefined, gstRate: gstRaw ? Number(gstRaw) : undefined,
        stock: stockRaw ? Math.round(Number(stockRaw)) : undefined, unit: pick(r, "unit", "uom") || undefined,
        mustSell: pick(r, "must sell (y/n)", "must sell") ? yes(pick(r, "must sell (y/n)", "must sell")) : undefined,
        active: pick(r, "active (y/n)", "active") ? yes(pick(r, "active (y/n)", "active")) : undefined,
      };
      Object.keys(v).forEach((k) => (v[k] === undefined || (typeof v[k] === "number" && isNaN(v[k] as number))) && delete v[k]);
      const match = sku ? await db.query.products.findFirst({ where: and(eq(t.products.companyId, a.companyId), eq(t.products.sku, sku)) }) : undefined;
      if (match) { await db.update(t.products).set(v).where(eq(t.products.id, match.id)); updated++; }
      else {
        if (!name || v.price == null) { errors.push(`Row ${i + 2}: new product needs Name and Price`); continue; }
        await db.insert(t.products).values({ companyId: a.companyId, sku: sku || `P-${Date.now()}-${i}`, name, price: v.price as number, ...v } as typeof t.products.$inferInsert);
        created++;
      }
    }
  } else if (kind === "leads") {
    const vals = rows.map((r) => ({
      companyId: a.companyId, name: pick(r, "contact name *", "name", "full name", "last name", "contact name"), businessName: pick(r, "business name", "company", "business") || null,
      phone: pick(r, "phone", "mobile") || null, email: pick(r, "email") || null, city: pick(r, "city") || null,
      source: pick(r, "source", "lead source") || "Import", value: Number(pick(r, "expected value", "value").replace(/[,₹]/g, "")) || 0, ownerId: a.userId,
    })).filter((v) => v.name);
    if (vals.length) await db.insert(t.leads).values(vals);
    created = vals.length;
  }
  await audit(a.companyId, a.userId, "import", kind, undefined, { created, updated, errors: errors.length });
  revalidatePath("/", "layout");
  return { ok: true, msg: `${kind}: ${created} added, ${updated} updated.`, errors: errors.slice(0, 20) };
}
