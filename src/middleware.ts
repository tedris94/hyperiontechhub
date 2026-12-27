import { NextResponse, type NextRequest } from 'next/server'
import {
  isPlatformHost,
  normalizeHost,
  PLATFORM_APEX,
  PLATFORM_HOST,
} from '@/lib/icms/public-base'
import {
  getIcmsStandaloneTenantSlug,
  isIcmsAdminEnabled,
  isIcmsHidePlatform,
  isIcmsPublicAtRoot,
  isIcmsStandalone,
  isStandaloneBlockedPath,
} from '@/lib/icms/standalone'

const RESERVED_SUBDOMAINS = new Set([
  'www',
  'api',
  'admin',
  'app',
  'icms',
  'platform',
  'mail',
  'ftp',
  'cdn',
  'static',
  'id',
  'idstudio',
  'edusuite',
  'verify',
])

const IDSTUDIO_HOST_LABELS = new Set(['id', 'idstudio'])

/** First path segment that must never be treated as a tenant page on vanity hosts. */
const RESERVED_VANITY_PATHS = new Set([
  'platform',
  'admin',
  'login',
  'dashboard',
  'api',
  'courses',
  'edusuite',
  'idstudio',
  'portfolio',
  'careers',
  'products',
  'industries',
  'instructor',
  'client',
  'consultant',
  'subscriber',
  'student',
  'documents',
])

function platformOrigin(req: NextRequest): string {
  // Keep redirects on the same host the client used (LAN IP on phones, not localhost).
  const requestHost = normalizeHost(req.headers.get('x-forwarded-host') || req.headers.get('host'))
  if (requestHost === 'localhost' || requestHost === '127.0.0.1' || /^(\d{1,3}\.){3}\d{1,3}$/.test(requestHost)) {
    return req.nextUrl.origin
  }
  const env = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '')
  if (env) return env
  const proto = req.headers.get('x-forwarded-proto') || 'https'
  return `${proto}://${PLATFORM_HOST}`
}

function withVanityHeaders(req: NextRequest, slug: string): Headers {
  const requestHeaders = new Headers(req.headers)
  requestHeaders.set('x-icms-tenant', slug)
  requestHeaders.set('x-icms-vanity', '1')
  return requestHeaders
}

function rewriteToTenant(req: NextRequest, slug: string): NextResponse {
  const url = req.nextUrl.clone()
  const prefix = `/icms/${slug}`
  const requestHeaders = withVanityHeaders(req, slug)
  // Links generated in path-mode must not be rewritten again on vanity hosts
  if (url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)) {
    return NextResponse.next({ request: { headers: requestHeaders } })
  }
  const path = url.pathname === '/' ? '' : url.pathname
  url.pathname = `${prefix}${path}`
  return NextResponse.rewrite(url, { request: { headers: requestHeaders } })
}

function firstSegment(pathname: string): string {
  return pathname.split('/').filter(Boolean)[0] || ''
}

async function resolveCustomDomainSlug(req: NextRequest, host: string): Promise<string | null> {
  try {
    const origin = req.nextUrl.origin
    const res = await fetch(
      `${origin}/api/icms/resolve-host?host=${encodeURIComponent(host)}`,
      {
        headers: { 'x-icms-internal': '1' },
        next: { revalidate: 60 },
      },
    )
    if (!res.ok) return null
    const data = (await res.json()) as { slug?: string; status?: string }
    if (!data.slug) return null
    if (data.status === 'error' || data.status === 'none') return null
    return data.slug
  } catch {
    return null
  }
}

/**
 * Dedicated client deploy: lock one tenant, serve at `/`, hide hub/platform,
 * keep CMS at `/icms/admin/{slug}` (and Payload `/admin`) on the same host.
 */
function handleStandalone(req: NextRequest): NextResponse {
  const slug = getIcmsStandaloneTenantSlug()
  const { pathname } = req.nextUrl

  // Dev aid: surface the locked slug so mis-set shell env is obvious in response headers
  const withSlugHeader = (res: NextResponse) => {
    res.headers.set('x-icms-standalone-slug', slug)
    return res
  }

  if (!isIcmsAdminEnabled()) {
    if (
      pathname.startsWith('/icms/admin') ||
      pathname.startsWith('/admin') ||
      pathname === '/login' ||
      pathname.startsWith('/login/')
    ) {
      return withSlugHeader(new NextResponse('Not Found', { status: 404 }))
    }
  }

  if (isStandaloneBlockedPath(pathname)) {
    const dest = new URL(isIcmsPublicAtRoot() ? '/' : `/icms/${slug}`, req.nextUrl.origin)
    return withSlugHeader(NextResponse.redirect(dest))
  }

  // Payload /admin is heavy on shared hosts and often 500s; dedicated units use
  // /login → /icms/admin/{slug} as the operator backdoor.
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const returnTo = encodeURIComponent(`/icms/admin/${slug}`)
    const message = encodeURIComponent('Sign in with the centre operator (super admin) account.')
    const dest = new URL(`/login?returnTo=${returnTo}&message=${message}`, req.nextUrl.origin)
    return withSlugHeader(NextResponse.redirect(dest))
  }

  // Allow ICMS admin + auth on this host (do not bounce to Hyperion)
  if (
    pathname.startsWith(`/icms/admin/${slug}`) ||
    pathname === '/login' ||
    pathname.startsWith('/login/') ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password'
  ) {
    return withSlugHeader(NextResponse.next())
  }

  // Hub dashboard does not exist on dedicated units — send operators to ICMS admin
  if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
    const dest = new URL(`/icms/admin/${slug}${req.nextUrl.search}`, req.nextUrl.origin)
    return withSlugHeader(NextResponse.redirect(dest))
  }

  // Wrong-tenant admin path → redirect to locked tenant admin
  if (pathname.startsWith('/icms/admin')) {
    const dest = new URL(`/icms/admin/${slug}${req.nextUrl.search}`, req.nextUrl.origin)
    return withSlugHeader(NextResponse.redirect(dest))
  }

  if (isIcmsPublicAtRoot()) {
    return withSlugHeader(rewriteToTenant(req, slug))
  }

  // Path mode on dedicated host: only this tenant under /icms/{slug}
  if (pathname === '/' || pathname === '') {
    return withSlugHeader(NextResponse.redirect(new URL(`/icms/${slug}`, req.nextUrl.origin)))
  }
  if (pathname === `/icms/${slug}` || pathname.startsWith(`/icms/${slug}/`)) {
    return withSlugHeader(NextResponse.next())
  }
  if (pathname.startsWith('/icms/')) {
    return withSlugHeader(NextResponse.redirect(new URL(`/icms/${slug}`, req.nextUrl.origin)))
  }

  return withSlugHeader(NextResponse.next())
}

export async function middleware(req: NextRequest) {
  const host = normalizeHost(req.headers.get('x-forwarded-host') || req.headers.get('host'))
  const { pathname } = req.nextUrl

  // Skip static / internal (incl. Next metadata icons — do not rewrite to /icms/…)
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/tenants/') ||
    pathname === '/icon' ||
    pathname.startsWith('/icon/') ||
    pathname === '/apple-icon' ||
    pathname.startsWith('/apple-icon/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // Payload admin UI path — skip rewrite except standalone admin-disabled handled above
  if (pathname.startsWith('/admin') && !isIcmsStandalone()) {
    return NextResponse.next()
  }

  if (isIcmsStandalone()) {
    return handleStandalone(req)
  }

  // Hyperion ID Studio product host: id.{apex} → /idstudio/*
  const idstudioLocal = host.match(/^([a-z0-9-]+)\.localhost$/)
  const idstudioLabel =
    idstudioLocal?.[1] ||
    (host.endsWith(`.${PLATFORM_APEX}`) && host !== PLATFORM_HOST
      ? host.slice(0, -(PLATFORM_APEX.length + 1))
      : null)
  if (idstudioLabel && IDSTUDIO_HOST_LABELS.has(idstudioLabel) && !idstudioLabel.includes('.')) {
    const url = req.nextUrl.clone()
    const prefix = '/idstudio'
    if (url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)) {
      url.pathname = url.pathname.replace(/^\/idstudio/, '') || '/'
      return NextResponse.redirect(url, 308)
    }
    const path = url.pathname === '/' ? '' : url.pathname
    url.pathname = `${prefix}${path}`
    const headers = new Headers(req.headers)
    headers.set('x-idstudio-host', '1')
    return NextResponse.rewrite(url, { request: { headers } })
  }

  // Hyperion EduSuite product host: edusuite.{apex} → /edusuite/*
  const edusuiteLocal = host.match(/^edusuite\.localhost$/)
  const edusuiteHost = host === `edusuite.${PLATFORM_APEX}` || Boolean(edusuiteLocal)
  if (edusuiteHost) {
    const url = req.nextUrl.clone()
    const prefix = '/edusuite'
    // EduSuite sign-in and the marketing chrome live on shared hub routes, not under /edusuite.
    const shared =
      pathname === '/login' ||
      pathname.startsWith('/login/') ||
      pathname === '/register' ||
      pathname.startsWith('/register/') ||
      pathname === '/reset-password' ||
      pathname.startsWith('/reset-password/') ||
      pathname === '/admin' ||
      pathname.startsWith('/admin/') ||
      [...RESERVED_VANITY_PATHS].some((seg) => pathname === `/${seg}` || pathname.startsWith(`/${seg}/`))
    if (shared && pathname !== '/edusuite' && !pathname.startsWith('/edusuite/')) {
      return NextResponse.next()
    }
    if (url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)) {
      url.pathname = url.pathname.replace(/^\/edusuite/, '') || '/'
      return NextResponse.redirect(url, 308)
    }
    const path = url.pathname === '/' ? '' : url.pathname
    url.pathname = `${prefix}${path}`
    const headers = new Headers(req.headers)
    headers.set('x-edusuite-host', '1')
    return NextResponse.rewrite(url, { request: { headers } })
  }

  // Keep the marketing site on the hub, and send product paths to the product hosts.
  const platformHost = host === PLATFORM_HOST || host === PLATFORM_APEX || host === `www.${PLATFORM_APEX}`
  if (platformHost && process.env.PRODUCT_SUBDOMAINS === '1') {
    if (pathname === '/idstudio' || pathname.startsWith('/idstudio/')) {
      const dest = req.nextUrl.clone()
      dest.protocol = 'https:'
      dest.host = `idstudio.${PLATFORM_APEX}`
      dest.pathname = pathname.replace(/^\/idstudio/, '') || '/'
      return NextResponse.redirect(dest, 308)
    }
    if (pathname === '/edusuite' || pathname.startsWith('/edusuite/')) {
      const dest = req.nextUrl.clone()
      dest.protocol = 'https:'
      dest.host = `edusuite.${PLATFORM_APEX}`
      dest.pathname = pathname.replace(/^\/edusuite/, '') || '/'
      return NextResponse.redirect(dest, 308)
    }
  }

  // Common mistake: /icms/[tenant]/platform → real platform console
  const tenantPlatform = pathname.match(/^\/icms\/([^/]+)\/platform\/?$/)
  if (tenantPlatform) {
    const dest = new URL('/icms/platform' + req.nextUrl.search, req.nextUrl.origin)
    return NextResponse.redirect(dest)
  }

  // Vanity hosts must not serve platform/admin under rewritten paths
  if (!isPlatformHost(host)) {
    if (pathname.startsWith('/icms/admin') || pathname.startsWith('/icms/platform')) {
      const dest = new URL(pathname + req.nextUrl.search, platformOrigin(req))
      return NextResponse.redirect(dest)
    }
    const seg = firstSegment(pathname)
    if (seg && RESERVED_VANITY_PATHS.has(seg)) {
      const dest = new URL(pathname + req.nextUrl.search, platformOrigin(req))
      return NextResponse.redirect(dest)
    }
  }

  // Localhost subdomain: {slug}.localhost
  const localhostSub = host.match(/^([a-z0-9-]+)\.localhost$/)
  if (localhostSub) {
    const label = localhostSub[1]
    if (!RESERVED_SUBDOMAINS.has(label)) {
      return rewriteToTenant(req, label)
    }
  }

  // Production subdomain: {slug}.{PLATFORM_APEX}
  if (host.endsWith(`.${PLATFORM_APEX}`) && host !== PLATFORM_HOST && host !== `www.${PLATFORM_APEX}`) {
    const label = host.slice(0, -(PLATFORM_APEX.length + 1))
    if (label && !label.includes('.') && !RESERVED_SUBDOMAINS.has(label)) {
      return rewriteToTenant(req, label)
    }
  }

  // Platform hosts: path-based ICMS unchanged
  if (isPlatformHost(host)) {
    return NextResponse.next()
  }

  // Custom domain
  const slug = await resolveCustomDomainSlug(req, host)
  if (slug) {
    return rewriteToTenant(req, slug)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/',
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
}
