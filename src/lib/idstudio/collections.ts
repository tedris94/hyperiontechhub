/**
 * Cast helpers until `payload generate:types` includes idstudio-* collections.
 * Prefer regenerating types after `npm run db:push:idstudio`.
 */
export type IdStudioCollection =
  | 'idstudio-organizations'
  | 'idstudio-memberships'
  | 'idstudio-departments'
  | 'idstudio-branches'
  | 'idstudio-assets'
  | 'idstudio-employees'
  | 'idstudio-templates'
  | 'idstudio-template-versions'
  | 'idstudio-brand-kits'
  | 'idstudio-card-types'
  | 'idstudio-id-cards'
  | 'idstudio-id-card-generations'
  | 'idstudio-verification-records'
  | 'idstudio-domains'
  | 'idstudio-subscription-plans'
  | 'idstudio-subscriptions'
  | 'idstudio-usage-records'
  | 'idstudio-audit-logs'
  | 'idstudio-api-keys'
  | 'idstudio-webhook-endpoints'
  | 'idstudio-notifications'

/** Bypass Payload generated CollectionSlug until types are regenerated. */
export function col(slug: IdStudioCollection): 'users' {
  return slug as unknown as 'users'
}
