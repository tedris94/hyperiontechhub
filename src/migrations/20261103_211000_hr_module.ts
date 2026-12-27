import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Hyperion internal HR: employees + leave requests, and hr.manage capability enum value.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TYPE "public"."enum_dashboard_roles_capabilities_key" ADD VALUE IF NOT EXISTS 'hr.manage';
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `)

  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_employees_employment_type" AS ENUM('full_time', 'part_time', 'contract', 'intern');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_employees_status" AS ENUM('onboarding', 'active', 'on_leave', 'terminated');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_leave_requests_leave_type" AS ENUM('annual', 'sick', 'unpaid', 'other');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_leave_requests_status" AS ENUM('pending', 'approved', 'rejected', 'cancelled');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "employees" (
      "id" serial PRIMARY KEY NOT NULL,
      "full_name" varchar NOT NULL,
      "email" varchar NOT NULL,
      "phone" varchar,
      "employee_code" varchar,
      "job_title" varchar NOT NULL,
      "department" varchar NOT NULL,
      "employment_type" "enum_employees_employment_type" DEFAULT 'full_time',
      "status" "enum_employees_status" DEFAULT 'onboarding',
      "start_date" timestamp(3) with time zone NOT NULL,
      "end_date" timestamp(3) with time zone,
      "application_id" integer,
      "user_id" integer,
      "manager_id" integer,
      "work_location" varchar,
      "notes" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `)

  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "employees_email_idx" ON "employees" USING btree ("email");
  `)
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "employees_employee_code_idx" ON "employees" USING btree ("employee_code");
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "employees_onboarding_tasks" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "due_date" timestamp(3) with time zone,
      "completed" boolean DEFAULT false,
      "completed_at" timestamp(3) with time zone
    );
  `)

  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "employees_onboarding_tasks"
        ADD CONSTRAINT "employees_onboarding_tasks_parent_id_fk"
        FOREIGN KEY ("_parent_id") REFERENCES "public"."employees"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "employees_onboarding_tasks_order_idx"
      ON "employees_onboarding_tasks" USING btree ("_order");
  `)
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "employees_onboarding_tasks_parent_id_idx"
      ON "employees_onboarding_tasks" USING btree ("_parent_id");
  `)

  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "employees"
        ADD CONSTRAINT "employees_application_id_applications_id_fk"
        FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id")
        ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "employees"
        ADD CONSTRAINT "employees_user_id_users_id_fk"
        FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
        ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "employees"
        ADD CONSTRAINT "employees_manager_id_employees_id_fk"
        FOREIGN KEY ("manager_id") REFERENCES "public"."employees"("id")
        ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "leave_requests" (
      "id" serial PRIMARY KEY NOT NULL,
      "employee_id" integer NOT NULL,
      "leave_type" "enum_leave_requests_leave_type" DEFAULT 'annual',
      "start_date" timestamp(3) with time zone NOT NULL,
      "end_date" timestamp(3) with time zone NOT NULL,
      "reason" varchar,
      "status" "enum_leave_requests_status" DEFAULT 'pending',
      "decision_note" varchar,
      "decided_by" varchar,
      "decided_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `)

  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "leave_requests"
        ADD CONSTRAINT "leave_requests_employee_id_employees_id_fk"
        FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
  `)

  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "leave_requests_employee_id_idx"
      ON "leave_requests" USING btree ("employee_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "leave_requests" CASCADE;`)
  await db.execute(sql`DROP TABLE IF EXISTS "employees_onboarding_tasks" CASCADE;`)
  await db.execute(sql`DROP TABLE IF EXISTS "employees" CASCADE;`)
}
