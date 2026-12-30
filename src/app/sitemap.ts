import type { MetadataRoute } from 'next'

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.hyperiontechhub.com').replace(/\/$/, '')

const routes: { path: string; changeFrequency: MetadataRoute.Sitemap[0]['changeFrequency']; priority: number }[] = [
  { path: '', changeFrequency: 'weekly', priority: 1 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/portfolio', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/wordpress', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/industries/schools', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/industries/mosques', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/industries/smes', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/products/edusuite', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/products/icms', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/products/sme-kit', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/products/hyperion-care', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/products/id-studio', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/training', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/courses', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/careers', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/cv', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/get-started', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/faq', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return routes.map(({ path, changeFrequency, priority }) => ({
    url: `${siteUrl}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }))
}
