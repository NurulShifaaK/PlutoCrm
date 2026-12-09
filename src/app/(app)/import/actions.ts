"use server";
import { revalidatePath } from "next/cache";
import { db, t } from "@/db";
import { actor, str } from "@/lib/actor";
import { audit } from "@/lib/audit";

function parseCSV(text: string): Record<string, string>[] {
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { row.push(cur); cur = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  if (!head) return [];
  const keys = head.map((h) => h.trim().toLowerCase());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}
const pickKey = (r: Record<string, string>, ...names: string[]) => { for (const n of names) if (r[n]) return r[n]; return ""; };

export async function importData(_: unknown, f: FormData) {
  const a = await actor();
  const kind = str(f, "kind");
  const file = f.get("file") as File | null;
  const text = file && file.size ? await file.text() : str(f, "csv") ?? "";
  const rows = parseCSV(text);
  if (!rows.length) return { ok: false, msg: "No rows found. Check the file has a header row." };
  let n = 0;
  if (kind === "customers") {
    // Supports Pluto columns and common Zoho CRM / Tally export column names
    const vals = rows.map((r) => ({
      companyId: a.companyId,
      name: pickKey(r, "name", "account name", "company", "ledger name", "customer name"),
      contactName: pickKey(r, "contact", "contact name", "contact person", "full name") || null,
      phone: pickKey(r, "phone", "mobile", "phone number", "mobile number") || null,
      email: pickKey(r, "email", "email address") || null,
      gstin: pickKey(r, "gstin", "gst number", "gstin/uin") || null,
      address: pickKey(r, "address", "billing street", "mailing street") || null,
      city: pickKey(r, "city", "area", "billing city", "mailing city") || null,
      lat: Number(pickKey(r, "lat", "latitude")) || null, lng: Number(pickKey(r, "lng", "longitude")) || null,
      type: (pickKey(r, "type").toUpperCase() === "DISTRIBUTOR" ? "DISTRIBUTOR" : "RETAILER") as "RETAILER",
    })).filter((v) => v.name);
    if (vals.length) await db.insert(t.customers).values(vals);
    n = vals.length;
  } else if (kind === "products") {
    const vals = rows.map((r, i) => ({
      companyId: a.companyId, sku: pickKey(r, "sku", "product code", "item code", "code") || `IMP-${Date.now()}-${i}`,
      name: pickKey(r, "name", "product name", "item name", "stock item"), category: pickKey(r, "category", "group", "stock group") || null,
      price: Number(pickKey(r, "price", "unit price", "rate", "selling price")) || 0, gstRate: Number(pickKey(r, "gst", "gst rate", "tax", "gst %")) || 18,
      stock: Math.round(Number(pickKey(r, "stock", "qty", "quantity", "closing balance")) || 0), unit: pickKey(r, "unit", "uom") || "pcs",
    })).filter((v) => v.name);
    if (vals.length) await db.insert(t.products).values(vals).onConflictDoNothing();
    n = vals.length;
  } else if (kind === "leads") {
    const vals = rows.map((r) => ({
      companyId: a.companyId, name: pickKey(r, "name", "full name", "last name", "contact name"), businessName: pickKey(r, "company", "business", "business name") || null,
      phone: pickKey(r, "phone", "mobile") || null, email: pickKey(r, "email") || null, city: pickKey(r, "city") || null,
      source: pickKey(r, "source", "lead source") || "Import", ownerId: a.userId,
    })).filter((v) => v.name);
    if (vals.length) await db.insert(t.leads).values(vals);
    n = vals.length;
  }
  await audit(a.companyId, a.userId, "import", kind ?? "unknown", undefined, { rows: n });
  revalidatePath("/");
  return { ok: true, msg: `Imported ${n} ${kind}.` };
}
