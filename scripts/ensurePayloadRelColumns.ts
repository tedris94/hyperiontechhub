type ExecAdapter = {
  drizzle: unknown
  execute: (args: { drizzle: unknown; raw: string }) => Promise<{ rows?: Array<Record<string, unknown>> }>
}

const REL_TABLES = ['payload_locked_documents_rels', 'payload_preferences_rels'] as const

const SKIP_TABLES = new Set([
  'payload_locked_documents',
  'payload_locked_documents_rels',
  'payload_preferences',
  'payload_preferences_rels',
  'payload_migrations',
])

/**
 * Payload lock/preference queries include one FK column per collection.
 * Create-only product pushes skip these ALTERs, so later updates fail with
 * "column …_id does not exist". Add any missing integer columns for tables
 * that already exist in this database.
 */
export async function ensureAllPayloadRelColumns(adapter: ExecAdapter, extraSlugs: string[] = []) {
  const tableRows = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT c.relname AS name
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_attribute a ON a.attrelid = c.oid
      WHERE n.nspname = 'public'
        AND c.relkind = 'r'
        AND a.attname = 'id'
        AND a.attnum > 0
        AND NOT a.attisdropped
      ORDER BY c.relname`,
  })
  const fromDb = (tableRows.rows || [])
    .map((r) => String(r.name || ''))
    .filter((name) => name && !SKIP_TABLES.has(name) && !name.endsWith('_rels') && !name.includes('_locales'))
  const fromConfig = extraSlugs
    .map((slug) => slug.replace(/-/g, '_'))
    .filter((name) => name && !SKIP_TABLES.has(name))
  const collectionTables = Array.from(new Set([...fromDb, ...fromConfig]))

  for (const relTable of REL_TABLES) {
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

    let added = 0
    for (const table of collectionTables) {
      const col = `${table}_id`
      if (have.has(col)) continue
      await adapter.execute({
        drizzle: adapter.drizzle,
        raw: `ALTER TABLE "${relTable}" ADD COLUMN IF NOT EXISTS "${col}" integer;`,
      })
      added++
      console.log(`  + ${relTable}.${col}`)
    }
    console.log(
      added
        ? `${relTable}: added ${added} relationship column(s).`
        : `${relTable}: relationship columns complete.`,
    )
  }
}

/** Persist generated card/photo bytes in Postgres so Vercel can serve them without local disk. */
export async function ensureIdstudioAssetFileDataColumn(adapter: ExecAdapter) {
  const exists = await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `SELECT to_regclass('public.idstudio_assets') AS name`,
  })
  if (!exists.rows?.[0]?.name) {
    console.log('Skip idstudio_assets.file_data (table not present).')
    return
  }
  await adapter.execute({
    drizzle: adapter.drizzle,
    raw: `ALTER TABLE "idstudio_assets" ADD COLUMN IF NOT EXISTS "file_data" text;`,
  })
  console.log('idstudio_assets.file_data ready.')
}

/** Create-only ID Studio push skips ADD COLUMN on existing tables. */
export async function ensureIdstudioProductColumns(adapter: ExecAdapter) {
  const statements = [
    `ALTER TABLE "idstudio_organizations" ADD COLUMN IF NOT EXISTS "custom_field_defs" jsonb;`,
    `ALTER TABLE "idstudio_organizations" ADD COLUMN IF NOT EXISTS "authorized_signature_id" integer;`,
    `ALTER TABLE "idstudio_organizations" ADD COLUMN IF NOT EXISTS "authorized_signature_url" varchar;`,
    `ALTER TABLE "idstudio_organizations" ADD COLUMN IF NOT EXISTS "authorized_officer_name" varchar;`,
    `ALTER TABLE "idstudio_employees" ADD COLUMN IF NOT EXISTS "holder_signature_id" integer;`,
    `ALTER TABLE "idstudio_employees" ADD COLUMN IF NOT EXISTS "holder_signature_url" varchar;`,
  ]
  for (const raw of statements) {
    await adapter.execute({ drizzle: adapter.drizzle, raw })
  }
  console.log('ID Studio signature and custom-field columns ready.')
}
