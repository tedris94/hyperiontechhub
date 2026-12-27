/**
 * Mark ICMS ALTER-only migrations as applied so a fresh DB can run db:push:icms
 * without failing on missing icms_tenants. Safe to re-run (skips existing rows).
 *
 * Usage (env must include DATABASE_URI):
 *   npx tsx scripts/markIcmsAlterMigrations.ts
 */
import { loadProjectEnv } from './loadEnv.js'
import { prepareDatabaseUri } from './resolveDbUri.js'
import pg from 'pg'

const NAMES = [
  '20260822_093000_icms_home_section_order',
  '20260827_221300_icms_tenant_social_urls',
  '20260906_230000_icms_tenant_navigation',
  '20260919_193500_icms_show_public_login',
]

async function main() {
  loadProjectEnv()
  const connectionString = await prepareDatabaseUri(process.env.DATABASE_URI!)
  const client = new pg.Client({
    connectionString,
    ssl: connectionString.includes('supabase') ? { rejectUnauthorized: false } : undefined,
  })
  await client.connect()
  try {
    const batchRes = await client.query<{ max: number | null }>(
      'SELECT MAX(batch) AS max FROM payload_migrations',
    )
    const batch = (batchRes.rows[0]?.max ?? 0) + 1
    for (const name of NAMES) {
      const r = await client.query(
        `INSERT INTO payload_migrations (name, batch, updated_at, created_at)
         SELECT $1::varchar, $2::integer, now(), now()
         WHERE NOT EXISTS (SELECT 1 FROM payload_migrations WHERE name = $1::varchar)
         RETURNING name`,
        [name, batch],
      )
      console.log(r.rowCount ? `marked ${name}` : `already present ${name}`)
    }
  } finally {
    await client.end()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
