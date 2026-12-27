import { tenantSubdomainHost } from './ui-variants'
import {
  getIcmsPlatformApex,
  getIcmsPlatformHost,
  isIcmsPublicAtRoot,
  isIcmsStandalone,
} from './standalone'

/** Canonical www (or site) host — Hyperion SaaS or client standalone. */
export const PLATFORM_HOST = getIcmsPlatformHost()

/** Apex domain for subdomain tenants / DNS helpers. */
export const PLATFORM_APEX = getIcmsPlatformApex()

/** Normalize hostname: lowercase, strip port and trailing dot. */
export function normalizeHost(host: string | null | undefined): string {
  if (!host) return ''
  return host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '')
}

/** True for RFC1918 LAN IPs (phone testing via http://192.168.x.x:3000). */
export function isPrivateLanHost(host: string): boolean {
  const h = normalizeHost(host)
  if (!h) return false
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(h)) return true
  return false
}

export function isPlatformHost(host: string): boolean {
  const h = normalizeHost(host)
  const platformHost = getIcmsPlatformHost()
  const platformApex = getIcmsPlatformApex()
  return (
    h === platformHost ||
    h === platformApex ||
    h === `www.${platformApex}` ||
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h.endsWith('.vercel.app') ||
    isPrivateLanHost(h)
  )
}

/**
 * True when the request is already on a tenant vanity host
 * (subdomain, custom domain, or standalone-at-root).
 */
export function isVanityHost(host: string, tenantSlug: string): boolean {
  const h = normalizeHost(host)
  if (!h) return false
  if (isIcmsStandalone() && isIcmsPublicAtRoot()) return true
  if (h === tenantSubdomainHost(tenantSlug)) return true
  if (h === `${tenantSlug}.localhost`) return true
  // Custom domains are vanity; platform hosts are not
  if (isPlatformHost(h)) return false
  // Any other host reaching tenant layout via rewrite is vanity
  return true
}

/** Path prefix for public tenant links. Empty on vanity / standalone-at-root. */
export function getPublicBasePath(tenantSlug: string, host?: string | null): string {
  if (isIcmsStandalone() && isIcmsPublicAtRoot()) return ''
  if (host && isVanityHost(host, tenantSlug)) return ''
  return `/icms/${tenantSlug}`
}

/** Public site origin for absolute metadata / share links. */
export function getSiteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || `https://${getIcmsPlatformHost()}`
  )
}

/** Absolute URL for admin (same deploy in standalone; Hyperion www in SaaS). */
export function getAdminAbsoluteUrl(tenantSlug: string, path = ''): string {
  const base = getSiteOrigin()
  const suffix = path.startsWith('/') ? path : path ? `/${path}` : ''
  return `${base}/icms/admin/${tenantSlug}${suffix}`
}

export function getPlatformAbsoluteUrl(path = '/icms/platform'): string {
  const base = getSiteOrigin()
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

/** Absolute https URL for OG/Twitter (relative paths resolve against site origin). */
export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`
  return `${getSiteOrigin()}${path}`
}
