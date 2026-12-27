import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getTenantConfig } from '@/lib/icms/tenants'
import { tenantCssVars } from '@/lib/icms/utils'
import { getUiVariant } from '@/lib/icms/ui-variants'
import {
  getAdminAbsoluteUrl,
  getSiteOrigin,
  isVanityHost,
  normalizeHost,
  toAbsoluteUrl,
} from '@/lib/icms/public-base'
import { getPublicBaseFromHeaders } from '@/lib/icms/public-base-server'
import { headers } from 'next/headers'
import fs from 'fs'
import path from 'path'
import IcmsHeader from '@/components/icms/IcmsHeader'
import IcmsFooter from '@/components/icms/IcmsFooter'
import IcmsBackToTop from '@/components/icms/IcmsBackToTop'

type Props = {
  children: React.ReactNode
  params: Promise<{ tenant: string }>
}

function resolveShareImage(slug: string, logo: string): string {
  const ogPath = path.join(process.cwd(), 'public', 'tenants', slug, 'og.png')
  if (fs.existsSync(ogPath)) return `/tenants/${slug}/og.png`
  return logo
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant: slug } = await params
  const tenant = await getTenantConfig(slug)
  if (!tenant) return { title: 'Tenant not found' }
  const logo = tenant.logo || `/tenants/${slug}/logo.png`
  const description = `${tenant.name} — ${tenant.motto}. ${tenant.address}`
  const shareImage = toAbsoluteUrl(resolveShareImage(slug, logo))
  return {
    metadataBase: new URL(getSiteOrigin()),
    title: {
      default: tenant.name,
      template: `%s · ${tenant.shortName}`,
    },
    description,
    icons: {
      icon: [{ url: logo }],
      apple: [{ url: logo }],
    },
    openGraph: {
      type: 'website',
      title: tenant.name,
      description,
      url: getSiteOrigin(),
      siteName: tenant.name,
      images: [
        {
          url: shareImage,
          width: 1200,
          height: 630,
          alt: tenant.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: tenant.name,
      description,
      images: [shareImage],
    },
  }
}

export default async function TenantPublicLayout({ children, params }: Props) {
  const { tenant: slug } = await params
  const tenant = await getTenantConfig(slug)
  if (!tenant) notFound()

  const variant = getUiVariant(tenant.uiVariant)
  const basePath = await getPublicBaseFromHeaders(tenant.slug)
  const h = await headers()
  const host = normalizeHost(h.get('x-forwarded-host') || h.get('host'))
  const vanity = isVanityHost(host, tenant.slug)
  const adminHref = vanity ? getAdminAbsoluteUrl(tenant.slug) : `/icms/admin/${tenant.slug}`

  return (
    <div
      className={`icms-root ${variant.rootClassName || ''}`}
      data-ui-variant={variant.id}
      style={tenantCssVars(tenant)}
    >
      <IcmsHeader
        tenant={tenant}
        basePath={basePath}
        adminHref={adminHref}
        headerStyle={variant.headerStyle}
      />
      <main>{children}</main>
      <IcmsFooter tenant={tenant} basePath={basePath} footerStyle={variant.footerStyle} />
      <IcmsBackToTop />
    </div>
  )
}
