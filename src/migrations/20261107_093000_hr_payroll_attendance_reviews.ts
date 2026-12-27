import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "employees"
      ADD COLUMN IF NOT EXISTS "base_salary" numeric,
      ADD COLUMN IF NOT EXISTS "currency" varchar DEFAULT 'NGN',
      ADD COLUMN IF NOT EXISTS "bank_name" varchar,
      ADD COLUMN IF NOT EXISTS "bank_account" varchar,
      ADD COLUMN IF NOT EXISTS "bank_code" varchar,
      ADD COLUMN IF NOT EXISTS "hourly_rate" numeric;
  `)

  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_attendance_records_status" AS ENUM('open', 'closed', 'missing_clock_out', 'manual');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_attendance_records_source" AS ENUM('clock', 'manual');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_performance_reviews_status" AS ENUM('draft', 'submitted', 'acknowledged');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_payroll_runs_status" AS ENUM('draft', 'finalized', 'paid');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_payslips_status" AS ENUM('draft', 'finalized', 'paid');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "attendance_records" (
      "id" serial PRIMARY KEY NOT NULL,
      "employee_id" integer NOT NULL,
      "work_date" timestamp(3) with time zone NOT NULL,
      "clock_in" timestamp(3) with time zone NOT NULL,
      "clock_out" timestamp(3) with time zone,
      "status" "enum_attendance_records_status" DEFAULT 'open',
      "source" "enum_attendance_records_source" DEFAULT 'clock',
      "notes" varchar,
      "total_minutes" numeric,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `)
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "attendance_records"
        ADD CONSTRAINT "attendance_records_employee_id_employees_id_fk"
        FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "attendance_records_employee_id_idx"
      ON "attendance_records" USING btree ("employee_id");
  `)
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "attendance_records_work_date_idx"
      ON "attendance_records" USING btree ("work_date");
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "performance_reviews" (
      "id" serial PRIMARY KEY NOT NULL,
      "employee_id" integer NOT NULL,
      "reviewer_name" varchar NOT NULL,
      "period_label" varchar NOT NULL,
      "period_start" timestamp(3) with time zone NOT NULL,
      "period_end" timestamp(3) with time zone NOT NULL,
      "overall_rating" numeric NOT NULL,
      "strengths" varchar,
      "improvements" varchar,
      "goals" varchar,
      "status" "enum_performance_reviews_status" DEFAULT 'draft',
      "submitted_at" timestamp(3) with time zone,
      "acknowledged_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `)
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "performance_reviews"
        ADD CONSTRAINT "performance_reviews_employee_id_employees_id_fk"
        FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "performance_reviews_employee_id_idx"
      ON "performance_reviews" USING btree ("employee_id");
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "payroll_runs" (
      "id" serial PRIMARY KEY NOT NULL,
      "label" varchar NOT NULL,
      "period_start" timestamp(3) with time zone NOT NULL,
      "period_end" timestamp(3) with time zone NOT NULL,
      "status" "enum_payroll_runs_status" DEFAULT 'draft',
      "currency" varchar DEFAULT 'NGN',
      "notes" varchar,
      "finalized_at" timestamp(3) with time zone,
      "paid_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "payslips" (
      "id" serial PRIMARY KEY NOT NULL,
      "payroll_run_id" integer NOT NULL,
      "employee_id" integer NOT NULL,
      "base_salary" numeric NOT NULL,
      "allowances" numeric DEFAULT 0,
      "deductions" numeric DEFAULT 0,
      "overtime_hours" numeric DEFAULT 0,
      "overtime_pay" numeric DEFAULT 0,
      "attendance_days" numeric DEFAULT 0,
      "gross_pay" numeric NOT NULL,
      "net_pay" numeric NOT NULL,
      "currency" varchar DEFAULT 'NGN',
      "status" "enum_payslips_status" DEFAULT 'draft',
      "notes" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `)
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "payslips"
        ADD CONSTRAINT "payslips_payroll_run_id_payroll_runs_id_fk"
        FOREIGN KEY ("payroll_run_id") REFERENCES "public"."payroll_runs"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "payslips"
        ADD CONSTRAINT "payslips_employee_id_employees_id_fk"
        FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "payslips_payroll_run_id_idx"
      ON "payslips" USING btree ("payroll_run_id");
  `)
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "payslips_employee_id_idx"
      ON "payslips" USING btree ("employee_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "payslips" CASCADE;`)
  await db.execute(sql`DROP TABLE IF EXISTS "payroll_runs" CASCADE;`)
  await db.execute(sql`DROP TABLE IF EXISTS "performance_reviews" CASCADE;`)
  await db.execute(sql`DROP TABLE IF EXISTS "attendance_records" CASCADE;`)
  await db.execute(sql`
    ALTER TABLE "employees"
      DROP COLUMN IF EXISTS "base_salary",
      DROP COLUMN IF EXISTS "currency",
      DROP COLUMN IF EXISTS "bank_name",
      DROP COLUMN IF EXISTS "bank_account",
      DROP COLUMN IF EXISTS "bank_code",
      DROP COLUMN IF EXISTS "hourly_rate";
  `)
}
