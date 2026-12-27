import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { getIcmsStandaloneTenantSlug, isIcmsStandalone } from '@/lib/icms/standalone'

export const runtime = 'nodejs'
export const size = { width: 64, height: 64 }
export const contentType = 'image/png'

async function readTenantLogoPng(slug: string): Promise<Buffer | null> {
  const logoPath = path.join(process.cwd(), 'public', 'tenants', slug, 'logo.png')
  try {
    return await readFile(logoPath)
  } catch {
    return null
  }
}

/** Browser tab icon: locked ICMS tenant logo on standalone; Hyperion mark on SaaS. */
export default async function Icon() {
  if (isIcmsStandalone()) {
    const slug = getIcmsStandaloneTenantSlug()
    const png = await readTenantLogoPng(slug)
    if (png) {
      return new Response(new Uint8Array(png), {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=3600',
        },
      })
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#ffffff',
          borderRadius: 64,
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 52,
            border: '5px solid #1A2BC2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#1A2BC2',
            fontSize: 28,
            fontWeight: 700,
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          H
        </div>
      </div>
    ),
    { ...size },
  )
}
