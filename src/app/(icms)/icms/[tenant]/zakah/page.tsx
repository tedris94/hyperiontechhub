import Link from 'next/link'
import { notFound } from 'next/navigation'
import TopicPage from '@/components/icms/TopicPage'
import { getDonateFunds, getGovernanceRoster, getPageContent } from '@/lib/icms/content'
import { getPublicBaseFromHeaders } from '@/lib/icms/public-base-server'
import { getTenantBySlug, mapTenantDoc } from '@/lib/icms/tenants'
import { ANAS_ZAKAH } from '@/lib/icms/anas-governance'
import PageHero from '@/components/icms/PageHero'
import CommitteeRoster from '@/components/icms/CommitteeRoster'

type Props = { params: Promise<{ tenant: string }> }

export default async function ZakahPage({ params }: Props) {
  const { tenant: slug } = await params
  const doc = await getTenantBySlug(slug)
  if (!doc) notFound()
  const tenant = mapTenantDoc(doc)
  const [page, funds, base] = await Promise.all([
    getPageContent(doc.id, 'zakah'),
    getDonateFunds(doc.id),
    getPublicBaseFromHeaders(tenant.slug),
  ])

  if (slug !== 'anas-bn-malik') {
    return (
      <TopicPage
        tenant={tenant}
        base={base}
        page={page}
        kind="zakah"
        funds={funds.filter((fund) => /zakah|zakat/i.test(fund.key))}
      />
    )
  }

  const members = await getGovernanceRoster(doc.id, 'zakah', ANAS_ZAKAH.members)
  const zakahFunds = funds.filter((fund) => /zakah|zakat/i.test(fund.key))

  return (
    <>
      <PageHero
        tenant={tenant}
        patterned
        title={page.heroTitle || ANAS_ZAKAH.heroTitle}
        subtitle={page.heroSubtitle || ANAS_ZAKAH.heroSubtitle}
      />

      <section className="icms-section bg-white">
        <div className="icms-container grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
              Sub-committee
            </p>
            <h2 className="icms-display mt-3 text-3xl uppercase leading-snug text-[color:var(--icms-forest)] md:text-4xl">
              {page.introHeading || ANAS_ZAKAH.introHeading}
            </h2>
            <div className="my-6 h-16 w-px bg-[color:var(--icms-gold)]" />
          </div>
          <p className="text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base">
            {page.introBody || ANAS_ZAKAH.introBody}
          </p>
        </div>
      </section>

      <section className="icms-section bg-[color:var(--icms-ivory)]">
        <div className="icms-container">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
            Mandate
          </p>
          <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)] md:text-4xl">
            Duties of the sub-committee
          </h2>
          <ul className="mt-10 max-w-4xl space-y-4">
            {ANAS_ZAKAH.functions.map((item, index) => (
              <li
                key={item}
                className="flex gap-4 border-t border-[color:var(--icms-gold)]/35 pt-4 text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base"
              >
                <span className="icms-display shrink-0 text-lg text-[color:var(--icms-gold)]/70">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="icms-section bg-white">
        <div className="icms-container">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
            Membership
          </p>
          <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)]">
            Zakah Sub-Committee
          </h2>
          <div className="mt-10">
            <CommitteeRoster people={members} />
          </div>
        </div>
      </section>

      <section className="icms-section bg-[color:var(--icms-ivory)]">
        <div className="icms-container max-w-3xl">
          <p className="text-sm leading-7 text-[color:var(--icms-charcoal)]/80">
            Your Zakah helps eligible families meet essential needs with dignity. Contributions are
            received through the Centre’s Zakah fund.
          </p>
          {zakahFunds.length > 0 ? (
            <p className="mt-4 text-sm font-semibold text-[color:var(--icms-forest)]">
              {zakahFunds[0].label}
            </p>
          ) : null}
          <Link href={`${base}/donate`} className="icms-btn-primary mt-6 inline-flex">
            {page.ctaPrimaryLabel || 'Give Zakah'}
          </Link>
        </div>
      </section>

      <section className="border-t border-black/5 bg-white py-10">
        <div className="icms-container flex flex-wrap items-center justify-center gap-4 px-4">
          <Link href={`${base}/about#administrative-structure`} className="icms-btn-secondary">
            Administrative structure
          </Link>
          <Link href={`${base}/donate`} className="icms-btn-primary">
            Give Zakah
          </Link>
        </div>
      </section>
    </>
  )
}
