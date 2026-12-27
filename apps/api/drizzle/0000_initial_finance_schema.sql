CREATE TABLE IF NOT EXISTS "budgets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"month_year" text NOT NULL,
	"scope" text DEFAULT 'personal' NOT NULL,
	"total_income_target" integer DEFAULT 0 NOT NULL,
	"category_caps" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "categories" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"color" text DEFAULT 'indigo' NOT NULL,
	"icon" text DEFAULT 'Tag' NOT NULL,
	"type" text DEFAULT 'expense' NOT NULL,
	"scope" text DEFAULT 'personal' NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cost_centers" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'household' NOT NULL,
	"icon" text DEFAULT 'Home' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "debts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"creditor" text NOT NULL,
	"category_id" uuid,
	"scope" text DEFAULT 'personal' NOT NULL,
	"type" text DEFAULT 'installments' NOT NULL,
	"installment_amount" integer DEFAULT 0 NOT NULL,
	"total_installments" integer DEFAULT 1 NOT NULL,
	"paid_installments" integer DEFAULT 0 NOT NULL,
	"total_amount" integer,
	"paid_amount" integer DEFAULT 0 NOT NULL,
	"interest_rate_monthly_bps" integer,
	"amortization_system" text DEFAULT 'none' NOT NULL,
	"start_month_year" text NOT NULL,
	"due_day" integer DEFAULT 10 NOT NULL,
	"notes" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "debts_due_day_range" CHECK ("debts"."due_day" BETWEEN 1 AND 31)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "members" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"avatar_color" text DEFAULT 'indigo' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "recurring_bill_skips" (
	"id" uuid PRIMARY KEY NOT NULL,
	"recurring_bill_id" uuid NOT NULL,
	"month_year" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "recurring_bills" (
	"id" uuid PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"category_id" uuid,
	"scope" text DEFAULT 'personal' NOT NULL,
	"expected_amount" integer NOT NULL,
	"due_day" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "recurring_bills_due_day_range" CHECK ("recurring_bills"."due_day" BETWEEN 1 AND 31),
	CONSTRAINT "recurring_bills_amount_positive" CHECK ("recurring_bills"."expected_amount" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"type" text DEFAULT 'expense' NOT NULL,
	"scope" text DEFAULT 'personal' NOT NULL,
	"amount" integer NOT NULL,
	"description" text NOT NULL,
	"category_id" uuid,
	"payment_method" text DEFAULT 'pix' NOT NULL,
	"member_id" uuid,
	"cost_center_id" uuid,
	"linked_transaction_id" uuid,
	"recurring_bill_id" uuid,
	"debt_id" uuid,
	"transaction_date" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "transactions_amount_positive" CHECK ("transactions"."amount" > 0)
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "debts" ADD CONSTRAINT "debts_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "recurring_bill_skips" ADD CONSTRAINT "recurring_bill_skips_recurring_bill_id_recurring_bills_id_fk" FOREIGN KEY ("recurring_bill_id") REFERENCES "public"."recurring_bills"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "recurring_bills" ADD CONSTRAINT "recurring_bills_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "transactions" ADD CONSTRAINT "transactions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "transactions" ADD CONSTRAINT "transactions_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "transactions" ADD CONSTRAINT "transactions_cost_center_id_cost_centers_id_fk" FOREIGN KEY ("cost_center_id") REFERENCES "public"."cost_centers"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "transactions" ADD CONSTRAINT "transactions_recurring_bill_id_recurring_bills_id_fk" FOREIGN KEY ("recurring_bill_id") REFERENCES "public"."recurring_bills"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "transactions" ADD CONSTRAINT "transactions_debt_id_debts_id_fk" FOREIGN KEY ("debt_id") REFERENCES "public"."debts"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "budgets_month_scope_uidx" ON "budgets" USING btree ("month_year","scope");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "categories_scope_type_idx" ON "categories" USING btree ("scope","type");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "debts_scope_active_idx" ON "debts" USING btree ("scope","is_active");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "recurring_bill_skips_bill_month_uidx" ON "recurring_bill_skips" USING btree ("recurring_bill_id","month_year");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recurring_bills_scope_active_idx" ON "recurring_bills" USING btree ("scope","is_active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "transactions_scope_date_idx" ON "transactions" USING btree ("scope","transaction_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "transactions_member_idx" ON "transactions" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "transactions_category_idx" ON "transactions" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "transactions_debt_idx" ON "transactions" USING btree ("debt_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "transactions_recurring_bill_idx" ON "transactions" USING btree ("recurring_bill_id");