import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTenantBySlug, mapTenantDoc } from '@/lib/icms/tenants'
import { getPublicBaseFromHeaders } from '@/lib/icms/public-base-server'
import { getGovernanceRoster } from '@/lib/icms/content'
import { ANAS_FINANCE_COMMITTEE } from '@/lib/icms/anas-governance'
import PageHero from '@/components/icms/PageHero'
import CommitteeRoster from '@/components/icms/CommitteeRoster'

type Props = { params: Promise<{ tenant: string }> }

export default async function FinanceSubCommitteePage({ params }: Props) {
  const { tenant: slug } = await params
  if (slug !== 'anas-bn-malik') notFound()
  const doc = await getTenantBySlug(slug)
  if (!doc) notFound()
  const tenant = mapTenantDoc(doc)
  const base = await getPublicBaseFromHeaders(tenant.slug)
  const content = ANAS_FINANCE_COMMITTEE
  const members = await getGovernanceRoster(doc.id, 'finance', ANAS_FINANCE_COMMITTEE.members)

  return (
    <>
      <PageHero
        tenant={tenant}
        patterned
        title={content.heroTitle}
        subtitle={content.heroSubtitle}
      />

      <section className="icms-section bg-white">
        <div className="icms-container grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
              Sub-committee
            </p>
            <h2 className="icms-display mt-3 text-3xl uppercase leading-snug text-[color:var(--icms-forest)] md:text-4xl">
              {content.introHeading}
            </h2>
            <div className="my-6 h-16 w-px bg-[color:var(--icms-gold)]" />
          </div>
          <p className="text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base">
            {content.introBody}
          </p>
        </div>
      </section>

      <section className="icms-section bg-[color:var(--icms-ivory)]">
        <div className="icms-container">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
            Membership
          </p>
          <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)]">
            Finance Sub-Committee
          </h2>
          <div className="mt-10">
            <CommitteeRoster people={members} />
          </div>
        </div>
      </section>

      <section className="border-t border-black/5 bg-white py-10">
        <div className="icms-container flex flex-wrap items-center justify-center gap-4 px-4">
          <Link href={`${base}/about#administrative-structure`} className="icms-btn-secondary">
            Administrative structure
          </Link>
          <Link href={`${base}/waqf`} className="icms-btn-primary">
            Waqf Fund
          </Link>
        </div>
      </section>
    </>
  )
}
