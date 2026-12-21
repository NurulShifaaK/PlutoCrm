// Plans: one codebase, features switched on per company plan.
export type PlanId = "BASIC" | "PRO" | "PROMAX" | "CUSTOM";

export const FEATURES = {
  crm: "Customers, leads, tasks",
  orders: "Orders & GST invoices",
  fieldApp: "Field app (offline, GPS check-in)",
  whatsappConfirm: "WhatsApp confirmations",
  beats: "Beats & route planning",
  liveMap: "Live rep map",
  targets: "Targets & incentives",
  fraud: "Fake GPS / visit checks",
  workflowBuilder: "Custom workflow builder",
  whatsappReminders: "WhatsApp reminders & reports",
  import: "Excel / Zoho / Tally import",
  distributors: "Distributors & stock",
  ai: "AI routes & smart suggestions",
  aiCalls: "AI voice calls",
  multiBranch: "Zone / area managers",
  api: "API, custom modules",
} as const;
export type Feature = keyof typeof FEATURES;

const BASIC: Feature[] = ["crm", "orders", "fieldApp", "whatsappConfirm", "import"];
const PRO: Feature[] = [...BASIC, "beats", "liveMap", "targets", "fraud", "workflowBuilder", "whatsappReminders"];
const PROMAX: Feature[] = [...PRO, "distributors", "ai", "aiCalls", "multiBranch"];
const CUSTOM: Feature[] = [...PROMAX, "api"];

export const PLANS: Record<PlanId, { name: string; price: string; users: string; features: Feature[] }> = {
  BASIC: { name: "Basic", price: "One-time licence", users: "Small teams (5–30 people)", features: BASIC },
  PRO: { name: "Pro", price: "One-time licence", users: "Growing teams (30–200 people)", features: PRO },
  PROMAX: { name: "Pro Max", price: "One-time licence", users: "Large teams (200+ people)", features: PROMAX },
  CUSTOM: { name: "Custom", price: "Tailored quote", users: "Enterprises & special workflows", features: CUSTOM },
};

export function hasFeature(plan: PlanId, f: Feature) {
  return PLANS[plan].features.includes(f);
}

export function requiredPlan(f: Feature): PlanId {
  return (["BASIC", "PRO", "PROMAX", "CUSTOM"] as PlanId[]).find((p) => PLANS[p].features.includes(f))!;
}
