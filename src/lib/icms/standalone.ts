/**
 * ICMS dedicated / standalone deploy mode.
 *
 * Same codebase as Hyperion SaaS; env switches a client-owned single-tenant unit.
 * See ICMS-STANDALONE.md for install runbook.
 *
 * Important: Edge middleware only inlines *static* `process.env.NAME` access.
 * Do not use `process.env[name]` here or standalone mode silently breaks / uses
 * stale shell env on some runtimes.
 */

function parseFlag(raw: string | undefined, defaultValue = false): boolean {
  if (raw == null || raw.trim() === '') return defaultValue
  const v = raw.trim().toLowerCase()
  return v === '1' || v === 'true' || v === 'yes' || v === 'on'
}

function trimEnv(raw: string | undefined, fallback = ''): string {
  const v = raw?.trim()
  return v || fallback
}

/** True when this deployment is a client-owned single-tenant ICMS unit. */
export function isIcmsStandalone(): boolean {
  const mode = trimEnv(process.env.ICMS_DEPLOY_MODE).toLowerCase()
  return (
    mode === 'standalone' ||
    mode === 'dedicated' ||
    parseFlag(process.env.ICMS_STANDALONE)
  )
}

/** Locked tenant slug for standalone (required when standalone). */
export function getIcmsStandaloneTenantSlug(): string {
  return trimEnv(process.env.ICMS_TENANT_SLUG, 'anas-bn-malik')
}

/** Public site served at `/` instead of `/icms/{slug}`. Default true in standalone. */
export function isIcmsPublicAtRoot(): boolean {
  if (!isIcmsStandalone()) return false
  if (process.env.ICMS_PUBLIC_AT_ROOT == null || process.env.ICMS_PUBLIC_AT_ROOT === '') {
    return true
  }
  return parseFlag(process.env.ICMS_PUBLIC_AT_ROOT, true)
}

/** Hide Hyperion platform console and marketing hub routes. Default true in standalone. */
export function isIcmsHidePlatform(): boolean {
  if (!isIcmsStandalone()) return false
  if (process.env.ICMS_HIDE_PLATFORM == null || process.env.ICMS_HIDE_PLATFORM === '') {
    return true
  }
  return parseFlag(process.env.ICMS_HIDE_PLATFORM, true)
}

/**
 * Force public Login link off when set.
 * When unset in standalone, leave tenant DB / Anas default behaviour.
 */
export function getIcmsPublicLoginOverride(): boolean | null {
  if (process.env.ICMS_PUBLIC_LOGIN == null || process.env.ICMS_PUBLIC_LOGIN === '') {
    return isIcmsStandalone() ? false : null
  }
  return parseFlag(process.env.ICMS_PUBLIC_LOGIN)
}

/** When false, admin routes return 404 (rare; CMS usually stays hidden but available). */
export function isIcmsAdminEnabled(): boolean {
  if (process.env.ICMS_ADMIN_ENABLED == null || process.env.ICMS_ADMIN_ENABLED === '') {
    return true
  }
  return parseFlag(process.env.ICMS_ADMIN_ENABLED, true)
}

/** Apex host for this deploy (client domain), e.g. masjid.org */
export function getIcmsPlatformApex(): string {
  const fromEnv =
    trimEnv(process.env.ICMS_PLATFORM_APEX) ||
    trimEnv(process.env.NEXT_PUBLIC_ICMS_PLATFORM_APEX)
  if (fromEnv) return fromEnv.toLowerCase()
  const site = trimEnv(process.env.NEXT_PUBLIC_SITE_URL)
  if (site) {
    try {
      const host = new URL(site).hostname.toLowerCase().replace(/^www\./, '')
      if (host && host !== 'localhost' && host !== '127.0.0.1') return host
    } catch {
      /* ignore */
    }
  }
  return 'hyperiontechhub.com'
}

/** Canonical www (or apex) host for admin absolute URLs. */
export function getIcmsPlatformHost(): string {
  const fromEnv =
    trimEnv(process.env.ICMS_PLATFORM_HOST) ||
    trimEnv(process.env.NEXT_PUBLIC_ICMS_PLATFORM_HOST)
  if (fromEnv) return fromEnv.toLowerCase()
  const site = trimEnv(process.env.NEXT_PUBLIC_SITE_URL)
  if (site) {
    try {
      return new URL(site).hostname.toLowerCase()
    } catch {
      /* ignore */
    }
  }
  const apex = getIcmsPlatformApex()
  return apex === 'hyperiontechhub.com' ? 'www.hyperiontechhub.com' : apex
}

/** First-party hub paths that must not appear on a dedicated ICMS deploy. */
export const ICMS_STANDALONE_BLOCKED_PREFIXES = [
  '/courses',
  '/edusuite',
  '/idstudio',
  '/portfolio',
  '/careers',
  '/products',
  '/industries',
  '/instructor',
  '/client',
  '/consultant',
  '/subscriber',
  '/student',
  '/documents',
  '/icms/platform',
] as const

export function isStandaloneBlockedPath(pathname: string): boolean {
  if (!isIcmsHidePlatform()) return false
  if (pathname === '/icms' || pathname === '/icms/') return true
  return ICMS_STANDALONE_BLOCKED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}
