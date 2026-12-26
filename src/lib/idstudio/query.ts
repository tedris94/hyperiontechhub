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
