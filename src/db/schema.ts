// Pluto CRM database schema (PostgreSQL via Drizzle ORM).
// Multi-tenant: every business table carries company_id.
import {
  pgTable, pgEnum, text, integer, doublePrecision, boolean, timestamp, jsonb, uniqueIndex, index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const created = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

export const planEnum = pgEnum("plan", ["BASIC", "PRO", "PROMAX", "CUSTOM"]);
export const roleEnum = pgEnum("role", ["ADMIN", "MANAGER", "REP", "DELIVERY"]);
export const leadStatusEnum = pgEnum("lead_status", ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"]);
export const customerTypeEnum = pgEnum("customer_type", ["RETAILER", "DISTRIBUTOR", "BUSINESS"]);
export const orderStatusEnum = pgEnum("order_status", ["DRAFT", "CONFIRMED", "DELIVERED", "CANCELLED"]);
export const orderSourceEnum = pgEnum("order_source", ["OFFICE", "FIELD", "WHATSAPP"]);
export const invoiceStatusEnum = pgEnum("invoice_status", ["UNPAID", "PARTIAL", "PAID", "OVERDUE", "CANCELLED"]);
export const visitOutcomeEnum = pgEnum("visit_outcome", ["ORDER", "NO_ORDER", "COLLECTION", "SHOP_CLOSED"]);
export const taskStatusEnum = pgEnum("task_status", ["OPEN", "DONE"]);
export const channelEnum = pgEnum("channel", ["WHATSAPP", "AI_CALL"]);
export const messageStatusEnum = pgEnum("message_status", ["QUEUED", "SENT", "FAILED", "LOGGED"]);

export const companies = pgTable("companies", {
  id: id(),
  name: text("name").notNull(),
  plan: planEnum("plan").default("PRO").notNull(),
  gstin: text("gstin"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  state: text("state"),
  geofenceMeters: integer("geofence_meters").default(150).notNull(),
  inactiveDays: integer("inactive_days").default(21).notNull(),
  dayStartHour: integer("day_start_hour").default(10).notNull(),
  whatsappAllowance: integer("whatsapp_allowance").default(5000).notNull(),
  aiMinutesAllowance: integer("ai_minutes_allowance").default(200).notNull(),
  orderSeq: integer("order_seq").default(0).notNull(),
  invoiceSeq: integer("invoice_seq").default(0).notNull(),
  active: boolean("active").default(true).notNull(),
  notes: text("notes"),
  // Licence period: MONTHLY | YEARLY | LIFETIME | CUSTOM. validUntil null = never expires.
  billingPeriod: text("billing_period").default("LIFETIME").notNull(),
  validFrom: timestamp("valid_from", { withTimezone: true }),
  validUntil: timestamp("valid_until", { withTimezone: true }),
  createdAt: created(),
});

export const users = pgTable("users", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").default("REP").notNull(),
  designation: text("designation"),
  isSuperAdmin: boolean("is_super_admin").default(false).notNull(),
  managerId: text("manager_id"),
  active: boolean("active").default(true).notNull(),
  lastLat: doublePrecision("last_lat"),
  lastLng: doublePrecision("last_lng"),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  createdAt: created(),
}, (t) => [uniqueIndex("users_email_uq").on(t.email), index("users_company_idx").on(t.companyId)]);

export const leads = pgTable("leads", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  businessName: text("business_name"),
  phone: text("phone"),
  email: text("email"),
  city: text("city"),
  source: text("source").default("Walk-in").notNull(),
  status: leadStatusEnum("status").default("NEW").notNull(),
  value: doublePrecision("value").default(0).notNull(),
  notes: text("notes"),
  nextFollowUp: timestamp("next_follow_up", { withTimezone: true }),
  ownerId: text("owner_id").references(() => users.id),
  customerId: text("customer_id"),
  createdAt: created(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("leads_company_status_idx").on(t.companyId, t.status)]);

export const customers = pgTable("customers", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: customerTypeEnum("type").default("RETAILER").notNull(),
  contactName: text("contact_name"),
  phone: text("phone"),
  email: text("email"),
  gstin: text("gstin"),
  address: text("address"),
  city: text("city"),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  creditLimit: doublePrecision("credit_limit").default(0).notNull(),
  whatsappOptIn: boolean("whatsapp_opt_in").default(true).notNull(),
  ownerId: text("owner_id").references(() => users.id),
  lastOrderAt: timestamp("last_order_at", { withTimezone: true }),
  clientId: text("client_id"),
  createdAt: created(),
}, (t) => [index("customers_company_idx").on(t.companyId, t.city), uniqueIndex("customers_client_uq").on(t.clientId)]);

export const products = pgTable("products", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  sku: text("sku").notNull(),
  name: text("name").notNull(),
  brand: text("brand"),
  category: text("category"),
  unit: text("unit").default("pcs").notNull(),
  price: doublePrecision("price").notNull(),
  gstRate: doublePrecision("gst_rate").default(18).notNull(),
  stock: integer("stock").default(0).notNull(),
  mustSell: boolean("must_sell").default(false).notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: created(),
}, (t) => [uniqueIndex("products_company_sku_uq").on(t.companyId, t.sku)]);

export const visits = pgTable("visits", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  repId: text("rep_id").notNull().references(() => users.id),
  customerId: text("customer_id").notNull().references(() => customers.id),
  checkInAt: timestamp("check_in_at", { withTimezone: true }).defaultNow().notNull(),
  checkOutAt: timestamp("check_out_at", { withTimezone: true }),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  accuracy: doublePrecision("accuracy"),
  distanceM: doublePrecision("distance_m"),
  mockLocation: boolean("mock_location").default(false).notNull(),
  flagged: boolean("flagged").default(false).notNull(),
  flagReason: text("flag_reason"),
  outcome: visitOutcomeEnum("outcome"),
  noOrderReason: text("no_order_reason"),
  notes: text("notes"),
  photo: text("photo"),
  clientId: text("client_id"),
}, (t) => [uniqueIndex("visits_client_uq").on(t.clientId), index("visits_company_idx").on(t.companyId, t.checkInAt)]);

export const orders = pgTable("orders", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  number: text("number").notNull(),
  customerId: text("customer_id").notNull().references(() => customers.id),
  repId: text("rep_id").references(() => users.id),
  visitId: text("visit_id").references(() => visits.id),
  status: orderStatusEnum("status").default("CONFIRMED").notNull(),
  source: orderSourceEnum("source").default("OFFICE").notNull(),
  subtotal: doublePrecision("subtotal").default(0).notNull(),
  tax: doublePrecision("tax").default(0).notNull(),
  total: doublePrecision("total").default(0).notNull(),
  notes: text("notes"),
  clientId: text("client_id"),
  deliveryUserId: text("delivery_user_id").references(() => users.id),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  createdAt: created(),
}, (t) => [
  uniqueIndex("orders_number_uq").on(t.companyId, t.number),
  uniqueIndex("orders_client_uq").on(t.clientId),
  index("orders_company_created_idx").on(t.companyId, t.createdAt),
]);

export const orderItems = pgTable("order_items", {
  id: id(),
  orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id),
  qty: integer("qty").notNull(),
  price: doublePrecision("price").notNull(),
  gstRate: doublePrecision("gst_rate").notNull(),
  lineTotal: doublePrecision("line_total").notNull(),
});

export const invoices = pgTable("invoices", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  number: text("number").notNull(),
  orderId: text("order_id").references(() => orders.id),
  customerId: text("customer_id").notNull().references(() => customers.id),
  issueDate: timestamp("issue_date", { withTimezone: true }).defaultNow().notNull(),
  dueDate: timestamp("due_date", { withTimezone: true }).notNull(),
  subtotal: doublePrecision("subtotal").notNull(),
  tax: doublePrecision("tax").notNull(),
  total: doublePrecision("total").notNull(),
  paid: doublePrecision("paid").default(0).notNull(),
  status: invoiceStatusEnum("status").default("UNPAID").notNull(),
  createdAt: created(),
}, (t) => [
  uniqueIndex("invoices_number_uq").on(t.companyId, t.number),
  uniqueIndex("invoices_order_uq").on(t.orderId),
  index("invoices_company_status_idx").on(t.companyId, t.status),
]);

export const payments = pgTable("payments", {
  id: id(),
  invoiceId: text("invoice_id").notNull().references(() => invoices.id, { onDelete: "cascade" }),
  amount: doublePrecision("amount").notNull(),
  method: text("method").default("UPI").notNull(),
  reference: text("reference"),
  paidAt: timestamp("paid_at", { withTimezone: true }).defaultNow().notNull(),
});

export const beats = pgTable("beats", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  repId: text("rep_id").references(() => users.id),
  dayOfWeek: integer("day_of_week").notNull(), // 0 = Sunday
  createdAt: created(),
});

export const beatStops = pgTable("beat_stops", {
  id: id(),
  beatId: text("beat_id").notNull().references(() => beats.id, { onDelete: "cascade" }),
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  sequence: integer("sequence").notNull(),
}, (t) => [uniqueIndex("beat_stops_uq").on(t.beatId, t.customerId)]);

export const attendances = pgTable("attendances", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  date: text("date").notNull(),
  startAt: timestamp("start_at", { withTimezone: true }).defaultNow().notNull(),
  endAt: timestamp("end_at", { withTimezone: true }),
  startLat: doublePrecision("start_lat"),
  startLng: doublePrecision("start_lng"),
}, (t) => [uniqueIndex("attendance_user_date_uq").on(t.userId, t.date)]);

export const locationPings = pgTable("location_pings", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("pings_user_at_idx").on(t.userId, t.at)]);

export const targets = pgTable("targets", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  month: text("month").notNull(), // YYYY-MM
  salesAmount: doublePrecision("sales_amount").notNull(),
  visitTarget: integer("visit_target").default(0).notNull(),
  incentivePct: doublePrecision("incentive_pct").default(2).notNull(),
}, (t) => [uniqueIndex("targets_user_month_uq").on(t.userId, t.month)]);

export const tasks = pgTable("tasks", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  dueAt: timestamp("due_at", { withTimezone: true }),
  status: taskStatusEnum("status").default("OPEN").notNull(),
  priority: text("priority").default("NORMAL").notNull(),
  assigneeId: text("assignee_id").references(() => users.id),
  customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
  leadId: text("lead_id").references(() => leads.id, { onDelete: "set null" }),
  source: text("source").default("manual").notNull(),
  createdAt: created(),
}, (t) => [index("tasks_company_status_idx").on(t.companyId, t.status)]);

export const activities = pgTable("activities", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  message: text("message").notNull(),
  userId: text("user_id").references(() => users.id),
  customerId: text("customer_id").references(() => customers.id, { onDelete: "cascade" }),
  leadId: text("lead_id").references(() => leads.id, { onDelete: "cascade" }),
  createdAt: created(),
}, (t) => [index("activities_company_idx").on(t.companyId, t.createdAt)]);

export const workflows = pgTable("workflows", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  trigger: text("trigger").notNull(),
  conditions: jsonb("conditions").$type<WfCondition[]>().default([]).notNull(),
  actions: jsonb("actions").$type<WfAction[]>().default([]).notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: created(),
});

export const workflowRuns = pgTable("workflow_runs", {
  id: id(),
  workflowId: text("workflow_id").notNull().references(() => workflows.id, { onDelete: "cascade" }),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  dedupeKey: text("dedupe_key"),
  status: text("status").notNull(),
  log: text("log").notNull(),
  createdAt: created(),
}, (t) => [uniqueIndex("workflow_runs_dedupe_uq").on(t.workflowId, t.dedupeKey)]);

export const messages = pgTable("messages", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  channel: channelEnum("channel").notNull(),
  category: text("category").default("UTILITY").notNull(),
  to: text("to").notNull(),
  toName: text("to_name"),
  body: text("body").notNull(),
  status: messageStatusEnum("status").default("QUEUED").notNull(),
  error: text("error"),
  providerId: text("provider_id"),
  customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
  createdAt: created(),
}, (t) => [index("messages_company_idx").on(t.companyId, t.createdAt)]);

export const auditLogs = pgTable("audit_logs", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  userId: text("user_id"),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  meta: jsonb("meta"),
  createdAt: created(),
}, (t) => [index("audit_company_idx").on(t.companyId, t.createdAt)]);

// ---------- Incentives ----------
// type: PRODUCT_PCT | TARGET_BONUS | ABOVE_TARGET_PCT | SLAB | ATTENDANCE | COLLECTION | DELIVERY_TAT | MANUAL
export const incentiveRules = pgTable("incentive_rules", {
  id: id(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type").notNull(),
  appliesTo: text("applies_to").default("SALES").notNull(), // ALL | SALES | DELIVERY | ADMIN | MANAGER | designation:<name>
  scopeType: text("scope_type").default("ALL").notNull(),   // ALL | BRAND | CATEGORY | PRODUCT
  scopeValue: text("scope_value"),
  pct: doublePrecision("pct"),            // % of sales value
  amount: doublePrecision("amount"),      // fixed amount
  threshold: doublePrecision("threshold"),// sales target / collection % / delivery hours
  partialAmount: doublePrecision("partial_amount"), // e.g. attendance with 1 day leave
  windowDays: integer("window_days"),     // slab period, e.g. 10 days
  split: text("split"),                   // e.g. "50,25,25"
  active: boolean("active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: created(),
}, (t) => [index("incentive_rules_company_idx").on(t.companyId)]);

export const incentiveAwards = pgTable("incentive_awards", {
  id: id(),
  ruleId: text("rule_id").notNull().references(() => incentiveRules.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  month: text("month").notNull(),
  approved: boolean("approved").default(true).notNull(),
}, (t) => [uniqueIndex("incentive_awards_uq").on(t.ruleId, t.userId, t.month)]);

// ---------- Platform (super admin) billing ----------
export type PlatformItem = { description: string; qty: number; price: number };
export const platformInvoices = pgTable("platform_invoices", {
  id: id(),
  number: text("number").notNull(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  issueDate: timestamp("issue_date", { withTimezone: true }).defaultNow().notNull(),
  items: jsonb("items").$type<PlatformItem[]>().default([]).notNull(),
  discount: doublePrecision("discount").default(0).notNull(),
  taxPct: doublePrecision("tax_pct").default(18).notNull(),
  total: doublePrecision("total").default(0).notNull(),
  status: text("status").default("UNPAID").notNull(), // UNPAID | PAID | FREE | CANCELLED
  paidAt: timestamp("paid_at", { withTimezone: true }),
  paymentMethod: text("payment_method"),
  reference: text("reference"),
  notes: text("notes"),
  billTo: jsonb("bill_to").$type<BillTo>(),
  period: text("period"),
  dueDate: timestamp("due_date", { withTimezone: true }),
  amountPaid: doublePrecision("amount_paid").default(0).notNull(),
  createdAt: created(),
}, (t) => [uniqueIndex("platform_invoices_number_uq").on(t.number)]);

export type BillTo = { name?: string; contact?: string; address?: string; state?: string; gstin?: string; phone?: string; email?: string };
export type SellerInfo = { name?: string; address?: string; state?: string; gstin?: string; pan?: string; phone?: string; email?: string; bankName?: string; accountName?: string; accountNo?: string; ifsc?: string; upi?: string; sac?: string; terms?: string; signatory?: string };

/** Single-row settings for the platform owner (your company details printed on every receipt). */
export const platformSettings = pgTable("platform_settings", {
  id: text("id").primaryKey(),
  seller: jsonb("seller").$type<SellerInfo>().default({}).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type WfCondition = { field: string; op: "eq" | "neq" | "gt" | "lt" | "contains"; value: string };
export type WfAction =
  | { type: "SEND_WHATSAPP"; to: "customer" | "rep" | "manager"; template: string; category?: "UTILITY" | "MARKETING" }
  | { type: "AI_CALL"; to: "customer" | "rep" | "manager"; script: string }
  | { type: "CREATE_TASK"; title: string; assignTo: "owner" | "manager"; dueInDays: number }
  | { type: "SET_LEAD_STATUS"; status: string };

// ---------- relations (used by db.query.*) ----------
export const companiesRelations = relations(companies, ({ many }) => ({ users: many(users), platformInvoices: many(platformInvoices) }));
export const usersRelations = relations(users, ({ one }) => ({
  company: one(companies, { fields: [users.companyId], references: [companies.id] }),
  manager: one(users, { fields: [users.managerId], references: [users.id] }),
}));
export const leadsRelations = relations(leads, ({ one }) => ({
  owner: one(users, { fields: [leads.ownerId], references: [users.id] }),
}));
export const customersRelations = relations(customers, ({ one, many }) => ({
  owner: one(users, { fields: [customers.ownerId], references: [users.id] }),
  orders: many(orders),
  invoices: many(invoices),
  visits: many(visits),
}));
export const productsRelations = relations(products, ({ many }) => ({ items: many(orderItems) }));
export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  rep: one(users, { fields: [orders.repId], references: [users.id] }),
  deliveryUser: one(users, { fields: [orders.deliveryUserId], references: [users.id] }),
  items: many(orderItems),
  invoice: one(invoices, { fields: [orders.id], references: [invoices.orderId] }),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));
export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  customer: one(customers, { fields: [invoices.customerId], references: [customers.id] }),
  order: one(orders, { fields: [invoices.orderId], references: [orders.id] }),
  payments: many(payments),
}));
export const paymentsRelations = relations(payments, ({ one }) => ({
  invoice: one(invoices, { fields: [payments.invoiceId], references: [invoices.id] }),
}));
export const beatsRelations = relations(beats, ({ one, many }) => ({
  rep: one(users, { fields: [beats.repId], references: [users.id] }),
  stops: many(beatStops),
}));
export const beatStopsRelations = relations(beatStops, ({ one }) => ({
  beat: one(beats, { fields: [beatStops.beatId], references: [beats.id] }),
  customer: one(customers, { fields: [beatStops.customerId], references: [customers.id] }),
}));
export const visitsRelations = relations(visits, ({ one }) => ({
  rep: one(users, { fields: [visits.repId], references: [users.id] }),
  customer: one(customers, { fields: [visits.customerId], references: [customers.id] }),
}));
export const targetsRelations = relations(targets, ({ one }) => ({
  user: one(users, { fields: [targets.userId], references: [users.id] }),
}));
export const tasksRelations = relations(tasks, ({ one }) => ({
  assignee: one(users, { fields: [tasks.assigneeId], references: [users.id] }),
  customer: one(customers, { fields: [tasks.customerId], references: [customers.id] }),
  lead: one(leads, { fields: [tasks.leadId], references: [leads.id] }),
}));
export const activitiesRelations = relations(activities, ({ one }) => ({
  user: one(users, { fields: [activities.userId], references: [users.id] }),
}));
export const workflowsRelations = relations(workflows, ({ many }) => ({ runs: many(workflowRuns) }));
export const workflowRunsRelations = relations(workflowRuns, ({ one }) => ({
  workflow: one(workflows, { fields: [workflowRuns.workflowId], references: [workflows.id] }),
}));
export const incentiveRulesRelations = relations(incentiveRules, ({ many }) => ({ awards: many(incentiveAwards) }));
export const incentiveAwardsRelations = relations(incentiveAwards, ({ one }) => ({
  rule: one(incentiveRules, { fields: [incentiveAwards.ruleId], references: [incentiveRules.id] }),
}));
export const platformInvoicesRelations = relations(platformInvoices, ({ one }) => ({
  company: one(companies, { fields: [platformInvoices.companyId], references: [companies.id] }),
}));
export const attendancesRelations = relations(attendances, ({ one }) => ({
  user: one(users, { fields: [attendances.userId], references: [users.id] }),
}));
