import { loadProjectEnv } from './loadEnv.js'
import { prepareDatabaseUri } from './resolveDbUri.js'
import { readFile } from 'fs/promises'
import path from 'path'
import {
  ensureAllPayloadRelColumns,
  ensureIdstudioAssetFileDataColumn,
} from './ensurePayloadRelColumns.js'
import { seedIdStudio } from '../src/lib/idstudio/seed.ts'

async function main() {
  const root = loadProjectEnv()
  process.chdir(root)
  delete process.env.PAYLOAD_MIGRATING
  // Never schema-push during seed (shared DB with ICMS/EduSuite).
  process.env.PAYLOAD_DB_PUSH = '0'
  process.env.DATABASE_URI = await prepareDatabaseUri(process.env.DATABASE_URI!)
  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config, key: `seed-idstudio:${Date.now()}` })
  const adapter = payload.db as Parameters<typeof ensureAllPayloadRelColumns>[0]
  await ensureAllPayloadRelColumns(
    adapter,
    payload.config.collections.map((c) => c.slug),
  )
  await ensureIdstudioAssetFileDataColumn(adapter)
  console.log('Seeding Hyperion ID Studio…')
  const result = await seedIdStudio(payload)
  console.log('Seeded orgs:', result.orgs)

  const assets = await payload.find({
    collection: 'idstudio-assets',
    limit: 500,
    overrideAccess: true,
  })
  const storageRoot = process.env.IDSTUDIO_STORAGE_DIR || path.join(root, 'storage')
  let backfilled = 0
  for (const asset of assets.docs) {
    const row = asset as { id: number | string; storageKey?: string; fileData?: string | null }
    if (row.fileData || !row.storageKey) continue
    try {
      const bytes = await readFile(path.join(storageRoot, row.storageKey))
      await payload.update({
        collection: 'idstudio-assets',
        id: row.id,
        data: { fileData: bytes.toString('base64') },
        overrideAccess: true,
        overrideLock: true,
      })
      backfilled++
    } catch (err) {
      console.warn(`Could not backfill asset ${row.id}:`, err instanceof Error ? err.message : err)
    }
  }
  if (backfilled) console.log(`Backfilled file data for ${backfilled} asset(s).`)
  console.log('ID Studio seed complete.')
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
