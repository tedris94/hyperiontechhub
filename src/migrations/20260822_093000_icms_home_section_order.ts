import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Per-tenant homepage section order (JSON array of section ids). */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  // ICMS base tables come from `npm run db:push:icms` on fresh DBs — skip if not present yet.
  await db.execute(sql`
    DO $$ BEGIN
      IF to_regclass('public.icms_tenants') IS NOT NULL THEN
        ALTER TABLE "icms_tenants" ADD COLUMN IF NOT EXISTS "home_section_order" jsonb;
      END IF;
    END $$;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      IF to_regclass('public.icms_tenants') IS NOT NULL THEN
        ALTER TABLE "icms_tenants" DROP COLUMN IF EXISTS "home_section_order";
      END IF;
    END $$;
  `)
}
