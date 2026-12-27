import { notFound } from 'next/navigation'
import { getTenantBySlug } from '@/lib/icms/tenants'
import { getDonations, getWaqfProjects } from '@/lib/icms/content'
import DonationsManager, { type DonationRow } from './DonationsManager'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ tenant: string }> }

export default async function AdminDonationsPage({ params }: Props) {
  const { tenant: slug } = await params
  const doc = await getTenantBySlug(slug)
  if (!doc) notFound()
  const [donations, waqf] = await Promise.all([getDonations(doc.id, 1000), getWaqfProjects(doc.id)])

  const rows: DonationRow[] = donations.map((d) => ({
    id: d.id,
    reference: d.reference || '',
    donor: d.donor,
    amount: d.amount,
    fund: d.fund,
    status: d.status || 'Completed',
    date: d.date,
  }))

  return (
    <div className="space-y-8">
      <div>
        <h1 className="icms-display text-3xl text-[color:var(--icms-forest)]">Donations</h1>
        <p className="mt-1 text-sm text-[color:var(--icms-warm-gray)]">
          Review, record, correct and clear donation transactions. Only completed gifts count as received.
        </p>
      </div>

      <DonationsManager
        tenantSlug={slug}
        donations={rows}
        waqfProjects={waqf.filter((p) => p.status !== 'Archived').map((p) => ({ id: p.id, title: p.title }))}
        canWaqf
      />
    </div>
  )
}
