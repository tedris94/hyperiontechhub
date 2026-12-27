const LOCAL = process.env.NODE_ENV !== 'production' || (process.env.NEXT_PUBLIC_SITE_URL || '').includes('localhost')
const SUBDOMAINS = process.env.NEXT_PUBLIC_PRODUCT_SUBDOMAINS === '1' || process.env.PRODUCT_SUBDOMAINS === '1'

export function idStudioHref(path = ''): string {
  const suffix = path.startsWith('/') ? path : path ? `/${path}` : ''
  if (LOCAL || !SUBDOMAINS) return `/idstudio${suffix}`
  return `https://idstudio.hyperiontechhub.com${suffix}`
}

export function eduSuiteHref(path = ''): string {
  const suffix = path.startsWith('/') ? path : path ? `/${path}` : ''
  if (LOCAL || !SUBDOMAINS) return `/edusuite${suffix}`
  return `https://edusuite.hyperiontechhub.com${suffix}`
}

/** Browser verify URL for sample cards. Localhost keeps the /idstudio prefix. */
export function sampleVerifyUrl(token = 'sample-ht-emp-001'): string {
  if (typeof window === 'undefined') return `https://idstudio.hyperiontechhub.com/verify/${token}`
  const prefixed = window.location.pathname.startsWith('/idstudio')
  return `${window.location.origin}${prefixed ? '/idstudio' : ''}/verify/${token}`
}
