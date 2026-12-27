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
  email: 'info@anasbnmalikic.org',
  logo: '/tenants/anas-bn-malik/logo.png',
  colors: { ...DEFAULT_TENANT_COLORS },
  domainLabel: 'anasbnmalikic.org',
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
    bankName: 'JAIZ Bank',
    accountName: 'ANAS BIN MALIK ISLAMIC CENTRE',
    accountNumber: '0000372945',
    transferNote:
      'Use the Centre account for Zakah, Sadaqah and other gifts. Waqf contributions go to the separate Waqf Fund account shown on the Donate page. Please use your name and the purpose as the transfer narration.',
  },
  paystackEnabled: false,
}
