import type { TenantConfig } from './types'
import { DEFAULT_TENANT_COLORS } from './brand-tokens'
import { ANAS_ICMS_NAVIGATION } from './nav'

/** Static fallback when Payload/DB is unavailable (local without DATABASE_URI). */
export const ANAS_TENANT: TenantConfig = {
  slug: 'anas-bn-malik',
  name: 'Anas Bin Malik Islamic Centre',
  shortName: 'Anas Bin Malik',
  motto: 'WORSHIP. KNOWLEDGE. SERVICE.',
  address: 'AMSSCO Platinum City, Galadimawa, Abuja',
  phones: ['+234 901 890 9640'],
  email: 'info@anasbnmalik.org',
  logo: '/tenants/anas-bn-malik/logo.png',
  colors: { ...DEFAULT_TENANT_COLORS },
  domainLabel: 'anas-bn-malik.hyperiontechhub.com',
  uiVariant: 'classic',
  homeSectionOrder: ['hero', 'prayer', 'events', 'articles', 'waqf', 'findUs'],
  navigation: ANAS_ICMS_NAVIGATION,
  showPublicLogin: false,
  customDomainStatus: 'none',
  prayer: {
    latitude: 9.0145,
    longitude: 7.3986,
    timezone: 'Africa/Lagos',
    calculationMethod: 'MuslimWorldLeague',
    madhab: 'Shafi',
    locationLabel: 'Abuja, FCT',
  },
  bank: {
    bankName: 'Guaranty Trust Bank',
    accountName: 'Anas Bin Malik Islamic Centre',
    accountNumber: '0123456789',
    transferNote:
      'Use your full name and donation purpose (e.g. Zakah / Sadaqah / Waqf) as the transfer narration.',
  },
  paystackEnabled: false,
}
