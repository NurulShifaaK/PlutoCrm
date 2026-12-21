// Excel / CSV helpers for import templates.
import ExcelJS from "exceljs";

export const TEMPLATES: Record<string, { title: string; columns: { key: string; header: string; note: string; example: string | number; width?: number }[] }> = {
  customers: {
    title: "Customers",
    columns: [
      { key: "name", header: "Name *", note: "Shop / business name (required)", example: "Sri Murugan Stores", width: 28 },
      { key: "type", header: "Type", note: "RETAILER, DISTRIBUTOR or BUSINESS", example: "RETAILER", width: 14 },
      { key: "contact", header: "Contact person", note: "Owner or contact name", example: "Ramesh", width: 18 },
      { key: "phone", header: "Phone", note: "10-digit mobile (WhatsApp). Used to find and update existing customers", example: "9840012345", width: 14 },
      { key: "email", header: "Email", note: "", example: "", width: 22 },
      { key: "gstin", header: "GSTIN", note: "", example: "33ABCDE1234F1Z5", width: 18 },
      { key: "address", header: "Address", note: "", example: "12, Bazaar Street", width: 30 },
      { key: "city", header: "Area / City", note: "Used for beats and reports", example: "T Nagar", width: 14 },
      { key: "credit_limit", header: "Credit limit", note: "₹, optional", example: 25000, width: 12 },
      { key: "salesman", header: "Salesman email", note: "Login email of the salesman who owns this shop (optional)", example: "", width: 24 },
      { key: "lat", header: "Latitude", note: "Optional. Saved automatically on first visit", example: "", width: 11 },
      { key: "lng", header: "Longitude", note: "Optional", example: "", width: 11 },
    ],
  },
  products: {
    title: "Products",
    columns: [
      { key: "sku", header: "SKU *", note: "Unique product code (required). Used to find and update existing products", example: "JAY-001", width: 12 },
      { key: "name", header: "Name *", note: "Product name (required)", example: "Jayam Coconut Oil 1L", width: 30 },
      { key: "brand", header: "Brand", note: "Used for brand incentives, e.g. Jayam, Ayngaran, Aishwaryam", example: "Jayam Coconut", width: 16 },
      { key: "category", header: "Category", note: "", example: "Oil", width: 14 },
      { key: "price", header: "Price (before GST) *", note: "₹ per unit", example: 210, width: 12 },
      { key: "gst", header: "GST %", note: "0, 5, 12, 18 or 28", example: 5, width: 8 },
      { key: "stock", header: "Stock", note: "Current quantity", example: 500, width: 9 },
      { key: "unit", header: "Unit", note: "pcs, kg, box…", example: "pcs", width: 8 },
      { key: "must_sell", header: "Must sell (Y/N)", note: "Y = salesmen are prompted to sell it", example: "N", width: 10 },
      { key: "active", header: "Active (Y/N)", note: "N hides it from order screens", example: "Y", width: 10 },
    ],
  },
  leads: {
    title: "Leads",
    columns: [
      { key: "name", header: "Contact name *", note: "", example: "Kumar", width: 18 },
      { key: "business", header: "Business name", note: "", example: "Fresh Mart", width: 24 },
      { key: "phone", header: "Phone", note: "", example: "9876543210", width: 14 },
      { key: "email", header: "Email", note: "", example: "", width: 22 },
      { key: "city", header: "City", note: "", example: "Adyar", width: 14 },
      { key: "source", header: "Source", note: "IndiaMart, JustDial, Referral…", example: "IndiaMart", width: 14 },
      { key: "value", header: "Expected value", note: "₹", example: 40000, width: 12 },
    ],
  },
};

export async function buildTemplate(kind: string) {
  const tpl = TEMPLATES[kind];
  const wb = new ExcelJS.Workbook();
  wb.creator = "Pluto CRM";
  const ws = wb.addWorksheet(tpl.title, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = tpl.columns.map((c) => ({ header: c.header, key: c.key, width: c.width ?? 14 }));
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF111318" } };
  head.height = 22;
  ws.addRow(Object.fromEntries(tpl.columns.map((c) => [c.key, c.example])));
  ws.getRow(2).font = { italic: true, color: { argb: "FF9AA0AB" } };
  const col = (k: string) => tpl.columns.findIndex((c) => c.key === k) + 1;
  for (let r = 2; r <= 1000; r++) {
    if (kind === "customers") ws.getCell(r, col("type")).dataValidation = { type: "list", allowBlank: true, formulae: ['"RETAILER,DISTRIBUTOR,BUSINESS"'] };
    if (kind === "products") {
      ws.getCell(r, col("gst")).dataValidation = { type: "list", allowBlank: true, formulae: ['"0,5,12,18,28"'] };
      ws.getCell(r, col("must_sell")).dataValidation = { type: "list", allowBlank: true, formulae: ['"Y,N"'] };
      ws.getCell(r, col("active")).dataValidation = { type: "list", allowBlank: true, formulae: ['"Y,N"'] };
    }
  }
  const help = wb.addWorksheet("How to fill");
  help.columns = [{ header: "Column", key: "c", width: 24 }, { header: "What to enter", key: "n", width: 80 }];
  help.getRow(1).font = { bold: true };
  help.addRow({ c: "Row 2", n: "Grey example row – replace it or delete it (rows that match the example exactly are skipped)." });
  tpl.columns.forEach((c) => help.addRow({ c: c.header, n: c.note || "Optional" }));
  if (kind !== "leads") help.addRow({ c: "Updating", n: `Upload again any time: existing ${kind} are matched by ${kind === "products" ? "SKU" : "phone (or exact name)"} and updated; new rows are added.` });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** Parse an uploaded .xlsx or .csv into rows keyed by lower-case header */
export async function parseSheet(file: File | null, csvText: string | null): Promise<Record<string, string>[]> {
  if (file && file.size && /\.xlsx$/i.test(file.name)) {
    // read-excel-file copes with files re-saved by Excel, Google Sheets, LibreOffice, WPS…
    const { default: readXlsx } = await import("read-excel-file/node");
    const sheets = (await readXlsx(Buffer.from(await file.arrayBuffer()))) as unknown as { sheet: string; data: unknown[][] }[];
    const [head, ...body] = sheets[0]?.data ?? [];
    if (!head) return [];
    const heads = head.map((h: unknown) => (h == null ? "" : String(h)).trim().toLowerCase());
    return body.map((r) => Object.fromEntries(heads.map((h: string, i: number) => {
      const v = r[i];
      return [h, v == null ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).trim()];
    }))).filter((o) => Object.values(o).some((x) => x));
  }
  const text = file && file.size ? await file.text() : csvText ?? "";
  return parseCSV(text);
}

export function parseCSV(text: string): Record<string, string>[] {
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { row.push(cur); cur = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  if (!head) return [];
  const keys = head.map((h) => h.replace(/^\uFEFF/, "").trim().toLowerCase());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

/** Get a value by any of several header spellings (our template, Zoho, Tally, plain Excel) */
export function pick(r: Record<string, string>, ...names: string[]) {
  for (const n of names) { const v = r[n.toLowerCase()]; if (v) return v; }
  return "";
}
