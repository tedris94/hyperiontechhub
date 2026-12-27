import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTenantBySlug, mapTenantDoc } from '@/lib/icms/tenants'
import { formatNaira, getGovernanceRoster, getPageContent, getWaqfProjects } from '@/lib/icms/content'
import { getPublicBaseFromHeaders } from '@/lib/icms/public-base-server'
import PageHero from '@/components/icms/PageHero'
import CommitteeRoster from '@/components/icms/CommitteeRoster'
import {
  ANAS_WAQF_ASSETS,
  ANAS_WAQF_CONTRIBUTE_NOTE,
  ANAS_WAQF_TRUSTEES,
} from '@/lib/icms/anas-governance'

type Props = { params: Promise<{ tenant: string }> }

const MOSQUE_ENRICHMENT = {
  description:
    "A permanent endowment to fund the running costs of the mosque — electricity, maintenance, wudhu' facilities, and the Imam's honorarium — without reliance on weekly collections. Once the target is reached, returns from invested principal sustain operations indefinitely.",
  updates: [
    'Electrical rewiring of the main hall completed — March 2026',
    'Air conditioning serviced and refrigerant recharged — May 2026',
    'Investment of first tranche into CBN-compliant instrument — June 2026',
  ],
}

const ISLAMIYYAH_ENRICHMENT = {
  description:
    'Endowment to fund teacher salaries, learning materials, and building maintenance for the Islamiya school — ensuring education continues regardless of enrolment fluctuations. Includes a scholarship sub-fund for students from low-income households.',
  updates: [
    'Four new classrooms furnished with desks and whiteboards — January 2026',
    'Twelve scholarship awards issued for the 2025–2026 academic year',
    'Curriculum development for the new Aqeedah module — ongoing',
  ],
}

const GENERIC_UPDATES = [
  'Project governance and reporting cadence established',
  'Community briefing held for prospective contributors',
  'Stewardship review scheduled for the current quarter',
]

const WAQF_STEPS = [
  {
    step: '01',
    title: 'You contribute',
    body: 'You donate any amount to a named Waqf project. The contribution is recorded in your name as a Sadaqah Jariyah — a continuous charity.',
  },
  {
    step: '02',
    title: 'The principal is preserved',
    body: "Your contribution is pooled with others and invested in Shari'ah-compliant instruments. The principal itself is never spent.",
  },
  {
    step: '03',
    title: 'Returns fund the purpose',
    body: 'Annual returns from the investment are used exclusively for the stated purpose — mosque running costs, teacher salaries, scholarships.',
  },
  {
    step: '04',
    title: 'Reward continues',
    body: 'As long as the endowment is active and the community benefits, your reward accumulates — even long after your passing.',
  },
]

const WAQF_REASONS = [
  'Maintaining the physical structures of the Centre’s Masjid.',
  'Expanding the structures as needed.',
  'Paying salaries and allowances of the Masjid Chief Imam and assistants, Muezzins, and support staff.',
  'Supporting Da’awah activities of the Centre.',
  'Investment in Shariah-compliant ventures for growth and sustainability of the Fund.',
]

function GoldRule({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-px w-full bg-[color:var(--icms-gold)] opacity-55 ${className}`}
      aria-hidden
    />
  )
}

function enrichProject(title: string, summary: string) {
  const t = title.toLowerCase()
  if (t.includes('mosque') || t.includes('facility')) {
    return {
      description: MOSQUE_ENRICHMENT.description,
      updates: MOSQUE_ENRICHMENT.updates,
    }
  }
  if (t.includes('islamiyyah') || t.includes('school') || t.includes('learning')) {
    return {
      description: ISLAMIYYAH_ENRICHMENT.description,
      updates: ISLAMIYYAH_ENRICHMENT.updates,
    }
  }
  return {
    description:
      summary ||
      'A permanent endowment dedicated to continuous community benefit, with principal preserved and returns applied to the stated purpose.',
    updates: GENERIC_UPDATES,
  }
}

export default async function WaqfPage({ params }: Props) {
  const { tenant: slug } = await params
  const doc = await getTenantBySlug(slug)
  if (!doc) notFound()
  const tenant = mapTenantDoc(doc)
  const [waqfProjects, page] = await Promise.all([
    getWaqfProjects(doc.id),
    getPageContent(doc.id, 'waqf'),
  ])
  const base = await getPublicBaseFromHeaders(tenant.slug)
  const isAnas = slug === 'anas-bn-malik'
  const waqfTrustees = isAnas
    ? await getGovernanceRoster(doc.id, 'waqf-trustees', ANAS_WAQF_TRUSTEES.members)
    : []

  const STATUS_LABEL: Record<string, string> = {
    Active: 'Active — accepting contributions',
    Paused: 'Paused — contributions temporarily closed',
    Completed: 'Completed — target reached',
  }

  const projects = waqfProjects
    .filter((project) => project.status !== 'Archived')
    .map((project, index) => {
      // Admin-managed goal/raised take precedence; legacy placeholders only when no goal is set.
      const hasGoal = Number(project.goalAmount) > 0
      const goal = hasGoal ? Number(project.goalAmount) : index === 0 ? 50_000_000 : 20_000_000
      const raised = hasGoal
        ? Math.max(0, Number(project.raisedAmount) || 0)
        : project.raisedAmount != null
          ? Math.max(0, Number(project.raisedAmount) || 0)
          : Math.round((goal * Math.min(100, Math.max(0, Number(project.progress) || 0))) / 100)
      const pct = Math.min(100, Math.max(0, Math.round((raised / goal) * 100)))
      const enriched = enrichProject(project.title, project.summary)
      const status = project.status || 'Active'
      return {
        id: project.id,
        title: project.title,
        description: project.description || enriched.description,
        updates: project.updates?.length
          ? project.updates.map((u) => u.note).filter(Boolean)
          : enriched.updates,
        goal,
        raised,
        pct,
        isActive: status === 'Active',
        status: STATUS_LABEL[status] || STATUS_LABEL.Active,
      }
    })

  return (
    <>
      <PageHero
        tenant={tenant}
        patterned
        title={page.heroTitle || 'Waqf Fund'}
        subtitle={page.heroSubtitle || 'A lasting endowment supporting worship, education, and service to the Ummah.'}
      />

      {/* Understanding Waqf */}
      <section className="bg-[color:var(--icms-ivory)] px-8 py-20">
        <div className="mx-auto grid w-full max-w-[1280px] items-start gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-20">
          <div>
            <p className="mb-2 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-[color:var(--icms-gold)]">
              Understanding Waqf
            </p>
            <GoldRule />
            <h2 className="icms-display mt-3 text-3xl uppercase leading-snug text-[color:var(--icms-forest)] md:text-4xl">
              {page.introHeading || 'Reasons for the Waqf Fund'}
            </h2>

            <p
              className="icms-arabic mt-7 text-right text-[1.3rem] leading-relaxed text-[color:var(--icms-gold)]"
              dir="rtl"
            >
              إِذَا مَاتَ الْإِنسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلَّا مِنْ ثَلَاثَةٍ: صَدَقَةٌ جَارِيَةٌ
            </p>
            <p className="mb-6 mt-2 text-[0.72rem] italic text-[color:var(--icms-warm-gray)]">
              &ldquo;When a person dies his deeds cease, except for three: a continuing
              charity…&rdquo; — Sahih Muslim
            </p>
            <p className="mb-4 text-[0.88rem] leading-[1.85] text-[color:var(--icms-charcoal)]/85">
              {page.introBody || 'A Waqf is an Islamic endowment whose benefit flows continuously to the community while its principal is preserved.'}
            </p>
            <p className="mb-4 text-[0.88rem] leading-[1.85] text-[color:var(--icms-charcoal)]/85">
            </p>
            <ul className="mt-7 space-y-3 text-[0.88rem] leading-[1.85] text-[color:var(--icms-charcoal)]/85">
              {WAQF_REASONS.map((reason) => <li key={reason} className="flex gap-3"><span className="text-[color:var(--icms-gold)]">—</span><span>{reason}</span></li>)}
            </ul>
          </div>

          <div>
            <p className="icms-display mb-6 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--icms-gold)]">
              How a Waqf contribution works
            </p>
            <div className="flex flex-col">
              {WAQF_STEPS.map(({ step, title, body }, i) => (
                <div key={step}>
                  <div className="grid grid-cols-[48px_1fr] items-start gap-5 py-6">
                    <div className="pt-0.5 text-center">
                      <p className="icms-display text-xl font-bold leading-none text-[color:var(--icms-gold)]/60">
                        {step}
                      </p>
                    </div>
                    <div>
                      <p className="icms-display mb-1.5 text-[0.95rem] font-semibold text-[color:var(--icms-charcoal)]">
                        {title}
                      </p>
                      <p className="text-[0.83rem] leading-relaxed text-[color:var(--icms-warm-gray)]">
                        {body}
                      </p>
                    </div>
                  </div>
                  {i < WAQF_STEPS.length - 1 && (
                    <div className="h-px w-full bg-[color:var(--icms-gold)] opacity-14" aria-hidden />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="icms-section bg-white">
        <div className="icms-container grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">Why support the Waqf Fund</p>
            <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)]">Sadaqatul Jariyah with community impact</h2>
            <p className="mt-6 text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base">Supporting the Waqf Fund aligns with the Islamic doctrine of Sadaqatul Jariyah, offering continuous reward in this life and the hereafter. Your support also directly benefits the community, improving quality of life and helping foster a strong, united Ummah.</p>
          </div>
          <div className="border-l border-[color:var(--icms-gold)]/45 pl-8 lg:pl-12">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">Management</p>
            <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)]">Transparency and accountability</h2>
            <p className="mt-6 text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base">
              {isAnas
                ? ANAS_WAQF_TRUSTEES.intro
                : 'The Waqf Fund will be managed by a Board of Trustees (Mutawallis), guided by renowned Shariah Advisers to ensure that all supported activities comply with Islamic principles. Regular financial and audit reports will be provided to contributors.'}
            </p>
          </div>
        </div>
      </section>

      {isAnas ? (
        <section className="icms-section bg-[color:var(--icms-ivory)]">
          <div className="icms-container">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
              Mutawallis
            </p>
            <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)] md:text-4xl">
              {ANAS_WAQF_TRUSTEES.heading}
            </h2>
            <div className="mt-10">
              <CommitteeRoster people={waqfTrustees} />
            </div>
          </div>
        </section>
      ) : null}

      {isAnas ? (
        <section className="icms-section bg-white">
          <div className="icms-container">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">
              Stewardship
            </p>
            <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)] md:text-4xl">
              {ANAS_WAQF_ASSETS.heading}
            </h2>
            <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base">
              {ANAS_WAQF_ASSETS.intro}
            </p>
            <ul className="mt-8 max-w-3xl space-y-4">
              {ANAS_WAQF_ASSETS.items.map((item) => (
                <li
                  key={item}
                  className="flex gap-4 border-t border-[color:var(--icms-gold)]/35 pt-4 text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base"
                >
                  <span className="mt-2 h-px w-6 shrink-0 bg-[color:var(--icms-gold)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="icms-section bg-[color:var(--icms-ivory)]">
        <div className="icms-container">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--icms-gold)]">How to contribute</p>
          <GoldRule />
          <h2 className="icms-display mt-3 text-3xl uppercase text-[color:var(--icms-forest)] md:text-4xl">Several ways to leave a legacy</h2>
          {isAnas ? (
            <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[color:var(--icms-warm-gray)] md:text-base">
              {ANAS_WAQF_CONTRIBUTE_NOTE}
            </p>
          ) : null}
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              [
                'Bank transfers',
                isAnas
                  ? 'Transfer to the Waqf Fund account: JAIZ Bank, ANAS BIN MALIK ISLAMIC CENTRE WAQF FUND, account number 0023423440. Use Waqf in the narration.'
                  : 'Direct transfers can be made to the Waqf Fund account. Account details are available upon request.',
              ],
              [
                'Centre office',
                isAnas
                  ? 'Contributions may be made at the office of Anas Bn Malik Islamic Centre, AMSSCO Platinum City Estate, Galadimawa, Abuja.'
                  : 'Visit the centre office during published hours.',
              ],
              [
                'Imam’s office',
                isAnas
                  ? 'Contributions may also be made at the office of the Chief Imam of Anas Bn Malik Islamic Centre Masjid.'
                  : 'Visit the office of the Chief Imam at the Centre Masjid.',
              ],
              ['In-kind / legacy', 'Support through donations of real estate, or by leaving the Waqf Fund in your will.'],
            ].map(([title, body]) => (
              <article key={title} className="border-t border-[color:var(--icms-gold)]/45 pt-5">
                <h3 className="icms-display text-lg uppercase text-[color:var(--icms-forest)]">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[color:var(--icms-warm-gray)]">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Current Projects */}
      <section
        className="border-t border-[color:var(--icms-gold)]/13 px-8 py-20"
        style={{ background: '#F2EFE7' }}
      >
        <div className="mx-auto w-full max-w-[1280px]">
          <div className="mb-12">
            <p className="mb-2 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-[color:var(--icms-gold)]">
              Current Projects
            </p>
            <GoldRule />
            <h2 className="icms-display mt-3 text-3xl uppercase leading-snug text-[color:var(--icms-forest)] md:text-4xl">
              Active Waqf Funds
            </h2>
          </div>

          <div className="flex flex-col">
            {projects.map((project) => (
              <article
                key={project.id}
                className="border-t-2 border-[color:var(--icms-gold)] py-10"
              >
                <div className="grid items-start gap-10 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] md:gap-16">
                  <div>
                    <p className="mb-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--icms-gold)]">
                      Waqf Project
                    </p>
                    <h3 className="icms-display mb-4 text-[clamp(1.1rem,2vw,1.5rem)] font-bold leading-snug text-[color:var(--icms-charcoal)]">
                      {project.title}
                    </h3>
                    <p className="mb-6 text-[0.88rem] leading-[1.85] text-[color:var(--icms-charcoal)]/85">
                      {project.description}
                    </p>

                    <div className="mb-6">
                      <div className="mb-2 flex justify-between text-xs text-[color:var(--icms-warm-gray)]">
                        <span>
                          Raised:{' '}
                          <strong className="font-semibold text-[color:var(--icms-charcoal)]">
                            {formatNaira(project.raised)}
                          </strong>
                        </span>
                        <span>
                          Goal:{' '}
                          <strong className="font-semibold text-[color:var(--icms-charcoal)]">
                            {formatNaira(project.goal)}
                          </strong>
                        </span>
                      </div>
                      <div className="h-1 rounded-sm bg-[color:var(--icms-gold)]/16">
                        <div
                          className="h-full rounded-sm bg-[color:var(--icms-gold)] transition-[width] duration-500"
                          style={{ width: `${project.pct}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[0.7rem] text-[color:var(--icms-warm-gray)]">
                        {project.pct}% of target reached
                      </p>
                    </div>

                    <p className="mb-5 text-[0.72rem] font-medium text-[color:var(--icms-emerald)]">
                      ● {project.status}
                    </p>

                    {project.isActive ? (
                      <Link
                        href={`${base}/donate`}
                        className="icms-btn-primary text-[0.76rem] uppercase tracking-[0.1em]"
                      >
                        Contribute to this Waqf
                      </Link>
                    ) : null}
                  </div>

                  <div className="rounded border border-[color:var(--icms-gold)]/13 bg-[color:var(--icms-ivory)] p-6">
                    <p className="icms-display mb-3 text-[0.62rem] font-semibold uppercase tracking-[0.15em] text-[color:var(--icms-gold)]">
                      Recent Updates
                    </p>
                    <div className="mb-4 h-px w-full bg-[color:var(--icms-gold)] opacity-25" aria-hidden />
                    <ul className="flex flex-col gap-3">
                      {project.updates.map((u) => (
                        <li key={u} className="flex items-start gap-2.5">
                          <span className="mt-0.5 shrink-0 text-[color:var(--icms-gold)]">—</span>
                          <span className="text-[0.82rem] leading-relaxed text-[color:var(--icms-charcoal)]/85">
                            {u}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}

            {projects.length === 0 && (
              <p className="py-8 text-[0.88rem] text-[color:var(--icms-warm-gray)]">
                No active Waqf projects are listed yet.
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
