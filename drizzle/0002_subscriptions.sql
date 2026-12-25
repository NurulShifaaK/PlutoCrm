CREATE TABLE "platform_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"seller" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "billing_period" text DEFAULT 'LIFETIME' NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "valid_from" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "valid_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "platform_invoices" ADD COLUMN "bill_to" jsonb;--> statement-breakpoint
ALTER TABLE "platform_invoices" ADD COLUMN "period" text;--> statement-breakpoint
ALTER TABLE "platform_invoices" ADD COLUMN "due_date" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "platform_invoices" ADD COLUMN "amount_paid" double precision DEFAULT 0 NOT NULL;