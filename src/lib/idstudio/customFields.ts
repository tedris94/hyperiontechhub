export type CustomFieldDef = {
  key: string
  label: string
  type: 'text' | 'number' | 'date'
  required?: boolean
}

export function slugFieldKey(label: string) {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40)
}

export function parseCustomFieldDefs(value: unknown): CustomFieldDef[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const defs: CustomFieldDef[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const raw = item as Record<string, unknown>
    const label = typeof raw.label === 'string' ? raw.label.trim() : ''
    const key = slugFieldKey(typeof raw.key === 'string' && raw.key.trim() ? raw.key : label)
    if (!label || !key || seen.has(key)) continue
    seen.add(key)
    const type = raw.type === 'number' || raw.type === 'date' ? raw.type : 'text'
    defs.push({ key, label, type, required: Boolean(raw.required) })
    if (defs.length >= 20) break
  }
  return defs
}

export function flattenCustomFields(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: Record<string, string> = {}
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (raw == null) continue
    out[key] = String(raw)
  }
  return out
}
