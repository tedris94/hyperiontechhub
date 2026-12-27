import { notFound } from 'next/navigation'
import { getTenantBySlug, mapTenantDoc } from '@/lib/icms/tenants'
import { getWaqfProjects } from '@/lib/icms/content'
import WaqfManager, { type WaqfRow } from './WaqfManager'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ tenant: string }> }

export default async function AdminWaqfPage({ params }: Props) {
  const { tenant: slug } = await params
  const doc = await getTenantBySlug(slug)
  if (!doc) notFound()
  const tenant = mapTenantDoc(doc)
  const projects = await getWaqfProjects(doc.id)

  const rows: WaqfRow[] = projects.map((p) => ({
    id: p.id,
    title: p.title,
    summary: p.summary,
    description: p.description || '',
    status: p.status || 'Active',
    progress: p.progress,
    goalAmount: p.goalAmount ?? null,
    raisedAmount: p.raisedAmount ?? null,
    updatesText: (p.updates || [])
      .map((u) => (u.date ? `${u.date} | ${u.note}` : u.note))
      .join('\n'),
  }))

  return (
    <div className="space-y-8">
      <div>
        <h1 className="icms-display text-3xl text-[color:var(--icms-forest)]">Waqf projects</h1>
        <p className="mt-1 text-sm text-[color:var(--icms-warm-gray)]">
          Manage projects, goals and fundraising progress shown on the public Waqf page and home page.
          Add or deduct contributions, pause or archive a project, or reset totals to ₦0.
        </p>
      </div>

      <WaqfManager tenantSlug={tenant.slug} projects={rows} />
    </div>
  )
}
