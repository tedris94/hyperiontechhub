/**
 * Seed a dedicated ICMS standalone unit (locked tenant + memberships).
 *
 * Usage:
 *   npx tsx scripts/seedIcmsStandalone.ts
 *
 * Honours ICMS_TENANT_SLUG (defaults to anas-bn-malik). First productised unit
 * uses the Anas tenant seed; other slugs still get Anas-shaped content until
 * a centre-specific seed pack is added.
 */
import { getTableConfig } from 'drizzle-orm/pg-core'
import type { Payload } from 'payload'
import { loadProjectEnv } from './loadEnv.js'
import { prepareDatabaseUri } from './resolveDbUri.js'
import {
  ensureOwnerMembership,
  ensureIcmsDemoMemberships,
  seedTenantDemoContent,
  upsertAnasTenant,
} from '../src/lib/icms/seed.ts'
import { getIcmsStandaloneTenantSlug, isIcmsStandalone } from '../src/lib/icms/standalone.ts'

type RelAdapter = {
  tables: Record<string, unknown>
  drizzle: unknown
  execute: (args: { drizzle: unknown; raw: string }) => Promise<{ rows?: Array<Record<string, unknown>> }>
}

/**
 * Full Payload config queries every polymorphic rel column on document update.
 * Migrations create the early columns; later collections (HR, EduSuite, ID Studio)
 * never ALTER these tables, so lock checks fail with "column does not exist".
 * Add the missing integer columns without Drizzle's enum create/rename prompt.
 */
async function ensureRelationshipColumns(payload: Payload) {
  const adapter = payload.db as unknown as RelAdapter
  const relTables = ['payload_locked_documents_rels', 'payload_preferences_rels'] as const

  for (const relTable of relTables) {
    const drizzleTable = adapter.tables[relTable]
    if (!drizzleTable) continue

    const exists = await adapter.execute({
      drizzle: adapter.drizzle,
      raw: `SELECT to_regclass('public.${relTable}') AS name`,
    })
    if (!exists.rows?.[0]?.name) {
      console.log(`Skip ${relTable} (table not present).`)
      continue
    }

    const existingCols = await adapter.execute({
      drizzle: adapter.drizzle,
      raw: `SELECT column_name AS name FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = '${relTable}'`,
    })
    const have = new Set((existingCols.rows || []).map((r) => String(r.name || '')).filter(Boolean))
    const { columns } = getTableConfig(drizzleTable as Parameters<typeof getTableConfig>[0])

    let added = 0
    for (const col of columns) {
      if (!col.name.endsWith('_id') || have.has(col.name)) continue
      await adapter.execute({
        drizzle: adapter.drizzle,
        raw: `ALTER TABLE "${relTable}" ADD COLUMN IF NOT EXISTS "${col.name}" integer;`,
      })
      added++
      console.log(`  + ${relTable}.${col.name}`)
    }
    console.log(
      added ? `${relTable}: added ${added} relationship column(s).` : `${relTable}: relationship columns complete.`,
    )
  }
}

async function ensureIcmsPageKeyEnum(payload: Payload) {
  const adapter = payload.db as unknown as RelAdapter
  for (const value of ['terms', 'privacy']) {
    try {
      await adapter.execute({
        drizzle: adapter.drizzle,
        raw: `ALTER TYPE "public"."enum_icms_pages_page_key" ADD VALUE IF NOT EXISTS '${value}'`,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      if (!/already exists|duplicate|undefined_object/i.test(msg)) throw err
    }
  }
  console.log('ICMS pageKey enum: terms/privacy ensured')
}

async function ensureStandaloneSuperAdmin(payload: Payload) {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL || 'superadmin@hyperiontechhub.com'
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD || 'demo1234'
  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.totalDocs > 0) {
    console.log('Super admin already exists:', email)
    return
  }
  await payload.create({
    collection: 'users',
    data: { email, password, fullName: 'Super Admin', role: 'super_admin' },
    overrideAccess: true,
  })
  console.log('Created super admin:', email)
}

async function getPayloadForSeed() {
  const root = loadProjectEnv()
  process.chdir(root)
  delete process.env.PAYLOAD_MIGRATING
  // Never interactive-push during seed (cPanel/CI hang on enum prompts).
  process.env.PAYLOAD_DB_PUSH = '0'
  process.env.DATABASE_URI = await prepareDatabaseUri(process.env.DATABASE_URI!)
  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  return getPayload({ config, key: `seed-icms-standalone:${Date.now()}` })
}

async function main() {
  if (!process.env.DATABASE_URI) {
    console.error('DATABASE_URI is required to seed a standalone ICMS unit.')
    process.exit(1)
  }

  const slug = getIcmsStandaloneTenantSlug()
  console.log(
    `Seeding ICMS standalone unit slug=${slug} (env standalone=${isIcmsStandalone()})…`,
  )

  const payload = await getPayloadForSeed()
  await ensureRelationshipColumns(payload)
  await ensureIcmsPageKeyEnum(payload)
  await ensureStandaloneSuperAdmin(payload)
  const tenantId = await upsertAnasTenant(payload)
  console.log('Tenant upserted:', tenantId)

  await seedTenantDemoContent(payload, tenantId, { clear: true })
  console.log('Demo content seeded')

  await ensureOwnerMembership(payload, tenantId)
  console.log('Owner membership ensured')
  await ensureIcmsDemoMemberships(payload, tenantId)
  console.log('ICMS demo memberships ensured')

  console.log('Standalone seed complete.')
  console.log(`  Public (root): /   when ICMS_PUBLIC_AT_ROOT=true`)
  console.log(`  Hidden admin:  /icms/admin/${slug}`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
