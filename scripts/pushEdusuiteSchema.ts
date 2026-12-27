import { loadProjectEnv } from './loadEnv.js'
import { prepareDatabaseUri } from './resolveDbUri.js'
import { ensureAllPayloadRelColumns } from './ensurePayloadRelColumns.js'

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

type SnapshotColumn = {
  name?: string
  type?: string
  typeSchema?: string
  notNull?: boolean
  default?: unknown
  primaryKey?: boolean
}

type SnapshotTable = {
  name?: string
  columns?: Record<string, SnapshotColumn>
}

/**
 * Create/add-only EduSuite schema sync.
 * Avoids drizzle-kit interactive "create or rename enum?" prompts on the shared DB.
 */
async function main() {
  const root = loadProjectEnv()
  process.chdir(root)
  delete process.env.PAYLOAD_MIGRATING
  process.env.NODE_ENV = 'development'
  process.env.PAYLOAD_DB_PUSH = '0'
  process.env.PAYLOAD_SKIP_PROD_MIGRATIONS = '1'
  process.env.PAYLOAD_PUSH_SCOPE = 'edusuite'
  process.env.DATABASE_URI = await prepareDatabaseUri(process.env.DATABASE_URI!)

  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  console.log('Initializing Payload (create/add-only, EduSuite scope)…')
  const payload = await getPayload({ config, key: `create-edusuite:${Date.now()}` })
  const adapter = payload.db as ExecAdapter

  const { generateDrizzleJson, generateMigration } = adapter.requireDrizzleKit()
  const eduOnly = filterSnapshotToEdu(generateDrizzleJson(adapter.schema))
  const tableCount = Object.keys((eduOnly.tables as object) || {}).length
  const enumCount = Object.keys((eduOnly.enums as object) || {}).length
  console.log(`EduSuite schema objects: ${tableCount} tables, ${enumCount} enums`)

  const existing = await loadExistingEduObjects(adapter)
  const statements = await generateMigration(adapter.defaultDrizzleSnapshot, eduOnly)
  const toRun = statements
    .map((s) => s.trim())
    .filter(Boolean)
    .filter(isEduStatement)
    .filter((s) => !isDestructiveStatement(s))
    .filter((s) => !alreadyApplied(s, existing))

  if (!toRun.length) {
    console.log('No missing create statements.')
  } else {
    console.log(`Applying ${toRun.length} missing create-only statement(s)…`)
    let ok = 0
    let skipped = 0
    for (let i = 0; i < toRun.length; i++) {
      const stmt = toRun[i]!
      const safe = makeIdempotent(stmt)
      const preview = stmt.replace(/\s+/g, ' ').slice(0, 120)
      try {
        await adapter.execute({ drizzle: adapter.drizzle, raw: safe })
        ok++
        console.log(`  OK (${i + 1}/${toRun.length}): ${preview}${stmt.length > 120 ? '…' : ''}`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        if (/already exists|duplicate/i.test(msg)) {
          skipped++
          console.log(`  skip (exists): ${preview}`)
          continue
        }
        console.error(`  FAIL: ${preview}`)
        throw err
      }
    }
    console.log(`Creates: ${ok} applied, ${skipped} already existed.`)
  }

  await addMissingColumns(adapter, eduOnly)
  await addMissingEnumValues(adapter, eduOnly)

  const eduSlugs = payload.config.collections
    .map((c) => c.slug)
    .filter((s) => s.startsWith('edu') || s === 'schools' || s === 'school-memberships')
  await ensureAllPayloadRelColumns(adapter, eduSlugs)

  const r = await payload.find({ collection: 'schools', limit: 1, overrideAccess: true })
  console.log('schools table OK, docs:', r.totalDocs)
  process.exit(0)
}

function isEduName(name: string): boolean {
  return (
    name === 'schools' ||
    name.startsWith('schools_') ||
    name === 'school_memberships' ||
    name.startsWith('school_memberships_') ||
    name.startsWith('edu_') ||
    name.startsWith('enum_schools_') ||
    name.startsWith('enum_school_memberships_') ||
    name.startsWith('enum_edu_')
  )
}

function filterSnapshotToEdu(snapshot: Record<string, unknown>): Record<string, unknown> {
  const tablesIn = (snapshot.tables || {}) as Record<string, SnapshotTable>
  const enumsIn = (snapshot.enums || {}) as Record<string, unknown>
  const tables: Record<string, unknown> = {}
  const enums: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(tablesIn)) {
    const name = v?.name || k.replace(/^public\./, '')
    if (isEduName(name) || isEduName(k)) tables[k] = v
  }
  for (const [k, v] of Object.entries(enumsIn)) {
    const name = (v as { name?: string })?.name || k.replace(/^public\./, '')
    if (isEduName(name) || isEduName(k)) enums[k] = v
  }
  return {
    ...snapshot,
    tables,
    enums,
    policies: {},
    roles: {},
    views: {},
    sequences: {},
  }
}

function isEduStatement(sql: string): boolean {
  return /(?:"public"\.)?"?(schools|school_memberships|edu_|enum_schools_|enum_school_memberships_|enum_edu_)/i.test(
    sql,
  )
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
    /\bTRUNCATE\b/.test(s) ||
    /\bRENAME\b/.test(s)
  )
}

type Existing = {
  enums: Map<string, Set<string>>
  tables: Set<string>
  indexes: Set<string>
  constraints: Set<string>
  columns: Map<string, Set<string>>
}

async function loadExistingEduObjects(adapter: ExecAdapter): Promise<Existing> {
  const enums = new Map<string, Set<string>>()
  const tables = new Set<string>()
  const indexes = new Set<string>()
  const constraints = new Set<string>()
  const columns = new Map<string, Set<string>>()

  const enumRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT t.typname AS name, e.enumlabel AS value
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
      JOIN pg_enum e ON e.enumtypid = t.oid
      WHERE n.nspname = 'public'
        AND (t.typname LIKE 'enum_schools_%' OR t.typname LIKE 'enum_school_memberships_%' OR t.typname LIKE 'enum_edu_%')`,
  })
  for (const row of enumRows.rows || []) {
    const name = String(row.name || '')
    const value = String(row.value || '')
    if (!name) continue
    if (!enums.has(name)) enums.set(name, new Set())
    if (value) enums.get(name)!.add(value)
  }

  const tableRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT tablename AS name FROM pg_tables
      WHERE schemaname = 'public'
        AND (tablename = 'schools' OR tablename LIKE 'schools_%' OR tablename = 'school_memberships' OR tablename LIKE 'school_memberships_%' OR tablename LIKE 'edu_%')`,
  })
  for (const row of tableRows.rows || []) {
    if (typeof row.name === 'string') tables.add(row.name)
  }

  const colRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT table_name AS tbl, column_name AS col
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND (table_name = 'schools' OR table_name LIKE 'schools_%' OR table_name = 'school_memberships' OR table_name LIKE 'school_memberships_%' OR table_name LIKE 'edu_%')`,
  })
  for (const row of colRows.rows || []) {
    const tbl = String(row.tbl || '')
    const col = String(row.col || '')
    if (!tbl || !col) continue
    if (!columns.has(tbl)) columns.set(tbl, new Set())
    columns.get(tbl)!.add(col)
  }

  const indexRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT indexname AS name FROM pg_indexes
      WHERE schemaname = 'public'
        AND (indexname LIKE 'schools%' OR indexname LIKE 'school_memberships%' OR indexname LIKE 'edu_%')`,
  })
  for (const row of indexRows.rows || []) {
    if (typeof row.name === 'string') indexes.add(row.name)
  }

  return { enums, tables, indexes, constraints, columns }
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
  return false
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

function sqlType(col: SnapshotColumn): string {
  const type = String(col.type || 'varchar')
  if (type.startsWith('enum_') || col.typeSchema) return `"${type}"`
  if (type === 'timestamp') return 'timestamp(3) with time zone'
  if (type === 'serial') return 'integer'
  return type
}

function sqlDefault(col: SnapshotColumn): string {
  if (col.default == null || col.default === '') return ''
  const raw = String(col.default)
  return ` DEFAULT ${raw}`
}

async function addMissingColumns(adapter: ExecAdapter, snapshot: Record<string, unknown>) {
  const tables = (snapshot.tables || {}) as Record<string, SnapshotTable>
  let added = 0
  for (const table of Object.values(tables)) {
    const tableName = table.name
    if (!tableName) continue
    const existing = await adapter.execute({
      drizzle: adapter.drizzle,
      raw: `SELECT column_name AS name FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = '${tableName.replace(/'/g, "''")}'`,
    })
    if (!(existing.rows || []).length) continue
    const have = new Set((existing.rows || []).map((r) => String(r.name || '')))
    for (const col of Object.values(table.columns || {})) {
      const name = col.name
      if (!name || have.has(name) || col.primaryKey) continue
      const stmt = `ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS "${name}" ${sqlType(col)}${sqlDefault(col)};`
      await adapter.execute({ drizzle: adapter.drizzle, raw: stmt })
      added++
      console.log(`  + ${tableName}.${name}`)
    }
  }
  console.log(added ? `Added ${added} missing column(s).` : 'No missing columns.')
}

async function addMissingEnumValues(adapter: ExecAdapter, snapshot: Record<string, unknown>) {
  const enums = (snapshot.enums || {}) as Record<string, { name?: string; values?: string[] }>
  let added = 0
  for (const en of Object.values(enums)) {
    const name = en.name
    if (!name) continue
    for (const value of en.values || []) {
      const safe = value.replace(/'/g, "''")
      await adapter.execute({
        drizzle: adapter.drizzle,
        raw: `DO $$ BEGIN
          ALTER TYPE "${name}" ADD VALUE IF NOT EXISTS '${safe}';
        EXCEPTION WHEN undefined_object THEN NULL; END $$;`,
      })
      added++
    }
  }
  console.log(`Checked enum values (${added}).`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
