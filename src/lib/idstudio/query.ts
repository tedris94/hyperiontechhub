/** Shared Payload where-clauses for ID Studio lists. */

export function notDeletedWhere() {
  return {
    or: [{ deletedAt: { exists: false } }, { deletedAt: { equals: null } }],
  }
}

export function orgNotDeletedWhere(organizationId: string) {
  return {
    and: [{ organization: { equals: organizationId } }, notDeletedWhere()],
  }
}

/** Drop persisted asset bytes from API payloads; downloads use the asset route. */
export function stripFileData<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripFileData(item)) as T
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(([key]) => key !== 'fileData')
    return Object.fromEntries(entries.map(([key, nested]) => [key, stripFileData(nested)])) as T
  }
  return value
}
