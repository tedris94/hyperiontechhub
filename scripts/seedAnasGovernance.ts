/**
 * Add Anas governance committee types and publish the current rosters.
 * Safe to re-run: existing members of a committee type are left unchanged.
 *
 *   npx tsx scripts/seedAnasGovernance.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import dotenv from 'dotenv'
import { loadProjectEnv } from './loadEnv.js'
import { prepareDatabaseUri } from './resolveDbUri.js'
import {
  ANAS_BOARD,
  ANAS_DAWAH_MEMBERS,
  ANAS_FINANCE_COMMITTEE,
  ANAS_ISLAMIYA_BOARD,
  ANAS_LEADERS,
  ANAS_RAMADAN_MEMBERS,
  ANAS_MANAGEMENT,
  ANAS_WAQF_TRUSTEES,
  ANAS_WOMEN_DAWAH,
  ANAS_ZAKAH,
  type RosterPerson,
} from '../src/lib/icms/anas-governance.ts'

const NEW_TYPES = [
  'board',
  'management',
  'dawah',
  'women-dawah',
  'ramadan',
  'zakah',
  'islamiya',
  'waqf-trustees',
] as const

const DEMO_COMMITTEE_NAMES = [
  'Alhaji Musa Abdullahi',
  'Hajia Zainab Ibrahim',
  'Ustadh Khalid Garba',
  'Hajia Maryam Usman',
  'Engr. Yusuf Abdulkareem',
  'Mallama Fatima Sani',
  'Mallam Sani Bello',
  'Alhaji Ibrahim Dantata',
]

const DEMO_LEADER_NAMES = [
  'Imam Abdullahi Yusuf',
  'Ustadh Ibrahim Musa',
  'Alhaji Suleiman Bello',
  'Hajia Amina Lawal',
  'Engr. Yusuf Abdulkareem',
  'Mallama Fatima Sani',
]

const ROSTERS: { type: string; members: RosterPerson[]; termStart?: string }[] = [
  { type: 'board', members: ANAS_BOARD.members },
  { type: 'management', members: ANAS_MANAGEMENT.members },
  { type: 'dawah', members: ANAS_DAWAH_MEMBERS },
  { type: 'women-dawah', members: ANAS_WOMEN_DAWAH.members },
  { type: 'ramadan', members: ANAS_RAMADAN_MEMBERS },
  { type: 'zakah', members: ANAS_ZAKAH.members, termStart: '2026-02-01' },
  { type: 'islamiya', members: ANAS_ISLAMIYA_BOARD.members },
  { type: 'finance', members: ANAS_FINANCE_COMMITTEE.members },
  { type: 'waqf-trustees', members: ANAS_WAQF_TRUSTEES.members },
]

type ExecAdapter = {
  drizzle: unknown
  execute: (args: { drizzle: unknown; raw: string }) => Promise<{ rows?: Array<Record<string, unknown>> }>
}

async function main() {
  const root = loadProjectEnv()
  dotenv.config({ path: path.join(root, '.env.production.local') })
  const selectorPath = '/home/hypevjuq/.cl.selector/node-selector.json'
  if (fs.existsSync(selectorPath)) {
    const selector = JSON.parse(fs.readFileSync(selectorPath, 'utf8')) as {
      'anasbnmalikic.org'?: { env_vars?: Record<string, string> }
    }
    Object.assign(process.env, selector['anasbnmalikic.org']?.env_vars || {})
  }
  process.env.NODE_ENV = 'development'
  process.env.PAYLOAD_DB_PUSH = '0'
  process.env.PAYLOAD_SKIP_PROD_MIGRATIONS = '1'
  process.env.DATABASE_URI = await prepareDatabaseUri(process.env.DATABASE_URI!)

  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config, key: `anas-governance:${Date.now()}` })
  const adapter = payload.db as unknown as ExecAdapter

  const enumRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT t.typname AS name
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = 'public'
        AND t.typtype = 'e'
        AND t.typname = 'enum_icms_committee_members_committee_type'`,
  })
  const enumName = enumRows.rows?.[0]?.name ? String(enumRows.rows[0].name) : ''
  if (enumName) {
    for (const value of NEW_TYPES) {
      await adapter.execute({
        drizzle: adapter.drizzle,
        raw: `ALTER TYPE "public"."${enumName}" ADD VALUE IF NOT EXISTS '${value}'`,
      })
      console.log(`enum ${enumName}: ${value}`)
    }
  } else {
    console.log('No committee type enum found; select column can store the new values.')
  }

  const tenants = await payload.find({
    collection: 'icms-tenants',
    where: { slug: { equals: 'anas-bn-malik' } },
    limit: 1,
    overrideAccess: true,
  })
  const tenant = tenants.docs[0]
  if (!tenant) throw new Error('Tenant anas-bn-malik was not found')
  const tenantId = tenant.id

  const existingMembers = await payload.find({
    collection: 'icms-committee-members',
    where: { tenant: { equals: tenantId } },
    limit: 500,
    overrideAccess: true,
  })
  for (const doc of existingMembers.docs) {
    if (DEMO_COMMITTEE_NAMES.includes(String(doc.name))) {
      await payload.delete({
        collection: 'icms-committee-members',
        id: doc.id,
        overrideAccess: true,
      })
      console.log(`removed demo committee member ${doc.name}`)
    }
  }

  for (const roster of ROSTERS) {
    const current = await payload.find({
      collection: 'icms-committee-members',
      where: {
        and: [{ tenant: { equals: tenantId } }, { committeeType: { equals: roster.type } }],
      },
      limit: 1,
      overrideAccess: true,
    })
    if (current.totalDocs > 0) {
      console.log(`keep existing ${roster.type} roster (${current.totalDocs}+)`)
      continue
    }
    for (const [index, person] of roster.members.entries()) {
      await payload.create({
        collection: 'icms-committee-members',
        data: {
          tenant: tenantId,
          name: person.name,
          roleTitle: person.role,
          committeeType: roster.type,
          status: 'active',
          bio: person.note || undefined,
          termStart: roster.termStart,
          sortOrder: index,
          showOnPublic: true,
        },
        overrideAccess: true,
      })
    }
    console.log(`seeded ${roster.members.length} ${roster.type} member(s)`)
  }

  const leaders = await payload.find({
    collection: 'icms-leaders',
    where: { tenant: { equals: tenantId } },
    limit: 100,
    overrideAccess: true,
  })
  for (const doc of leaders.docs) {
    if (DEMO_LEADER_NAMES.includes(String(doc.name))) {
      await payload.delete({ collection: 'icms-leaders', id: doc.id, overrideAccess: true })
      console.log(`removed demo leader ${doc.name}`)
    }
  }
  const remainingLeaders = await payload.find({
    collection: 'icms-leaders',
    where: { tenant: { equals: tenantId } },
    limit: 100,
    overrideAccess: true,
  })
  if (remainingLeaders.totalDocs === 0) {
    for (const [index, leader] of ANAS_LEADERS.entries()) {
      await payload.create({
        collection: 'icms-leaders',
        data: {
          tenant: tenantId,
          name: leader.name,
          roleTitle: leader.role,
          category: leader.category,
          bio: leader.bio,
          sortOrder: index,
        },
        overrideAccess: true,
      })
    }
    console.log(`seeded ${ANAS_LEADERS.length} leader(s)`)
  } else {
    console.log(`keep existing leadership roster (${remainingLeaders.totalDocs})`)
  }

  const pages = await payload.find({
    collection: 'icms-pages',
    where: {
      and: [{ tenant: { equals: tenantId } }, { pageKey: { equals: 'zakah' } }],
    },
    limit: 1,
    overrideAccess: true,
  })
  const zakahPage = pages.docs[0]
  if (zakahPage && (!zakahPage.heroTitle || zakahPage.heroTitle === 'Zakah')) {
    await payload.update({
      collection: 'icms-pages',
      id: zakahPage.id,
      data: {
        heroTitle: ANAS_ZAKAH.heroTitle,
        heroSubtitle: ANAS_ZAKAH.heroSubtitle,
        introHeading: ANAS_ZAKAH.introHeading,
        introBody: ANAS_ZAKAH.introBody,
      },
      overrideAccess: true,
    })
    console.log('updated zakah page headings')
  }

  console.log('Governance seed complete')
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
