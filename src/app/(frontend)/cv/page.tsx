import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import BackToTop from '@/components/BackToTop'
import { Download, ExternalLink, Mail, MapPin, Phone } from 'lucide-react'

const CV_PDF = '/cv/Idris-Bala-Usman-CV.pdf'
const CV_DOWNLOAD = '/api/cv/download'

export const metadata: Metadata = {
  title: 'Idris Bala Usman — CV | Hyperion Tech Hub',
  description:
    'Curriculum vitae for Idris Bala Usman, AI-native full-stack engineer, product builder, and technical trainer. View, read, or download the CV.',
}

const skillGroups = [
  {
    label: 'AI delivery',
    items: 'Cursor agents, MCP, agent review gates, Playwright visual QA, Gemini OCR',
  },
  {
    label: 'Languages',
    items: 'TypeScript, JavaScript, PHP, C#, SQL, Python',
  },
  {
    label: 'Frontend',
    items: 'Next.js 15, React 19, Tailwind CSS, shadcn/ui, Vite, Blazor',
  },
  {
    label: 'Backend',
    items: 'Node.js, Express, Payload CMS 3, WordPress plugins, REST APIs, Prisma, Knex',
  },
  {
    label: 'Data and cloud',
    items: 'PostgreSQL, MySQL, SQLite, Supabase, Azure, Vercel, Netlify',
  },
  {
    label: 'Integrations',
    items: 'Paystack, Bunny Stream, Brevo/SMTP, WhatsApp Business API, cPanel UAPI',
  },
  {
    label: 'Practices',
    items: 'Multi-tenant SaaS, RBAC, session/JWT auth, audit logs, migrations, technical documentation',
  },
]

const experience = [
  {
    period: '2025 – Present',
    role: 'Founder and Lead Software Engineer',
    org: 'Hyperion Tech Hub, Abuja',
    links: [{ href: 'https://hyperiontechhub.com', label: 'hyperiontechhub.com' }],
    points: [
      'Built and operate the company platform on Next.js 15, Payload CMS 3, PostgreSQL/Supabase, Paystack, and Bunny Stream, with LMS, CMS, and role-based dashboards.',
      'Shipped Hyperion ICMS, a multi-tenant Islamic centre system with path, subdomain, custom-domain, and standalone client deploys. Live tenant: Anas bn Malik Islamic Center.',
      'Shipped Hyperion ID Studio, a multi-tenant ID and badge platform with organisation isolation, RBAC, audit logging, and SaaS or dedicated modes.',
      'Designed Hyperion EduSuite for school operations: students, attendance, exams, results, fees, notices, and school memberships.',
      'Delivered and still support live school systems for Bright Olivelight Schools, Haqqul Mubeen Islamic Schools, and Model Islamic Education Foundation.',
      'Built Educare add-ons used in production: results emailer, custom and Arabic RTL report cards, role manager, and AI OCR results filler.',
      'Run delivery with coding agents and MCP tooling, then review, test, document, train staff, and stay on for support.',
    ],
  },
  {
    period: '2023 – Present',
    role: 'Lead Software Engineer and Technical Trainer',
    org: 'Tololus Global Resources Ltd',
    links: [
      { href: 'https://tololus.com', label: 'tololus.com' },
      { href: 'https://github.com/tedris94/Tololus', label: 'github.com/tedris94/Tololus' },
    ],
    points: [
      'Designed and maintain the corporate platform: Express + TypeScript API, React/Vite client, MySQL, CMS, HR, recruitment, and support tickets.',
      'Implemented invitation-only staff access, capability-based RBAC, hashed tokens, private CV/HR file downloads, and audit-friendly workflows.',
      'Led mentoring, code review, and training for junior developers on architecture, .NET Core, Blazor, and modern web delivery.',
    ],
  },
  {
    period: '2019 – 2023',
    role: 'Microsoft Certified Trainer, Program Manager and Azure Administrator',
    org: 'IKONS System Ltd',
    links: [],
    points: [
      'Delivered Microsoft training in Azure, Windows Server, SCCM, and cloud administration, including certification-prep labs.',
      'Wrote instructional materials and mentored trainees through exam readiness and hands-on cloud practice.',
    ],
  },
  {
    period: '2013 – 2014',
    role: 'IT Training Support Staff, System Engineer and Instructor',
    org: 'IKONS System Ltd and Hemozi Computer College',
    links: [],
    points: [
      'Taught programming basics, operating systems, and system maintenance; supported ICT labs, troubleshooting, and learner assessments.',
    ],
  },
]

const products = [
  {
    name: 'Fizam Table Water',
    detail:
      'fizam.ng. Next.js, Payload CMS, Paystack, SQLite. Marketing site, online ordering, webhooks, HR/jobs, and staff dashboards.',
  },
  {
    name: 'MAQ Virtual Qur’anic Madarasah',
    detail:
      'Next.js, TypeScript, Prisma, PostgreSQL, NextAuth. Public site, student dashboard, and admin CMS.',
  },
  {
    name: 'cPanel Email Accounts Manager',
    detail:
      'PHP 8, MySQL, cPanel UAPI. Client mailbox portal with API tokens, bulk import, and a guided installer.',
    href: 'https://github.com/tedris94/cPanel_Email_Accounts_Manager',
  },
  {
    name: 'School results automation',
    detail:
      'PHP, WordPress, Gemini OCR, WhatsApp, PDF. Parent delivery of report cards, Arabic RTL templates, and AI-assisted mark entry.',
  },
]

const certifications = [
  'Microsoft Certified Trainer (MCT)',
  'Microsoft Certified: Azure Administrator Associate (previously held)',
  'Approved Technical Trainer (ATT), IAMMCT',
]

export default function CvPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="pt-28 pb-20">
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <section className="bg-white rounded-3xl shadow-lg overflow-hidden border border-gray-100">
            <div className="bg-gradient-to-r from-[#1A2BC2] to-[#0D0D52] text-white px-6 py-10 md:px-10">
              <p className="text-sm uppercase tracking-[0.2em] text-white/70 mb-3">
                For job providers and recruiters
              </p>
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                <div className="h-32 w-32 rounded-full overflow-hidden border-2 border-white/30 shrink-0 bg-[#111827]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/cv/idris-bala-usman.jpg"
                    alt="Idris Bala Usman"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <div className="flex-1">
                  <h1 className="text-3xl md:text-4xl font-semibold mb-2">Idris Bala Usman</h1>
                  <p className="text-white/90 text-lg">
                    AI-Native Full-Stack Engineer | Product Builder | Technical Trainer
                  </p>
                </div>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={CV_DOWNLOAD}
                  className="inline-flex items-center gap-2 bg-white text-[#1A2BC2] hover:bg-gray-100 px-5 py-2.5 rounded-lg font-semibold"
                >
                  <Download className="w-4 h-4" />
                  Download CV (PDF)
                </a>
                <a
                  href={CV_PDF}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-white/40 hover:bg-white/10 px-5 py-2.5 rounded-lg font-semibold"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open PDF
                </a>
              </div>
            </div>

            <div className="px-6 py-8 md:px-10 grid md:grid-cols-3 gap-4 text-sm text-gray-700 border-b">
              <a
                href="mailto:u.idris@hyperiontechhub.com"
                className="inline-flex items-center gap-2 hover:text-[#1A2BC2]"
              >
                <Mail className="w-4 h-4 text-[#1A2BC2]" />
                u.idris@hyperiontechhub.com
              </a>
              <a href="tel:+2349064951938" className="inline-flex items-center gap-2 hover:text-[#1A2BC2]">
                <Phone className="w-4 h-4 text-[#1A2BC2]" />
                +234 906 495 1938
              </a>
              <a href="tel:+2348116955199" className="inline-flex items-center gap-2 hover:text-[#1A2BC2]">
                <Phone className="w-4 h-4 text-[#1A2BC2]" />
                +234 811 695 5199
              </a>
              <p className="inline-flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#1A2BC2] mt-0.5" />
                Abuja, Nigeria
              </p>
              <a
                href="https://github.com/tedris94"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#1A2BC2]"
              >
                github.com/tedris94
              </a>
              <a
                href="https://hyperiontechhub.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#1A2BC2]"
              >
                hyperiontechhub.com
              </a>
            </div>

            <div className="px-6 py-10 md:px-10 space-y-10">
              <section>
                <h2 className="text-2xl text-[#1B1C1E] mb-3">Summary</h2>
                <p className="text-gray-600 leading-relaxed">
                  Full-stack engineer who designs, ships, and supports production systems for schools,
                  Islamic centres, and SMEs in Nigeria. Current work is TypeScript, Next.js, Payload
                  CMS, Node.js, PHP/WordPress, and cloud deploys. Delivery is AI-native: I direct
                  coding agents through architecture, implementation, review, and release, and I stay
                  accountable for security, data, payments, and client handover. Microsoft Certified
                  Trainer with experience leading developers and training professionals.
                </p>
              </section>

              <section>
                <h2 className="text-2xl text-[#1B1C1E] mb-4">Skills</h2>
                <div className="space-y-3">
                  {skillGroups.map((group) => (
                    <div key={group.label} className="grid md:grid-cols-[10rem_1fr] gap-1 md:gap-4">
                      <p className="text-sm font-semibold text-[#1A2BC2]">{group.label}</p>
                      <p className="text-gray-600">{group.items}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="text-2xl text-[#1B1C1E] mb-4">Experience</h2>
                <div className="space-y-6">
                  {experience.map((job) => (
                    <article key={`${job.role}-${job.period}`} className="border border-gray-100 rounded-2xl p-5">
                      <p className="text-sm text-[#1A2BC2] font-semibold">{job.period}</p>
                      <h3 className="text-lg text-[#1B1C1E] mt-1">{job.role}</h3>
                      <p className="text-gray-500 mb-2">{job.org}</p>
                      {job.links.length > 0 ? (
                        <p className="text-sm mb-3 flex flex-wrap gap-x-3 gap-y-1">
                          {job.links.map((link) => (
                            <a
                              key={link.href}
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#1A2BC2] hover:underline"
                            >
                              {link.label}
                            </a>
                          ))}
                        </p>
                      ) : null}
                      <ul className="list-disc pl-5 space-y-1 text-gray-600">
                        {job.points.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="text-2xl text-[#1B1C1E] mb-4">Selected products</h2>
                <div className="space-y-4">
                  {products.map((product) => (
                    <article key={product.name} className="border border-gray-100 rounded-2xl p-5">
                      <h3 className="text-lg text-[#1B1C1E]">{product.name}</h3>
                      <p className="text-gray-600 mt-1">{product.detail}</p>
                      {product.href ? (
                        <a
                          href={product.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block mt-2 text-sm text-[#1A2BC2] hover:underline"
                        >
                          {product.href.replace('https://', '')}
                        </a>
                      ) : null}
                    </article>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="text-2xl text-[#1B1C1E] mb-3">Education</h2>
                <div className="space-y-4 text-gray-600">
                  <div>
                    <p className="font-semibold text-[#1B1C1E]">B.Sc. Computer Science (Upper Division)</p>
                    <p>Ahmadu Bello University, Zaria · 2014 – 2018</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1B1C1E]">
                      Diploma in Education (ICT and Computer Engineering)
                    </p>
                    <p>Hemozi Computer College, Abuja · 2013 – 2014</p>
                  </div>
                </div>
              </section>

              <section>
                <h2 className="text-2xl text-[#1B1C1E] mb-3">Certifications</h2>
                <ul className="list-disc pl-5 space-y-2 text-gray-600">
                  {certifications.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>

              <section>
                <h2 className="text-2xl text-[#1B1C1E] mb-3">Languages</h2>
                <p className="text-gray-600">English, Egbira, Hausa, Arabic</p>
              </section>

              <section className="rounded-2xl bg-gray-50 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-xl text-[#1B1C1E] mb-1">Need the original document?</h2>
                  <p className="text-gray-600">
                    Recruiters can read this page online or download the PDF copy of the CV.
                  </p>
                </div>
                <a
                  href={CV_DOWNLOAD}
                  className="inline-flex items-center justify-center gap-2 bg-[#1A2BC2] hover:bg-[#0D0D52] text-white px-5 py-2.5 rounded-lg font-semibold"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </a>
              </section>

              <p className="text-sm text-gray-500">
                Share this page with hiring teams:{' '}
                <Link href="/cv" className="text-[#1A2BC2] hover:underline">
                  hyperiontechhub.com/cv
                </Link>
              </p>
            </div>
          </section>
        </div>
      </main>
      <Footer />
      <BackToTop />
    </div>
  )
}
