import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTenantBySlug, mapTenantDoc } from '@/lib/icms/tenants'
import { getPublicBaseFromHeaders } from '@/lib/icms/public-base-server'
import { ICMS_MEDIA } from '@/lib/icms/media-assets'
import { getGovernanceRoster } from '@/lib/icms/content'
import { ANAS_WOMEN_DAWAH } from '@/lib/icms/anas-governance'
import PageHero from '@/components/icms/PageHero'
import CommitteeRoster from '@/components/icms/CommitteeRoster'

type Props = { params: Promise<{ tenant: string }> }

export default async function WomenDawahPage({ params }: Props) {
  const { tenant: slug } = await params
  if (slug !== 'anas-bn-malik') notFound()
  const doc = await getTenantBySlug(slug)
  if (!doc) notFound()
  const tenant = mapTenantDoc(doc)
  const base = await getPublicBaseFromHeaders(tenant.slug)
  const content = ANAS_WOMEN_DAWAH
  const members = await getGovernanceRoster(doc.id, 'women-dawah', ANAS_WOMEN_DAWAH.members)

  return (
    <>
      <PageHero
        tenant={tenant}
        patterned
        title={content.heroTitle}
        subtitle={content.heroSubtitle}
      />

      <section className="icms-section bg-white">
        <div className="icms-container grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div className="relative min-h-[360px] overflow-hidden bg-[color:var(--icms-ivory)] lg:min-h-[480px]">
            <Image
              src={ICMS_MEDIA.community}
              alt="AMSSCO Women in Da’awa — community service"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 42vw"
              priority
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[color:var(--icms-forest)]/90 to-transparent p-6 pt-20">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
                Anas Bn Malik Islamic Centre
              </p>
              <p className="mt-2 text-sm text-white/85">AMSSCO Women in Da’awa · Galadimawa</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
              {content.aimHeading}
            </p>
            <h2 className="icms-display mt-3 text-3xl uppercase leading-snug text-[color:var(--icms-forest)] md:text-4xl">
              Why Women in Da’awa exists
            </h2>
            <div className="my-6 h-16 w-px bg-[color:var(--icms-gold)]" />
            <p className="text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base">
              {content.aim}
            </p>
          </div>
        </div>
      </section>

      <section className="icms-section bg-[color:var(--icms-ivory)]">
        <div className="icms-container">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
            {content.objectivesHeading}
          </p>
          <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)] md:text-4xl">
            Fifteen pillars of service
          </h2>
          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base">
            {content.objectivesIntro}
          </p>
          <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {content.objectives.map((item, index) => (
              <li
                key={item.title}
                className="border-t border-[color:var(--icms-gold)]/45 bg-white/60 pt-5"
              >
                <p className="icms-display text-2xl text-[color:var(--icms-gold)]/60">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="icms-display mt-2 text-lg uppercase text-[color:var(--icms-forest)]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[color:var(--icms-warm-gray)]">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-12">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
              Membership
            </p>
            <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)]">
              Serving sisters
            </h2>
            <div className="mt-8">
              <CommitteeRoster
                people={members}
                emptyLabel="Membership roster to be published when the Centre provides the names of serving sisters."
              />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-black/5 bg-white py-10">
        <div className="icms-container flex flex-wrap items-center justify-center gap-4 px-4">
          <Link href={`${base}/about#administrative-structure`} className="icms-btn-secondary">
            Administrative structure
          </Link>
          <Link href={`${base}/dawah`} className="icms-btn-primary">
            Da’awah Sub-Committee
          </Link>
        </div>
      </section>
    </>
  )
}
