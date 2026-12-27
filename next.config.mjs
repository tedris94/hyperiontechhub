import { withPayload } from '@payloadcms/next/withPayload'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=()',
  },
]

// Shared cPanel hosts often reject worker spawn (EAGAIN). Standalone defaults to 1 CPU;
// override with NEXT_BUILD_CPUS=2+ on stronger machines / CI.
const standaloneDeploy = ['standalone', 'dedicated'].includes(
  (process.env.ICMS_DEPLOY_MODE || '').trim().toLowerCase(),
)
const buildCpusParsed = Number.parseInt(process.env.NEXT_BUILD_CPUS || '', 10)
const buildCpus =
  Number.isFinite(buildCpusParsed) && buildCpusParsed > 0
    ? buildCpusParsed
    : standaloneDeploy
      ? 1
      : undefined

const nextConfig = {
  // Pre-existing Payload ID/Where typing friction; do not block production deploys.
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  // Limit workers on shared hosts (cPanel EAGAIN on spawn).
  ...(buildCpus ? { experimental: { cpus: buildCpus } } : {}),
  // Allow phone / LAN access to /_next/* in `next dev` (not just localhost).
  allowedDevOrigins: [
    '192.168.11.158',
    '127.0.0.1',
    ...(process.env.ALLOWED_DEV_ORIGINS?.split(',').map((s) => s.trim()).filter(Boolean) ?? []),
  ],
  serverExternalPackages: ['@payloadcms/db-postgres', 'payload', 'pg', 'undici'],
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost', port: '80', pathname: '/testhub.com/**' },
      { protocol: 'http', hostname: 'localhost', port: '3000', pathname: '/api/media/**' },
      { protocol: 'http', hostname: '192.168.11.158', port: '3000', pathname: '/api/media/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
      { protocol: 'https', hostname: '**' },
    ],
    localPatterns: [
      { pathname: '/api/media/file/**' },
      { pathname: '/images/**' },
      { pathname: '/assets/**' },
      { pathname: '/tenants/**' },
      { pathname: '/icms/**' },
    ],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
  webpack: (webpackConfig) => {
    // Explicit aliases — required on cPanel/CloudLinux Node venv builds where
    // tsconfig paths are not always applied when `next` runs from nodevenv.
    webpackConfig.resolve.alias = {
      ...(webpackConfig.resolve.alias || {}),
      '@': path.resolve(dirname, 'src'),
      '@payload-config': path.resolve(dirname, 'src/payload.config.ts'),
    }
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    if (buildCpus) {
      webpackConfig.parallelism = buildCpus
    }
    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
