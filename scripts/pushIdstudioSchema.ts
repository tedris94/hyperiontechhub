import { loadProjectEnv } from './loadEnv.js'
import { prepareDatabaseUri } from './resolveDbUri.js'

type ExecAdapter = {
  schema: Record<string, unknown>
  drizzle: unknown
  defaultDrizzleSnapshot: Record<string, unknown>
  requireDrizzleKit: () => {
    generateDrizzleJson: (schema: Record<string, unknown>) => Record<string, unknown>
    generateMigration: (prev: Record<string, unknown>, cur: Record<string, unknown>) => Promise<string[]>
  }
  execute: (args: { drizzle: unknown; raw: string }) => Promise<{ rows?: Array<Record<string, unknown>> }>
}

/**
 * Create-only sync for ID Studio tables/enums.
 * Skips objects that already exist; retries transient DB disconnects.
 * Never drops or alters non-idstudio objects.
 */
async function main() {
  const root = loadProjectEnv()
  process.chdir(root)
  delete process.env.PAYLOAD_MIGRATING
  process.env.NODE_ENV = process.env.NODE_ENV || 'development'
  process.env.PAYLOAD_DB_PUSH = '0'
  process.env.PAYLOAD_PUSH_SCOPE = 'idstudio'
  process.env.DATABASE_URI = await prepareDatabaseUri(process.env.DATABASE_URI!)

  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  console.log('Initializing Payload (create-only, ID Studio scope)…')
  const payload = await getPayload({ config, key: `create-idstudio:${Date.now()}` })
  const adapter = payload.db as ExecAdapter
  const { ensureIdstudioProductColumns: ensureColumnsEarly } = await import('./ensurePayloadRelColumns.js')
  await ensureColumnsEarly(adapter)

  const { generateDrizzleJson, generateMigration } = adapter.requireDrizzleKit()
  const idstudioOnly = filterSnapshotToIdstudio(generateDrizzleJson(adapter.schema))

  const tableCount = Object.keys((idstudioOnly.tables as object) || {}).length
  const enumCount = Object.keys((idstudioOnly.enums as object) || {}).length
  console.log(`ID Studio schema objects: ${tableCount} tables, ${enumCount} enums`)

  const existing = await loadExistingIdstudioObjects(adapter)
  console.log(
    `Already in DB: ${existing.enums.size} enums, ${existing.tables.size} tables, ${existing.indexes.size} indexes, ${existing.constraints.size} constraints`,
  )

  const statements = await generateMigration(adapter.defaultDrizzleSnapshot, idstudioOnly)
  const toRun = statements
    .map((s) => s.trim())
    .filter(Boolean)
    .filter(isIdstudioStatement)
    .filter((s) => !isDestructiveStatement(s))
    .filter((s) => !alreadyApplied(s, existing))

  if (!toRun.length) {
    console.log('Nothing to create — ID Studio schema already complete.')
  } else {
    console.log(`Applying ${toRun.length} missing create-only statement(s)…`)
    let ok = 0
    let skipped = 0
    for (let i = 0; i < toRun.length; i++) {
      const stmt = toRun[i]!
      const safe = makeIdempotent(stmt)
      const preview = stmt.replace(/\s+/g, ' ').slice(0, 100)
      try {
        await executeWithRetry(adapter, safe)
        ok++
        console.log(`  OK (${i + 1}/${toRun.length}): ${preview}${stmt.length > 100 ? '…' : ''}`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        if (/already exists|duplicate/i.test(msg)) {
          skipped++
          console.log(`  skip (exists): ${preview}${stmt.length > 100 ? '…' : ''}`)
          continue
        }
        console.error(`  FAIL: ${preview}`)
        throw err
      }
    }
    console.log(`Done: ${ok} applied, ${skipped} already existed.`)
  }

  // Shared Payload lock/prefs rel tables need one column per collection.
  // Create-only table filter skips these ALTERs — add them explicitly.
  const idstudioSlugs = payload.config.collections
    .map((c) => c.slug)
    .filter((s) => s.startsWith('idstudio-'))
  await ensurePayloadRelColumns(adapter, idstudioSlugs)
  // Runtime Payload loads every product collection; lock checks fail if HR/edu/icms
  // rel columns are missing even when only ID Studio tables were pushed.
  const { ensureAllPayloadRelColumns, ensureIdstudioAssetFileDataColumn, ensureIdstudioProductColumns } = await import(
    './ensurePayloadRelColumns.js'
  )
  await ensureAllPayloadRelColumns(
    adapter,
    payload.config.collections.map((c) => c.slug),
  )
  await ensureIdstudioAssetFileDataColumn(adapter)
  await ensureIdstudioProductColumns(adapter)

  console.log('ID Studio collections:', idstudioSlugs.join(', '))

  const r = await payload.find({
    collection: 'idstudio-organizations',
    limit: 1,
    overrideAccess: true,
  })
  console.log('idstudio-organizations table OK, docs:', r.totalDocs)
  process.exit(0)
}

type Existing = {
  enums: Set<string>
  tables: Set<string>
  indexes: Set<string>
  constraints: Set<string>
}

async function loadExistingIdstudioObjects(adapter: ExecAdapter): Promise<Existing> {
  const enums = new Set<string>()
  const tables = new Set<string>()
  const indexes = new Set<string>()
  const constraints = new Set<string>()

  const enumRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT t.typname AS name
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = 'public' AND t.typname LIKE 'enum_idstudio_%'`,
  })
  for (const row of enumRows.rows || []) {
    if (typeof row.name === 'string') enums.add(row.name)
  }

  const tableRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT tablename AS name FROM pg_tables
      WHERE schemaname = 'public' AND tablename LIKE 'idstudio_%'`,
  })
  for (const row of tableRows.rows || []) {
    if (typeof row.name === 'string') tables.add(row.name)
  }

  const indexRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT indexname AS name FROM pg_indexes
      WHERE schemaname = 'public' AND indexname LIKE 'idstudio_%'`,
  })
  for (const row of indexRows.rows || []) {
    if (typeof row.name === 'string') indexes.add(row.name)
  }

  const constraintRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT c.conname AS name
      FROM pg_constraint c
      JOIN pg_namespace n ON n.oid = c.connamespace
      WHERE n.nspname = 'public' AND c.conname LIKE 'idstudio_%'`,
  })
  for (const row of constraintRows.rows || []) {
    if (typeof row.name === 'string') constraints.add(row.name)
  }

  return { enums, tables, indexes, constraints }
}

function alreadyApplied(sql: string, existing: Existing): boolean {
  const typeMatch = sql.match(/CREATE\s+TYPE\s+(?:ONLY\s+)?(?:"public"\.)?"([^"]+)"/i)
  if (typeMatch?.[1] && existing.enums.has(typeMatch[1])) return true

  const tableMatch = sql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"public"\.)?"([^"]+)"/i)
  if (tableMatch?.[1] && existing.tables.has(tableMatch[1])) return true

  const indexMatch = sql.match(
    /CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"public"\.)?"([^"]+)"/i,
  )
  if (indexMatch?.[1] && existing.indexes.has(indexMatch[1])) return true

  const constraintMatch = sql.match(/ADD\s+CONSTRAINT\s+"([^"]+)"/i)
  if (constraintMatch?.[1] && existing.constraints.has(constraintMatch[1])) return true

  return false
}

async function executeWithRetry(adapter: ExecAdapter, raw: string, attempts = 4): Promise<void> {
  let lastErr: unknown
  for (let i = 1; i <= attempts; i++) {
    try {
      await adapter.execute({ drizzle: adapter.drizzle, raw })
      return
    } catch (err) {
      lastErr = err
      const msg = err instanceof Error ? err.message : String(err)
      const cause =
        err && typeof err === 'object' && 'cause' in err
          ? (err as { cause?: { code?: string; message?: string } }).cause
          : undefined
      const code = cause?.code || ''
      const transient =
        /ECONNRESET|ECONNREFUSED|ETIMEDOUT|connection terminated|Connection terminated|server closed the connection|too many connections/i.test(
          msg + (cause?.message || ''),
        ) || /ECONNRESET|ECONNREFUSED|ETIMEDOUT|57P01|53300/.test(code)

      if (!transient || i === attempts) throw err

      const waitMs = 500 * i * i
      console.log(`  retry ${i}/${attempts - 1} after ${waitMs}ms (${code || 'disconnect'})…`)
      await sleep(waitMs)
      // keep-alive ping so the pool can open a fresh client
      try {
        await adapter.execute({ drizzle: adapter.drizzle, raw: 'SELECT 1' })
      } catch {
        // ignore; next attempt will try again
      }
    }
  }
  throw lastErr
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function filterSnapshotToIdstudio(snapshot: Record<string, unknown>): Record<string, unknown> {
  const tablesIn = (snapshot.tables || {}) as Record<string, unknown>
  const enumsIn = (snapshot.enums || {}) as Record<string, unknown>
  const tables: Record<string, unknown> = {}
  const enums: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(tablesIn)) {
    if (/idstudio/i.test(k)) tables[k] = v
  }
  for (const [k, v] of Object.entries(enumsIn)) {
    if (/idstudio/i.test(k)) enums[k] = v
  }
  return {
    ...snapshot,
    tables,
    enums,
    policies: {},
    roles: {},
    views: {},
    sequences: filterKeyed(snapshot.sequences as Record<string, unknown> | undefined, /idstudio/i),
  }
}

function filterKeyed(
  obj: Record<string, unknown> | undefined,
  re: RegExp,
): Record<string, unknown> {
  if (!obj) return {}
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (re.test(k)) out[k] = v
  }
  return out
}

function isIdstudioStatement(sql: string): boolean {
  return /idstudio/i.test(sql)
}

function isDestructiveStatement(sql: string): boolean {
  const s = sql.trim().toUpperCase()
  return (
    s.startsWith('DROP ') ||
    s.includes(' DROP COLUMN') ||
    s.includes(' DROP CONSTRAINT') ||
    s.includes(' DROP TYPE') ||
    s.includes(' DROP TABLE') ||
    s.includes(' DROP INDEX') ||
    /\bDELETE FROM\b/.test(s) ||
    /\bTRUNCATE\b/.test(s)
  )
}

function makeIdempotent(sql: string): string {
  const trimmed = sql.trim().replace(/;?\s*$/, '')
  if (/^CREATE\s+TYPE\b/i.test(trimmed)) {
    return `DO $$ BEGIN ${trimmed}; EXCEPTION WHEN duplicate_object THEN NULL; END $$;`
  }
  if (/^CREATE\s+TABLE\b/i.test(trimmed) && !/IF\s+NOT\s+EXISTS/i.test(trimmed)) {
    return trimmed.replace(/^CREATE\s+TABLE\b/i, 'CREATE TABLE IF NOT EXISTS') + ';'
  }
  if (/^CREATE\s+UNIQUE\s+INDEX\b/i.test(trimmed) && !/IF\s+NOT\s+EXISTS/i.test(trimmed)) {
    return trimmed.replace(/^CREATE\s+UNIQUE\s+INDEX\b/i, 'CREATE UNIQUE INDEX IF NOT EXISTS') + ';'
  }
  if (/^CREATE\s+INDEX\b/i.test(trimmed) && !/IF\s+NOT\s+EXISTS/i.test(trimmed)) {
    return trimmed.replace(/^CREATE\s+INDEX\b/i, 'CREATE INDEX IF NOT EXISTS') + ';'
  }
  if (/^ALTER\s+TABLE\b/i.test(trimmed) && /ADD\s+CONSTRAINT\b/i.test(trimmed)) {
    return `DO $$ BEGIN ${trimmed}; EXCEPTION WHEN duplicate_object THEN NULL; END $$;`
  }
  return trimmed.endsWith(';') ? trimmed : `${trimmed};`
}

/**
 * Payload document-lock / preferences join tables need a nullable FK column
 * per collection. Without these, create/update fails at checkDocumentLockStatus.
 */
async function ensurePayloadRelColumns(adapter: ExecAdapter, slugs: string[]) {
  const relTables = ['payload_locked_documents_rels', 'payload_preferences_rels'] as const

  for (const relTable of relTables) {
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
    const colSet = new Set(
      (existingCols.rows || []).map((r) => String(r.name || '')).filter(Boolean),
    )

    let added = 0
    for (const slug of slugs) {
      const table = slug.replace(/-/g, '_')
      const col = `${table}_id`
      if (colSet.has(col)) continue

      const fk = `${relTable}_${table}_fk`
      const idx = `${relTable}_${col}_idx`

      await executeWithRetry(
        adapter,
        `ALTER TABLE "${relTable}" ADD COLUMN IF NOT EXISTS "${col}" integer;`,
      )
      await executeWithRetry(
        adapter,
        `DO $$ BEGIN
          ALTER TABLE "${relTable}" ADD CONSTRAINT "${fk}"
            FOREIGN KEY ("${col}") REFERENCES "public"."${table}"("id")
            ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
      )
      await executeWithRetry(
        adapter,
        `CREATE INDEX IF NOT EXISTS "${idx}" ON "${relTable}" USING btree ("${col}");`,
      )
      added++
      console.log(`  + ${relTable}.${col}`)
    }
    if (!added) console.log(`${relTable}: idstudio columns already present.`)
    else console.log(`${relTable}: added ${added} idstudio column(s).`)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
