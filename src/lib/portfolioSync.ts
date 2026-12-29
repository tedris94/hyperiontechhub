import fallbackCases from '@/content/portfolio-cases.json'
import { getPayloadSingleton } from '@/lib/payload'
import { resolvePortfolioProjectUrl } from '@/lib/portfolio'

function industryOf(value: string): 'schools' | 'mosques' | 'smes' | 'other' {
  return value === 'schools' || value === 'mosques' || value === 'smes' || value === 'other'
    ? value
    : 'other'
}

function caseData(c: (typeof fallbackCases)[number]) {
  return {
    title: c.title,
    slug: c.slug,
    client: c.client,
    industry: industryOf(c.industry),
    category: c.category,
    summary: c.summary,
    challenge: c.challenge,
    solution: c.solution,
    results: c.results.map((item) => ({ item })),
    technologies: c.technologies.map((name) => ({ name })),
    projectUrl: c.projectUrl,
    logoPath: c.logo,
    previewImagePath: c.previewImage,
    brandColors: (c.brandColors || []).map((color) => ({ color })),
    featured: c.featured,
    sortOrder: c.sortOrder,
  }
}

/**
 * Ensure every default case study exists in CMS and that blank / stale live URLs
 * match the public homepage defaults.
 */
export async function syncPortfolioFromFallback(): Promise<{ created: number; updated: number }> {
  const payload = await getPayloadSingleton()
  const existing = await payload.find({
    collection: 'portfolio-items',
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  const bySlug = new Map(
    existing.docs.map((doc) => [String((doc as { slug?: string }).slug || ''), doc]),
  )

  let created = 0
  let updated = 0

  for (const c of fallbackCases) {
    const doc = bySlug.get(c.slug) as { id: string | number; projectUrl?: string | null } | undefined
    if (!doc) {
      await payload.create({
        collection: 'portfolio-items',
        data: caseData(c),
        overrideAccess: true,
      })
      created += 1
      continue
    }

    const currentUrl = String(doc.projectUrl || '').trim()
    const nextUrl = resolvePortfolioProjectUrl(c.slug, currentUrl, c.projectUrl)
    if (nextUrl && nextUrl !== currentUrl) {
      await payload.update({
        collection: 'portfolio-items',
        id: doc.id,
        data: { projectUrl: nextUrl },
        overrideAccess: true,
      })
      updated += 1
    }
  }

  return { created, updated }
}
