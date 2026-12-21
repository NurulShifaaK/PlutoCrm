# Pluto CRM

A field-first CRM for Indian sales teams. It combines an office CRM (leads, customers, orders, GST invoices) with a field sales app (beats, GPS check-in, offline orders), plus WhatsApp, AI calls and no-code workflows.

**Stack:** Next.js 15 (App Router, TypeScript) · PostgreSQL · Drizzle ORM · Tailwind CSS · Leaflet maps

---

## 1. Run it locally (5 minutes)

You need **Node.js 20+** and **PostgreSQL 14+**.

```bash
# 1. Install
npm install

# 2. Create a database (if you don't have one)
createdb pluto            # or: psql -c "create database pluto"

# 3. Configure
cp .env.example .env      # then edit DATABASE_URL and AUTH_SECRET

# 4. Create tables + demo data
npm run db:push
npm run db:seed

# 5. Start
npm run dev               # http://localhost:3000
```

**Demo logins** (password `pluto123`):

| Role | Email | Opens |
|---|---|---|
| Admin | admin@pluto.app | Office dashboard |
| Manager | manager@pluto.app | Office dashboard |
| Salesman | rep1@pluto.app … rep5@pluto.app | Mobile field app (`/rep`) |

Open the salesman app on your phone (same Wi-Fi: `http://<your-PC-IP>:3000`) or use Chrome DevTools mobile view.

`npm run db:reset` wipes everything and re-seeds.

### With Docker (recommended on Windows)
Install Docker Desktop, open it, then in the project folder:
```bash
docker compose up --build -d
```
Open **http://localhost:3100** (admin@pluto.app / pluto123). On first start the container creates the tables and loads the demo data automatically.

| Task | Command |
|---|---|
| See logs | `docker compose logs -f app` |
| Stop | `docker compose down` |
| Wipe the database and start fresh | `docker compose down -v` then `docker compose up -d` |
| Rebuild after changing code | `docker compose up --build -d` |

**Start without demo data:** in `docker-compose.yml` set `SEED_DEMO: "false"` and your `COMPANY_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, then run `docker compose down -v` and `docker compose up --build -d`. You get an empty system with just your admin login and the workflow templates.

Ports used on your PC: **3100** (app) and **5433** (database), so they don't clash with anything already on 3000/5432.

---

## Platform admin (selling Pluto to many businesses)

- The **platform super admin** is `SUPERADMIN_EMAIL` if set, otherwise the first admin of the oldest business. They see **Platform admin** in the sidebar (`/platform`).
- **Create a business**: business details + their admin login + plan + one-time price (or tick *free*). An invoice is created automatically.
- **Invoices & receipts**: edit lines, prices, discount and GST at any time; mark paid (method, UTR) to turn the printout into a payment receipt; or mark free.
- **Open their CRM** to set things up for them; a banner lets you go back to the platform.
- Untick **Active** to block all logins of a business. Only the platform admin can change a business's plan.
- There is no public sign-up: the landing page at `/` only has **Log in** and **Book a demo** (set `CONTACT_PHONE` / `CONTACT_EMAIL`).

## Roles

| Access level | Typical designations | Uses |
|---|---|---|
| Admin | Owner, Admin Staff | Everything, settings, incentive rules, Excel import, editing customers |
| Manager | ASM, Area Manager | Office screens (no settings / imports / customer edits) |
| Field sales | Sales Officer | Salesman mobile app (`/rep`) |
| Delivery | Delivery Executive | Delivery mobile app (`/delivery`) |

Designations are free text, and incentive rules can target a single designation.

## Incentives

Targets & Incentives → **Incentive rules**. Rule types: % of sales of a brand/category/product, fixed bonus at a sales target, % on every ₹1 lakh above target, slab per N-day period, attendance (full / 1 day leave), collection %, on-time delivery (hours), and manual (admin approves). **Payouts** shows each person's incentive with the calculation, live, and **Payout sheet** downloads it for payroll. "Load sample policy" adds the Jayam sheet rules; products need a **Brand**.

## 2. What's inside

### Office (admin / manager)
| Module | What it does |
|---|---|
| **Dashboard** | Category heat grid, today's sales, sales by salesman (striped bars), monthly target gauge, field team status, alerts, follow-ups, recent orders |
| **Leads** | Kanban board + list, sources (IndiaMart, JustDial…), follow-up dates, notes, convert to customer |
| **Customers** | Shops/distributors/B2B, GPS pin, credit limit, outstanding, "going quiet" filter, timeline, WhatsApp/AI call, **smart suggestions** |
| **Orders** | Multi-line orders with GST, stock deduction, auto-invoice, delivery status |
| **Invoices** | GST tax invoice (CGST/SGST), print/PDF, payments (UPI/cash/cheque), overdue ageing, WhatsApp reminder |
| **Products** | SKUs, GST rates, stock, must-sell flags, 30-day sales |
| **Beats & Routes** | Weekly beat plans per salesman, add/reorder shops, **route optimisation** (nearest-neighbour + 2-opt), route map |
| **Visits** | Every check-in with distance from shop, time in shop, photo, outcome, no-order reason, fraud flags |
| **Live Map** | Salesmen's last location + today's visits (auto-refresh) |
| **Targets** | Monthly sales/visit targets, pace tracking, incentive calculation |
| **Workflows** | No-code WHEN → IF → THEN builder; 8 ready templates |
| **WhatsApp & Calls** | Outbox, usage vs plan allowance, broadcast to opted-in customers by area |
| **Tasks** | Follow-ups (manual and auto-created by workflows) |
| **Reports** | Monthly sales, collection efficiency, salesman performance (strike rate, avg order, flags), top products, sales by area, no-order reasons, CSV export |
| **Import** | CSV import for customers, products and leads. Recognises Zoho CRM and Tally column names |
| **Settings** | Company & GST details, field rules (geofence, quiet days, start time), plan switcher, team & roles, audit log |

### Salesman app (`/rep`, mobile, offline)
- Start/end day (attendance with location)
- Today's beat in route order, navigation to each shop
- Check-in with GPS + optional shop photo
- Quick order entry with +/- steppers, categories, must-sell tags, **AI suggestions per shop**
- No-order reasons, shop closed, payment-only visit
- Add a new shop at the current location
- Live sales, visits, target % and incentive earned
- **Works offline:** every action is queued on the phone and synced automatically (with de-duplication, so retries never double-book orders). Installable as an app (PWA).

### Fraud checks on every visit
- Distance from shop vs geofence (default 150 m)
- Missing GPS / weak accuracy
- "Impossible travel" (e.g. 20 km in 5 minutes)
- Mock-location flag (sent by a native Android wrapper, see roadmap)
- Flagged visits trigger the *Fake visit alert* workflow

### Plans (feature flags per company)
| | Basic | Pro | Pro Max | Custom |
|---|---|---|---|---|
| CRM, orders, GST invoices, field app, WhatsApp confirmations, import | ✓ | ✓ | ✓ | ✓ |
| Beats, live map, targets, fraud checks, workflow builder, reminders | | ✓ | ✓ | ✓ |
| Distributors, AI routes & suggestions, AI voice calls, zone managers | | | ✓ | ✓ |
| API / custom modules | | | | ✓ |

Edit plans in `src/lib/plans.ts`. Locked pages redirect to `/upgrade`.

---

## 3. Connecting real services

| Service | How |
|---|---|
| **WhatsApp** | Set `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` (Meta WhatsApp Cloud API). Without them, messages are saved as `LOGGED` in the outbox (safe test mode). Business-initiated messages must use Meta-approved templates. Map them in `src/lib/messaging.ts`. |
| **WhatsApp reorders** | Point the Meta webhook to `/api/webhooks/whatsapp` (verify token: `WHATSAPP_VERIFY_TOKEN`, default `pluto-verify`). A shop replying "reorder" / "same as last time" creates a WhatsApp order + invoice. |
| **AI voice calls** | Set `VOICE_AI_WEBHOOK_URL` (+ `VOICE_AI_API_KEY`) to your provider (e.g. Sarvam, Bolna, Exotel). Pluto POSTs `{to, name, script, language}`. Adapt the body in `placeAiCall()`. |
| **Scheduled checks** | Call `GET /api/cron` with header `x-cron-secret: <CRON_SECRET>` every 15–60 minutes (cron-job.org, Vercel Cron, Linux cron), or run `npm run cron`. It marks overdue invoices, finds quiet shops and salesmen who haven't started, and fires those workflows (each only once per period). |
| **Maps** | Uses OpenStreetMap tiles (free). For heavy use switch to a paid tile provider in `src/components/MapView.tsx`. |

---

## 4. Project structure

```
src/
  app/
    (app)/            office pages (dashboard, leads, customers, orders, invoices, field, automation, reports, settings…)
    rep/              mobile salesman app (RepApp.tsx = offline client)
    api/
      auth/           login / logout
      rep/sync        offline sync endpoint for the field app
      rep/suggestions smart product suggestions
      export/[kind]   CSV exports (orders, invoices, customers)
      cron            scheduled jobs
      webhooks/whatsapp  inbound WhatsApp (reorders)
  db/schema.ts        all tables (multi-tenant: every row has company_id)
  lib/
    sales.ts          orders, invoices, payments (single source of truth)
    field.ts          attendance, check-in + fraud checks
    workflows.ts      workflow engine + triggers
    messaging.ts      WhatsApp + AI call senders
    jobs.ts           scheduled checks
    insights.ts       smart suggestions
    geo.ts            distance + route optimisation
    plans.ts          plans & feature flags
  components/         UI kit (cards, pills, charts, map)
drizzle/              SQL migration (0000_init.sql)
scripts/seed.ts       demo data
```

---

## 5. Going to production: checklist

- [ ] Set a long random `AUTH_SECRET` and `CRON_SECRET`
- [ ] Managed Postgres (AWS RDS Mumbai, Neon, Supabase) + daily backups
- [ ] Deploy (Vercel, Railway, Render, or Docker on any VM). Set up the cron call.
- [ ] Store shop photos in S3/R2 instead of the database (currently small compressed images in `visits.photo`)
- [ ] Payment gateway (Razorpay) for subscriptions; change `companies.plan` from its webhook
- [ ] Meta WhatsApp templates approved; consent text shown when adding shops
- [ ] Self-serve signup page for new companies (today: create via seed/SQL)
- [ ] Rate limiting on `/api/auth/login`
- [ ] DPDP Act: privacy policy, data export/delete on request (audit log is already there)

## 6. Roadmap (next things to build)

1. Signup + onboarding wizard for new companies
2. Native Android wrapper (Capacitor) for background GPS and true mock-location detection
3. Distributor portal (distributor logs in, sees secondary orders, stock, claims)
4. Schemes/discount engine at order time
5. Tally two-way sync connector (Tally XML/ODBC on the client PC)
6. AI assistant ("show unpaid invoices in Madurai") using an LLM over the reports
7. Regional languages in the salesman app (Tamil, Hindi, Telugu…)
8. Public REST API + webhooks for the Custom plan
