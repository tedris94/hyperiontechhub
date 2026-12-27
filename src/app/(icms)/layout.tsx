import type { Metadata } from 'next'
import { AuthProvider } from '@/contexts/AuthContext'
import { IcmsToastProvider } from '@/components/icms/toast'
import {
  getIcmsStandaloneTenantSlug,
  isIcmsStandalone,
} from '@/lib/icms/standalone'
import { getSiteOrigin, toAbsoluteUrl } from '@/lib/icms/public-base'
import fs from 'fs'
import path from 'path'
import './icms-globals.css'

export const dynamic = 'force-dynamic'

function buildRootMetadata(): Metadata {
  if (isIcmsStandalone()) {
    const slug = getIcmsStandaloneTenantSlug()
    const logo = `/tenants/${slug}/logo.png`
    const isAnas = slug === 'anas-bn-malik'
    const title = isAnas ? 'Anas Bin Malik Islamic Centre' : 'Islamic Centre'
    const description = isAnas
      ? 'A centre for worship, knowledge, and sincere service.'
      : 'Islamic Centre Management System.'
    const ogFile = path.join(process.cwd(), 'public', 'tenants', slug, 'og.png')
    const shareImage = toAbsoluteUrl(
      fs.existsSync(ogFile) ? `/tenants/${slug}/og.png` : logo,
    )
    return {
      metadataBase: new URL(getSiteOrigin()),
      title: {
        default: title,
        template: isAnas ? '%s · Anas Bn Malik' : '%s',
      },
      description,
      icons: {
        icon: [{ url: logo }],
        apple: [{ url: logo }],
      },
      openGraph: {
        type: 'website',
        title,
        description,
        url: getSiteOrigin(),
        siteName: title,
        images: [{ url: shareImage, width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [shareImage],
      },
    }
  }
  return {
    title: 'Hyperion ICMS',
    description: 'Islamic Center Management System — multi-tenant SaaS by Hyperion Tech Hub.',
  }
}

export const metadata: Metadata = buildRootMetadata()

export default function IcmsRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <AuthProvider>
          <IcmsToastProvider>{children}</IcmsToastProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
