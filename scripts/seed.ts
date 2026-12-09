// Demo data: a Chennai FMCG distributor with 5 field reps and ~4 months of history.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { db, t } from "../src/db";
import { sql } from "drizzle-orm";

let s = 42;
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const r2 = (n: number) => Math.round(n * 100) / 100;

async function chunks<T>(rows: T[], size: number, fn: (c: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += size) await fn(rows.slice(i, i + size));
}

// Ready-made automation templates (used in both demo and clean setups)
function workflowTemplates(C: string, brand: string): (typeof t.workflows.$inferInsert)[] {
  return [
    { companyId: C, name: "Order confirmation on WhatsApp", trigger: "ORDER_CREATED", conditions: [], actions: [{ type: "SEND_WHATSAPP", to: "customer", template: `Hi {{customer.name}}, your order {{order.number}} for {{order.total}} is confirmed: {{order.items}}. Thank you! – ${brand}` }] },
    { companyId: C, name: "Big order alert to manager", trigger: "ORDER_CREATED", conditions: [{ field: "order.total", op: "gt", value: "25000" }], actions: [{ type: "SEND_WHATSAPP", to: "manager", template: "Big order! {{customer.name}} ordered {{order.total}} via {{rep.name}} ({{order.number}})." }] },
    { companyId: C, name: "Overdue payment follow-up", trigger: "INVOICE_OVERDUE", conditions: [], actions: [
      { type: "SEND_WHATSAPP", to: "customer", template: "Dear {{customer.name}}, invoice {{invoice.number}} has {{invoice.balance}} pending ({{invoice.daysOverdue}} days overdue). Please pay via UPI. Thank you." },
      { type: "CREATE_TASK", title: "Collect {{invoice.balance}} from {{customer.name}} ({{invoice.number}})", assignTo: "owner", dueInDays: 2 },
    ] },
    { companyId: C, name: "Win back quiet shops", trigger: "CUSTOMER_INACTIVE", conditions: [], actions: [
      { type: "AI_CALL", to: "customer", script: `Vanakkam {{customer.name}}! This is ${brand}. We noticed you haven't ordered for {{customer.daysSinceOrder}} days. Do you need any stock this week?` },
      { type: "CREATE_TASK", title: "Visit {{customer.name}} – no order for {{customer.daysSinceOrder}} days", assignTo: "owner", dueInDays: 3 },
    ] },
    { companyId: C, name: "Salesman not started by 10 AM", trigger: "REP_NOT_STARTED", conditions: [], actions: [
      { type: "AI_CALL", to: "rep", script: "Hi {{rep.name}}, your day hasn't started in Pluto yet. Please start your beat." },
      { type: "SEND_WHATSAPP", to: "manager", template: "{{rep.name}} has not started work yet today." },
    ] },
    { companyId: C, name: "Fake visit alert", trigger: "VISIT_FLAGGED", conditions: [], actions: [{ type: "SEND_WHATSAPP", to: "manager", template: "⚠ Suspicious visit: {{rep.name}} at {{customer.name}} – {{visit.reason}}" }] },
    { companyId: C, name: "Payment thank-you", trigger: "PAYMENT_RECEIVED", conditions: [], actions: [{ type: "SEND_WHATSAPP", to: "customer", template: "Thank you {{customer.name}}! We received {{payment.amount}} for {{invoice.number}}. Balance: {{invoice.balance}}." }] },
    { companyId: C, name: "New lead follow-up", trigger: "LEAD_CREATED", conditions: [], actions: [{ type: "CREATE_TASK", title: "Call new lead {{lead.name}} ({{lead.source}})", assignTo: "owner", dueInDays: 1 }] },
  ];
}

// Clean start: only your company, your admin login and the workflow templates. No demo data.
async function cleanSetup() {
  const name = process.env.COMPANY_NAME || "My Company";
  const email = (process.env.ADMIN_EMAIL || "admin@pluto.app").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "pluto123";
  const plan = (process.env.PLAN || "PROMAX") as "BASIC" | "PRO" | "PROMAX" | "CUSTOM";
  const [company] = await db.insert(t.companies).values({ name, plan }).returning();
  await db.insert(t.users).values({ companyId: company.id, name: process.env.ADMIN_NAME || "Admin", email, passwordHash: await bcrypt.hash(password, 10), role: "ADMIN" });
  await db.insert(t.workflows).values(workflowTemplates(company.id, name));
  console.log(`Clean setup done for "${name}". Login: ${email}`);
}

async function main() {
  const existing = await db.select({ n: sql<number>`count(*)::int` }).from(t.companies);
  if (existing[0].n > 0) { console.log("Already seeded. Run `npm run db:reset` to start fresh."); process.exit(0); }
  if (process.env.SEED_DEMO === "false") { await cleanSetup(); process.exit(0); }

  const [company] = await db.insert(t.companies).values({
    name: "Demo Distributors Pvt Ltd", plan: "PROMAX", gstin: "33AAACD1234F1Z5", phone: "9840000000",
    email: "accounts@demo-distributors.in", address: "12, Industrial Estate, Guindy, Chennai 600032", state: "Tamil Nadu",
  }).returning();
  const C = company.id;
  const hash = await bcrypt.hash("pluto123", 10);

  const [admin] = await db.insert(t.users).values({ companyId: C, name: "Daniel Kumar", email: "admin@pluto.app", phone: "9840011111", passwordHash: hash, role: "ADMIN" }).returning();
  const [manager] = await db.insert(t.users).values({ companyId: C, name: "Priya Raman", email: "manager@pluto.app", phone: "9840022222", passwordHash: hash, role: "MANAGER", managerId: admin.id }).returning();
  const repNames = ["Arun Prakash", "Karthik Selvam", "Meena Devi", "Suresh Babu", "Vignesh Raj"];
  const reps = await db.insert(t.users).values(repNames.map((n, i) => ({
    companyId: C, name: n, email: `rep${i + 1}@pluto.app`, phone: `98400${33333 + i * 1111}`, passwordHash: hash, role: "REP" as const, managerId: manager.id,
  }))).returning();

  const prodDefs: [string, string, number, number, boolean][] = [
    ["Masala Banana Chips 200g", "Snacks", 45, 12, true], ["Classic Salted Chips 100g", "Snacks", 20, 12, false],
    ["Spicy Mixture 400g", "Snacks", 85, 12, true], ["Ribbon Pakoda 250g", "Snacks", 60, 12, false],
    ["Murukku Family Pack 500g", "Snacks", 120, 12, false], ["Peanut Chikki 150g", "Sweets", 35, 18, false],
    ["Coconut Burfi 250g", "Sweets", 90, 18, false], ["Mysore Pak 500g", "Sweets", 210, 18, false],
    ["Jeera Soda 250ml", "Beverages", 20, 18, true], ["Rose Milk 200ml", "Beverages", 25, 12, false],
    ["Lemon Drink 500ml", "Beverages", 30, 18, false], ["Badam Milk 200ml", "Beverages", 35, 12, false],
    ["Filter Coffee Powder 500g", "Grocery", 260, 5, false], ["Sambar Powder 200g", "Grocery", 70, 5, false],
    ["Rasam Powder 100g", "Grocery", 40, 5, false], ["Idli Rice 5kg", "Grocery", 320, 5, false],
    ["Groundnut Oil 1L", "Grocery", 195, 5, false], ["Instant Upma Mix 500g", "Grocery", 95, 12, false],
  ];
  const products = await db.insert(t.products).values(prodDefs.map(([name, cat, price, gst, must], i) => ({
    companyId: C, sku: `SKU-${String(i + 1).padStart(3, "0")}`, name, category: cat, price, gstRate: gst, stock: int(200, 1500), mustSell: must, unit: "pcs",
  }))).returning();

  const areas: [string, number, number][] = [
    ["T Nagar", 13.0418, 80.2341], ["Anna Nagar", 13.085, 80.2101], ["Adyar", 13.0012, 80.2565], ["Velachery", 12.9815, 80.218],
    ["Tambaram", 12.9249, 80.1], ["Porur", 13.0382, 80.1565], ["Mylapore", 13.0368, 80.2676], ["Perambur", 13.121, 80.2329],
    ["Guindy", 13.0067, 80.2206], ["Kodambakkam", 13.0521, 80.2255],
  ];
  const shopWords = ["Sri Murugan", "Lakshmi", "Anbu", "Ganesh", "Selvi", "Kumaran", "Saravana", "Balaji", "Thangam", "Vetri", "Amman", "Raja", "Kaveri", "Malar", "Arul", "Jothi"];
  const shopTypes = ["Stores", "Super Market", "Traders", "Departmental Store", "Provisions", "Bakery", "Agencies"];
  const contacts = ["Ramesh", "Lakshmi", "Murugan", "Senthil", "Kavitha", "Mohan", "Sundar", "Revathi", "Prakash", "Bala", "Gopal", "Shanthi"];
  const custRows: (typeof t.customers.$inferInsert)[] = [];
  const used = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const [area, la, ln] = areas[i % areas.length];
    let name = ""; do { name = `${pick(shopWords)} ${pick(shopTypes)}`; } while (used.has(name + area)); used.add(name + area);
    const rep = reps[Math.floor((i % areas.length) / 2)];
    custRows.push({
      companyId: C, name, type: i % 20 === 7 ? "DISTRIBUTOR" : "RETAILER", contactName: pick(contacts), phone: `9${int(100000000, 999999999)}`,
      city: area, address: `${int(1, 220)}, ${pick(["Main Road", "Bazaar Street", "Cross Street", "High Road", "North Street"])}, ${area}, Chennai`,
      lat: la + (rnd() - 0.5) * 0.02, lng: ln + (rnd() - 0.5) * 0.02, creditLimit: pick([10000, 25000, 50000, 100000]),
      ownerId: rep.id, whatsappOptIn: rnd() > 0.1, gstin: rnd() > 0.5 ? `33${String(int(10000, 99999))}ABCD${int(1, 9)}Z${int(1, 9)}` : null,
      createdAt: new Date(Date.now() - int(130, 400) * 86400000),
    });
  }
  const customers = await db.insert(t.customers).values(custRows).returning();

  // Beats: each rep owns 2 areas -> 3 shop groups, each visited twice a week (Mon/Thu, Tue/Fri, Wed/Sat)
  const beatsByRepDay = new Map<string, string[]>(); // `${repId}:${dow}` -> customerIds
  for (const rep of reps) {
    const mine = customers.filter((c) => c.ownerId === rep.id);
    const groups = [0, 1, 2].map((g) => mine.filter((_, i) => i % 3 === g));
    for (let g = 0; g < 3; g++) {
      for (const dow of [g + 1, g + 4]) {
        const [beat] = await db.insert(t.beats).values({ companyId: C, name: `${rep.name.split(" ")[0]} – ${["Route A", "Route B", "Route C"][g]}`, repId: rep.id, dayOfWeek: dow }).returning();
        await db.insert(t.beatStops).values(groups[g].map((c, i) => ({ beatId: beat.id, customerId: c.id, sequence: i + 1 })));
        beatsByRepDay.set(`${rep.id}:${dow}`, groups[g].map((c) => c.id));
      }
    }
  }

  // History
  const days = 125;
  const visitRows: (typeof t.visits.$inferInsert)[] = [];
  const orderRows: (typeof t.orders.$inferInsert & { id: string })[] = [];
  const itemRows: (typeof t.orderItems.$inferInsert)[] = [];
  const invoiceRows: (typeof t.invoices.$inferInsert & { id: string })[] = [];
  const paymentRows: (typeof t.payments.$inferInsert)[] = [];
  const lastOrder = new Map<string, Date>();
  let oseq = 0, iseq = 0;
  const now = new Date();
  const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
  const custById = new Map(customers.map((c) => [c.id, c]));
  // a few shops go quiet in the last 40 days (for "at risk" insights)
  const quiet = new Set(customers.filter((_, i) => i % 11 === 3).map((c) => c.id));

  for (let d = days; d >= 0; d--) {
    const dayStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(now.getTime() - d * 86400000));
    const dow = new Date(`${dayStr}T12:00:00+05:30`).getDay();
    if (dow === 0) continue;
    const isToday = dayStr === todayStr;
    for (const [ri, rep] of reps.entries()) {
      if (isToday && ri >= 3) continue; // two reps haven't started today
      const stops = beatsByRepDay.get(`${rep.id}:${dow}`) ?? [];
      let clock = new Date(`${dayStr}T09:45:00+05:30`).getTime() + int(0, 30) * 60000;
      const limit = isToday ? Math.min(stops.length, int(2, 4)) : stops.length;
      for (let k = 0; k < limit; k++) {
        if (rnd() > 0.88) continue;
        const cu = custById.get(stops[k])!;
        clock += int(20, 45) * 60000;
        if (isToday && clock > now.getTime()) break;
        const flag = rnd() < 0.03;
        const dist = flag ? int(400, 3000) : int(5, 120);
        const vid = crypto.randomUUID();
        const off = dist / 111000;
        const isQuiet = quiet.has(cu.id) && d < 40;
        const ordered = !isQuiet && rnd() < 0.68;
        visitRows.push({
          id: vid, companyId: C, repId: rep.id, customerId: cu.id, checkInAt: new Date(clock), checkOutAt: new Date(clock + int(8, 20) * 60000),
          lat: cu.lat! + off, lng: cu.lng!, accuracy: int(5, 40), distanceM: dist, flagged: flag, mockLocation: flag && rnd() < 0.5,
          flagReason: flag ? `${dist} m away from shop (limit 150 m)` : null,
          outcome: ordered ? "ORDER" : pick(["NO_ORDER", "NO_ORDER", "SHOP_CLOSED", "COLLECTION"] as const),
          noOrderReason: ordered ? null : pick(["Enough stock", "Owner not available", "Price issue", "Will order next visit"]),
        });
        if (!ordered) continue;
        const oid = crypto.randomUUID();
        let sub = 0, tax = 0;
        const n = int(1, 4);
        const chosen = new Set<number>();
        for (let j = 0; j < n; j++) chosen.add(int(0, products.length - 1));
        for (const pi of chosen) {
          const p = products[pi];
          const qty = cu.type === "DISTRIBUTOR" ? int(40, 200) : int(3, 24);
          const base = p.price * qty, g = (base * p.gstRate) / 100;
          sub += base; tax += g;
          itemRows.push({ orderId: oid, productId: p.id, qty, price: p.price, gstRate: p.gstRate, lineTotal: r2(base + g) });
        }
        const at = new Date(clock + 5 * 60000);
        const total = r2(sub + tax);
        oseq++;
        orderRows.push({ id: oid, companyId: C, number: `SO-${String(oseq).padStart(5, "0")}`, customerId: cu.id, repId: rep.id, visitId: vid, source: "FIELD", status: d > 2 ? "DELIVERED" : "CONFIRMED", subtotal: r2(sub), tax: r2(tax), total, createdAt: at });
        lastOrder.set(cu.id, at);
        iseq++;
        const iid = crypto.randomUUID();
        const due = new Date(at.getTime() + 15 * 86400000);
        let paid = 0;
        if (d > 18) paid = rnd() < 0.86 ? total : rnd() < 0.5 ? r2(total * 0.5) : 0;
        else if (d > 6) paid = rnd() < 0.4 ? total : 0;
        const status = paid >= total ? "PAID" : due < now ? "OVERDUE" : paid > 0 ? "PARTIAL" : "UNPAID";
        invoiceRows.push({ id: iid, companyId: C, number: `INV-${String(iseq).padStart(5, "0")}`, orderId: oid, customerId: cu.id, issueDate: at, dueDate: due, subtotal: r2(sub), tax: r2(tax), total, paid, status, createdAt: at });
        if (paid > 0) paymentRows.push({ invoiceId: iid, amount: paid, method: pick(["UPI", "UPI", "Cash", "Bank transfer", "Cheque"]), paidAt: new Date(at.getTime() + int(3, 14) * 86400000) });
      }
      if (isToday) {
        await db.insert(t.attendances).values({ companyId: C, userId: rep.id, date: todayStr, startAt: new Date(`${dayStr}T09:40:00+05:30`), startLat: 13.0067, startLng: 80.2206 });
        const lastV = visitRows[visitRows.length - 1];
        if (lastV?.repId === rep.id) await db.update(t.users).set({ lastLat: lastV.lat, lastLng: lastV.lng, lastSeenAt: lastV.checkInAt }).where(sql`id = ${rep.id}`);
      }
    }
  }
  await chunks(visitRows, 500, (c) => db.insert(t.visits).values(c));
  await chunks(orderRows, 500, (c) => db.insert(t.orders).values(c));
  await chunks(itemRows, 1000, (c) => db.insert(t.orderItems).values(c));
  await chunks(invoiceRows, 500, (c) => db.insert(t.invoices).values(c));
  await chunks(paymentRows, 1000, (c) => db.insert(t.payments).values(c));
  for (const [cid, at] of lastOrder) await db.update(t.customers).set({ lastOrderAt: at }).where(sql`id = ${cid}`);
  await db.update(t.companies).set({ orderSeq: oseq, invoiceSeq: iseq }).where(sql`id = ${C}`);

  // Targets for last 4 months
  for (let m = 0; m < 4; m++) {
    const d = new Date(now.getFullYear(), now.getMonth() - m, 15);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    await db.insert(t.targets).values(reps.map((r, i) => ({ companyId: C, userId: r.id, month, salesAmount: [180000, 160000, 200000, 150000, 170000][i], visitTarget: 220, incentivePct: 2 })));
  }

  // Leads
  const leadNames = ["Sri Venkateswara Stores", "Fresh Mart", "Hotel Saravana Bhavan Kitchen", "Kovai Traders", "Green Leaf Organics", "Daily Needs Supermarket", "Royal Bakers", "City Canteen Services", "Metro Wholesale", "Annai Provisions", "Star Sweets", "Quick Basket", "Sunrise Caterers", "Vasanth Agencies", "Hilltop Resort Pantry", "Best Price Mart", "Nila Departmental", "Om Sakthi Traders", "College Canteen (SRM)", "Pearl Hypermarket", "Kalyan Mess", "Spice Route Restaurant", "Thendral Stores", "Ocean View Hotel", "Vel Agencies"];
  const statuses = ["NEW", "NEW", "CONTACTED", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"] as const;
  await db.insert(t.leads).values(leadNames.map((n, i) => ({
    companyId: C, name: pick(contacts) + " " + pick(["K", "S", "R", "M"]), businessName: n, phone: `9${int(100000000, 999999999)}`,
    city: pick(areas)[0], source: pick(["IndiaMart", "JustDial", "Walk-in", "Referral", "Website", "WhatsApp", "Field visit"]),
    status: statuses[i % statuses.length], value: pick([15000, 25000, 40000, 60000, 90000, 150000]), ownerId: pick([manager.id, ...reps.map((r) => r.id)]),
    nextFollowUp: new Date(now.getTime() + int(-3, 10) * 86400000), createdAt: new Date(now.getTime() - int(1, 60) * 86400000),
    notes: pick(["Interested in snacks range", "Asked for price list", "Wants credit terms", "Needs weekly delivery", null]),
  })));

  // Tasks
  const taskTitles = ["Collect pending payment", "Share new price list", "Visit for display setup", "Follow up on bulk order", "Get GST certificate", "Resolve damaged stock complaint", "Introduce new Rose Milk SKU", "Confirm delivery slot"];
  await db.insert(t.tasks).values(Array.from({ length: 16 }, (_, i) => ({
    companyId: C, title: taskTitles[i % taskTitles.length], assigneeId: pick([manager.id, ...reps.map((r) => r.id)]),
    customerId: pick(customers).id, dueAt: new Date(now.getTime() + int(-4, 7) * 86400000), status: i % 4 === 0 ? "DONE" as const : "OPEN" as const,
    priority: pick(["NORMAL", "NORMAL", "HIGH"]),
  })));

  // Workflow templates
  await db.insert(t.workflows).values(workflowTemplates(C, "Demo Distributors"));

  // Some outbox history
  const msgs: (typeof t.messages.$inferInsert)[] = [];
  for (const o of orderRows.slice(-25)) {
    const cu = custById.get(o.customerId)!;
    msgs.push({ companyId: C, channel: "WHATSAPP", to: "91" + cu.phone, toName: cu.name, body: `Hi ${cu.name}, your order ${o.number} for ₹${Math.round(o.total!).toLocaleString("en-IN")} is confirmed. Thank you! – Demo Distributors`, status: "LOGGED", customerId: cu.id, createdAt: o.createdAt });
  }
  await db.insert(t.messages).values(msgs);

  // Activities (recent)
  await db.insert(t.activities).values(orderRows.slice(-40).map((o) => ({ companyId: C, type: "order", message: `Order ${o.number} for ₹${Math.round(o.total!).toLocaleString("en-IN")} placed`, userId: o.repId, customerId: o.customerId, createdAt: o.createdAt })));

  console.log(`Seeded: ${customers.length} customers, ${products.length} products, ${visitRows.length} visits, ${orderRows.length} orders, ${invoiceRows.length} invoices`);
  console.log("Login: admin@pluto.app / pluto123  (manager@pluto.app, rep1@pluto.app … rep5@pluto.app)");
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
