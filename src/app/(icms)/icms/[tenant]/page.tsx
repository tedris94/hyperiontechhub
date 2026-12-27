import { notFound } from 'next/navigation'
import { getTenantBySlug, mapTenantDoc } from '@/lib/icms/tenants'
import {
  getEvents,
  getPageContent,
  getPrayerTimesToday,
  getPublishedArticles,
  getWaqfProjects,
} from '@/lib/icms/content'
import { getUiVariant, resolveHomeSectionOrder } from '@/lib/icms/ui-variants'
import { getPublicBaseFromHeaders } from '@/lib/icms/public-base-server'
import { resolvePrayerLocation } from '@/lib/icms/tenants'
import HomePageSections from '@/components/icms/HomePageSections'

type Props = { params: Promise<{ tenant: string }> }

export default async function TenantHomePage({ params }: Props) {
  const { tenant: slug } = await params
  const doc = await getTenantBySlug(slug)
  if (!doc) notFound()
  const tenant = mapTenantDoc(doc)
  const variant = getUiVariant(tenant.uiVariant)
  const base = await getPublicBaseFromHeaders(tenant.slug)

  const [events, prayerTimesToday, allWaqfProjects, page, articles] = await Promise.all([
    getEvents(doc.id, 3),
    getPrayerTimesToday(resolvePrayerLocation(doc)),
    getWaqfProjects(doc.id),
    getPageContent(doc.id, 'home'),
    getPublishedArticles(doc.id, 3),
  ])

  const upcoming = events.slice(0, 3)
  // Paused / archived projects stay out of the public list; completed ones still count toward totals.
  const activeProjects = allWaqfProjects.filter((p) => (p.status || 'Active') === 'Active')
  const countedProjects = allWaqfProjects.filter((p) => ['Active', 'Completed'].includes(p.status || 'Active'))
  const featuredWaqf = activeProjects[0]
  const sumGoal = countedProjects.reduce((s, p) => s + (Number(p.goalAmount) || 0), 0)
  const sumRaised = countedProjects.reduce((s, p) => s + (Number(p.raisedAmount) || 0), 0)
  // Goal priority: the "Campaign goal" set on the home page editor, else the sum of project goals.
  // When neither is set the goal (and progress bar) is hidden on the public page — 0 means "none".
  const campaignGoal =
    Number(page.waqfGoalAmount) > 0 ? Number(page.waqfGoalAmount) : sumGoal > 0 ? sumGoal : 0
  const campaignRaised =
    sumGoal > 0 || countedProjects.some((p) => p.raisedAmount != null)
      ? sumRaised
      : campaignGoal > 0
        ? Math.round(
            (campaignGoal *
              (activeProjects.length
                ? activeProjects.reduce((s, p) => s + p.progress, 0) / activeProjects.length
                : 0)) /
              100,
          )
        : 0
  const campaignProgress =
    campaignGoal > 0 ? Math.min(100, Math.round((campaignRaised / campaignGoal) * 100)) : 0

  return (
    <HomePageSections
      tenant={tenant}
      base={base}
      page={page}
      prayerTimesToday={prayerTimesToday}
      upcoming={upcoming}
      waqfProjects={activeProjects}
      articles={articles}
      campaignProgress={campaignProgress}
      campaignGoal={campaignGoal}
      campaignRaised={campaignRaised}
      featuredWaqf={featuredWaqf}
      sectionOrder={resolveHomeSectionOrder(tenant.homeSectionOrder, tenant.uiVariant)}
      heroStyle={variant.heroStyle}
    />
  )
}
