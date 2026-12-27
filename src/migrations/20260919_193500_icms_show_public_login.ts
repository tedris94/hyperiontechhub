import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/** Toggle for Login link on public ICMS tenant header. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      IF to_regclass('public.icms_tenants') IS NOT NULL THEN
        ALTER TABLE "icms_tenants"
          ADD COLUMN IF NOT EXISTS "show_public_login" boolean DEFAULT true;
        UPDATE "icms_tenants"
        SET "show_public_login" = false
        WHERE "slug" = 'anas-bn-malik';
      END IF;
    END $$;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      IF to_regclass('public.icms_tenants') IS NOT NULL THEN
        ALTER TABLE "icms_tenants" DROP COLUMN IF EXISTS "show_public_login";
      END IF;
    END $$;
  `)
}
