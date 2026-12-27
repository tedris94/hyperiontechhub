import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Careers ATS: interview/offer application statuses, remap approved→offer,
 * and jobs.responsibilities array table.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TYPE "public"."enum_applications_status" ADD VALUE IF NOT EXISTS 'interview';
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `)

  await db.execute(sql`
    DO $$ BEGIN
      ALTER TYPE "public"."enum_applications_status" ADD VALUE IF NOT EXISTS 'offer';
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `)

  // Remap approved → offer in app layer (normalizeApplicationStatus). Avoid UPDATE here:
  // Postgres forbids using a newly added enum value in the same transaction as ADD VALUE.

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "jobs_responsibilities" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "item" varchar NOT NULL
    );
  `)

  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE "jobs_responsibilities"
        ADD CONSTRAINT "jobs_responsibilities_parent_id_fk"
        FOREIGN KEY ("_parent_id") REFERENCES "public"."jobs"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `)

  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "jobs_responsibilities_order_idx"
      ON "jobs_responsibilities" USING btree ("_order");
  `)

  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "jobs_responsibilities_parent_id_idx"
      ON "jobs_responsibilities" USING btree ("_parent_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "jobs_responsibilities";
  `)
  // Postgres cannot easily remove enum values; leave interview/offer in place.
}
