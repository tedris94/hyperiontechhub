'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import Link from 'next/link'
import IdStudioLogo from '@/components/idstudio/IdStudioLogo'
import SampleCardPreview from '@/components/idstudio/SampleCardPreview'
import { IDSTUDIO_PLANS, formatNgn, yearlyMonthlyEquivalent } from '@/lib/idstudio/pricing'

type AppView = 'landing' | 'login' | 'register' | 'onboarding' | 'app' | 'verification' | 'admin'

interface LandingProps {
  onNavigate: (view: AppView) => void
}

const FEATURES = [
  { icon: '🎨', title: 'Drag-and-Drop Designer', desc: 'Build professional ID cards visually — no design skills needed. Layers, shapes, photos, signatures, and dynamic data fields.' },
  { icon: '🏢', title: 'Organization Brand Kit', desc: 'Upload your logo, define brand colors, fonts and assets. Every card automatically reflects your organization’s identity.' },
  { icon: '⚡', title: 'Bulk Card Generation', desc: 'Import employees via CSV, map columns, validate records, and generate hundreds of personalized cards in seconds.' },
  { icon: '📱', title: 'QR Verification', desc: 'Every card carries a real verification QR. Scan to confirm identity online, including the Nigerian-standard reverse.' },
  { icon: '👥', title: 'Employee Directory', desc: 'Manage departments, photos, holder signatures, authorised officer signatures, and organization custom fields.' },
  { icon: '🖨️', title: 'Print-Ready Export', desc: 'Export PNG or PDF print sheets with front and back. Arabic fonts are built in for Islamic schools and organizations.' },
]

const TEMPLATES = [
  { name: 'Corporate Blue', note: 'Employee ID with QR front and Nigerian reverse' },
  { name: 'School Green', note: 'Student cards for colleges and academies' },
  { name: 'Visitor Amber', note: 'Short-stay badges with expiry' },
  { name: 'Islamic Bilingual', note: 'English and Arabic layouts with Naskh fonts' },
]

const ORG_TYPES = ['Companies', 'Schools', 'Universities', 'Hospitals', 'Government Agencies', 'NGOs', 'Banks', 'Security Firms', 'Religious Organizations', 'Event Organizations']

const HOW_IT_WORKS = [
  { step: '01', title: 'Create your workspace', desc: 'Register your organization and set up your brand kit in minutes.' },
  { step: '02', title: 'Add your employees', desc: 'Import from CSV or add manually. Attach photos, signatures, and custom fields.' },
  { step: '03', title: 'Design your ID card', desc: 'Pick a template or start from scratch. Your brand, your layout, your reverse.' },
  { step: '04', title: 'Generate & print', desc: 'Generate cards for all employees. Export PDF, print sheets, or scan QR to verify.' },
]

const NAV = [
  { label: 'Features', href: '#features' },
  { label: 'Templates', href: '#templates' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Enterprise', href: '#enterprise' },
]

function scrollToSection(hash: string) {
  const id = hash.replace('#', '')
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  window.history.replaceState(null, '', hash)
}

export default function Landing({ onNavigate }: LandingProps) {
  const [yearly, setYearly] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 480)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const onSectionClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault()
    setMenuOpen(false)
    scrollToSection(href)
  }

  return (
    <div className="min-h-screen bg-[#F8F9FC] overflow-x-hidden">
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-[#E2E6F0]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <Link href="/idstudio" aria-label="Hyperion ID Studio home">
            <IdStudioLogo size={32} />
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} onClick={(event) => onSectionClick(event, item.href)} className="text-sm text-[#6B7080] hover:text-[#1A2BC2] font-medium">
                {item.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button type="button" className="md:hidden text-sm font-medium text-[#3A3C42]" onClick={() => setMenuOpen((v) => !v)}>
              Menu
            </button>
            <button onClick={() => onNavigate('login')} className="hidden sm:block text-sm font-medium text-[#3A3C42] hover:text-[#1A2BC2] px-3 py-2">Sign In</button>
            <button onClick={() => { sessionStorage.removeItem('idstudio-plan-intent'); onNavigate('register') }} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm font-semibold hover:bg-[#0D1E9A] shadow-md shadow-[#1A2BC2]/25">
              Get Started
            </button>
          </div>
        </div>
        {menuOpen ? (
          <div className="md:hidden border-t border-[#E2E6F0] bg-white px-6 py-3 space-y-2">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} onClick={(event) => onSectionClick(event, item.href)} className="block text-sm text-[#3A3C42] py-1">
                {item.label}
              </a>
            ))}
          </div>
        ) : null}
      </nav>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0D0D52] via-[#1A2BC2] to-[#4F6AFF]"></div>
        <div className="absolute inset-0 opacity-[0.07]">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs><pattern id="hero-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M 50 0 L 0 0 0 50" fill="none" stroke="white" strokeWidth="0.5"/></pattern></defs>
            <rect width="100%" height="100%" fill="url(#hero-grid)" />
          </svg>
        </div>
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-white/5 pointer-events-none"></div>
        <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-[#4F6AFF]/30 blur-3xl pointer-events-none"></div>

        <div className="relative max-w-7xl mx-auto px-6 pt-24 pb-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/10 text-white/80 border border-white/20 rounded-full px-3 py-1.5 text-xs font-medium mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>
              Proprietary ID platform of Hyperion Tech Hub
            </div>
            <h1 className="font-display font-bold text-white text-5xl lg:text-6xl leading-tight mb-5">
              Professional<br/>
              <span className="text-[#A5B4FC]">ID Cards.</span><br/>
              Powerful Identity<br/>Management.
            </h1>
            <p className="text-white/70 text-lg leading-relaxed mb-8 max-w-lg">
              Create, manage, verify and print professional organizational IDs from one platform. Built for companies, schools, hospitals, governments, and more.
            </p>
            <div className="flex flex-wrap gap-3">
              <button onClick={() => { sessionStorage.removeItem('idstudio-plan-intent'); onNavigate('register') }} className="px-6 py-3 bg-white text-[#1A2BC2] rounded-xl font-semibold text-base hover:bg-white/90 shadow-xl">
                Get Started Free
              </button>
              <button onClick={() => onNavigate('login')} className="px-6 py-3 bg-white/15 text-white border border-white/25 rounded-xl font-medium text-base hover:bg-white/25">
                Sign in →
              </button>
            </div>
            <div className="flex items-center gap-4 mt-8">
              <img src="/idstudio/samples/dummy-holder.svg" alt="" className="w-8 h-8 rounded-full border-2 border-[#1A2BC2] object-cover bg-[#E8EDFF]" />
              <div className="text-white/60 text-sm">Priced for volume: more organizations, more cards, lower cost per ID.</div>
            </div>
          </div>

          <div className="flex items-center justify-center relative min-h-[420px]">
            <div className="absolute left-2 sm:left-8 top-6 rotate-[-8deg] opacity-80">
              <SampleCardPreview side="back" width={210} />
            </div>
            <div className="relative z-10 ml-16 sm:ml-24">
              <SampleCardPreview side="front" width={230} />
            </div>
            <div className="absolute -right-2 top-16 bg-white rounded-xl shadow-xl border border-[#E2E6F0] p-3 text-xs hidden sm:block">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-2 h-2 rounded-full bg-[#22C55E]"></div>
                <span className="font-semibold text-[#1B1C1E]">Live QR sample</span>
              </div>
              <div className="text-[10px] text-[#9CA3B0] space-y-0.5">
                <div>Front and Nigerian reverse</div>
                <div>Scannable verification code</div>
                <div>Holder: Amina Bello</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-[#0D0D52] py-3 overflow-hidden">
        <div className="flex gap-6 animate-pulse items-center">
          {[...ORG_TYPES, ...ORG_TYPES].map((t, i) => (
            <span key={i} className="text-white/40 text-xs font-medium whitespace-nowrap px-2">• {t}</span>
          ))}
        </div>
      </div>

      <section id="features" className="max-w-7xl mx-auto px-6 py-20 scroll-mt-20">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 bg-[#EEF2FF] text-[#1A2BC2] rounded-full px-3 py-1.5 text-xs font-semibold mb-4">Everything you need</div>
          <h2 className="font-display font-bold text-[#1B1C1E] text-4xl mb-4">One platform for every<br/>organization&apos;s identity needs</h2>
          <p className="text-[#6B7080] text-lg max-w-xl mx-auto">From a 20-person startup to a multi-campus institution — Hyperion ID Studio scales with your organization.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat) => (
            <div key={feat.title} className="bg-white border border-[#E2E6F0] rounded-2xl p-6 hover:shadow-lg hover:shadow-[#1A2BC2]/8 hover:border-[#1A2BC2]/30 group">
              <div className="text-3xl mb-4">{feat.icon}</div>
              <h3 className="font-display font-bold text-[#1B1C1E] text-lg mb-2">{feat.title}</h3>
              <p className="text-[#6B7080] text-sm leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="templates" className="bg-white border-y border-[#E2E6F0] scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-[#EEF2FF] text-[#1A2BC2] rounded-full px-3 py-1.5 text-xs font-semibold mb-4">Templates</div>
            <h2 className="font-display font-bold text-[#1B1C1E] text-4xl mb-4">Start from a ready card system</h2>
            <p className="text-[#6B7080] text-lg max-w-xl mx-auto">Each starter includes a front and the Nigerian government-style reverse with address, next of kin, signatures, QR, and barcode.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TEMPLATES.map((item) => (
              <div key={item.name} className="rounded-2xl border border-[#E2E6F0] p-5 bg-[#F8F9FC]">
                <div className="font-display font-bold text-[#1B1C1E]">{item.name}</div>
                <p className="text-sm text-[#6B7080] mt-2">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#0D0D52] py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-white/10 text-white/70 rounded-full px-3 py-1.5 text-xs font-semibold mb-4">Get started in minutes</div>
            <h2 className="font-display font-bold text-white text-4xl mb-4">How Hyperion ID Studio works</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((step, i) => (
              <div key={step.step} className="relative">
                {i < HOW_IT_WORKS.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-[calc(100%_-_12px)] w-full h-px bg-white/10 z-0"></div>
                )}
                <div className="relative z-10 bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10">
                  <div className="font-mono text-[#4F6AFF] text-xs font-bold mb-3">{step.step}</div>
                  <h3 className="font-display font-semibold text-white text-base mb-2">{step.title}</h3>
                  <p className="text-white/50 text-sm leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-20 scroll-mt-20" id="pricing">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-[#EEF2FF] text-[#1A2BC2] rounded-full px-3 py-1.5 text-xs font-semibold mb-4">Volume pricing</div>
          <h2 className="font-display font-bold text-[#1B1C1E] text-4xl mb-4">Start free. Scale when you&apos;re ready.</h2>
          <p className="text-[#6B7080] text-lg max-w-2xl mx-auto">Lower than local desktop licences and below typical Nigerian cloud badge plans, so more organizations can issue cards.</p>
          <div className="mt-6 inline-flex rounded-xl border border-[#E2E6F0] bg-white p-1">
            <button type="button" onClick={() => setYearly(false)} className={`px-4 py-2 rounded-lg text-sm font-semibold ${!yearly ? 'bg-[#1A2BC2] text-white' : 'text-[#6B7080]'}`}>Monthly</button>
            <button type="button" onClick={() => setYearly(true)} className={`px-4 py-2 rounded-lg text-sm font-semibold ${yearly ? 'bg-[#1A2BC2] text-white' : 'text-[#6B7080]'}`}>Yearly · save 20%</button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {IDSTUDIO_PLANS.map((plan) => {
            const custom = plan.key === 'enterprise'
            const amount = yearly ? yearlyMonthlyEquivalent(plan.priceYearly) : plan.priceMonthly
            return (
              <div key={plan.name} className={`relative rounded-2xl border overflow-hidden ${plan.highlight ? 'border-[#1A2BC2] shadow-xl shadow-[#1A2BC2]/15' : 'border-[#E2E6F0] bg-white'}`}>
                {plan.highlight ? <div className="absolute top-0 left-0 right-0 h-1 bg-[#1A2BC2]"></div> : null}
                {plan.highlight ? <div className="absolute -top-0 right-4 bg-[#1A2BC2] text-white text-[10px] font-semibold px-2 py-0.5 rounded-b-lg">Popular</div> : null}
                <div className={`p-6 ${plan.highlight ? 'bg-[#EEF2FF]' : ''}`}>
                  <div className="font-display font-bold text-[#1B1C1E] text-lg">{plan.name}</div>
                  <div className="text-xs text-[#9CA3B0] mt-0.5 mb-4">{plan.desc}</div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-display font-bold text-3xl text-[#1B1C1E]">{custom ? 'Custom' : formatNgn(amount)}</span>
                    {!custom ? <span className="text-[#9CA3B0] text-sm">/mo</span> : null}
                  </div>
                  {!custom && yearly ? <div className="text-xs text-[#1A2BC2] mt-1">{formatNgn(plan.priceYearly)} billed yearly</div> : null}
                </div>
                <div className="px-6 pb-6">
                  <ul className="space-y-2 mb-5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 text-sm text-[#3A3C42]">
                        <svg className="w-4 h-4 text-[#10B981] shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                        {f}
                      </li>
                    ))}
                  </ul>
                  {custom ? (
                    <a href="mailto:hello@hyperiontechhub.com" className="block w-full py-2.5 rounded-xl text-sm font-semibold text-center border border-[#E2E6F0] text-[#1B1C1E] hover:bg-[#F8F9FC]">
                      Contact Sales
                    </a>
                  ) : (
                    <button onClick={() => {
                      sessionStorage.setItem('idstudio-plan-intent', JSON.stringify({ planKey: plan.key, interval: yearly ? 'yearly' : 'monthly' }))
                      onNavigate('register')
                    }}
                      className={`w-full py-2.5 rounded-xl text-sm font-semibold ${plan.highlight ? 'bg-[#1A2BC2] text-white hover:bg-[#0D1E9A]' : 'border border-[#E2E6F0] text-[#1B1C1E] hover:bg-[#F8F9FC]'}`}>
                      Get Started
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-8 rounded-2xl border border-[#E2E6F0] bg-white p-5 text-sm text-[#6B7080]">
          Market check: HID Asure ID Solo is listed in Nigeria from ₦189,000 one-time, Asure ID Express around ₦850,500, and Veri-ID Growth at ₦15,000/month. Hyperion ID Studio Starter is ₦6,500/month or ₦62,400/year, Professional is ₦12,500/month or ₦120,000/year, and Business is ₦25,000/month or ₦240,000/year. Yearly billing saves 20%.
        </div>
      </section>

      <section id="enterprise" className="max-w-7xl mx-auto px-6 pb-20 scroll-mt-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0D0D52] via-[#1A2BC2] to-[#4F6AFF] p-10 text-center text-white">
          <div className="absolute inset-0 opacity-10">
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs><pattern id="cta-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5"/></pattern></defs>
              <rect width="100%" height="100%" fill="url(#cta-grid)" />
            </svg>
          </div>
          <div className="relative">
            <h2 className="font-display font-bold text-4xl mb-4">Ready to issue your first ID card?</h2>
            <p className="text-white/70 text-lg mb-8 max-w-xl mx-auto">Open a workspace, add your people, and print cards your organization can verify. Enterprise rollout is available from Hyperion Tech Hub.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button onClick={() => { sessionStorage.removeItem('idstudio-plan-intent'); onNavigate('register') }} className="px-6 py-3 bg-white text-[#1A2BC2] rounded-xl font-semibold hover:bg-white/90 shadow-lg">
                Start for Free
              </button>
              <a href="mailto:hello@hyperiontechhub.com" className="px-6 py-3 bg-white/15 text-white border border-white/25 rounded-xl font-medium hover:bg-white/25">
                Talk to Enterprise
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E2E6F0] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-wrap items-center justify-between gap-4">
          <IdStudioLogo size={28} />
          <div className="flex gap-6">
            <Link href="/idstudio/privacy" className="text-xs text-[#9CA3B0] hover:text-[#1A2BC2]">Privacy</Link>
            <Link href="/idstudio/terms" className="text-xs text-[#9CA3B0] hover:text-[#1A2BC2]">Terms</Link>
            <Link href="/idstudio/security" className="text-xs text-[#9CA3B0] hover:text-[#1A2BC2]">Security</Link>
            <Link href="/idstudio/support" className="text-xs text-[#9CA3B0] hover:text-[#1A2BC2]">Support</Link>
          </div>
          <div className="text-xs text-[#C5CAD6]">© 2026 Hyperion ID Studio. A Hyperion Tech Hub product.</div>
        </div>
      </footer>

      {showTop ? (
        <button
          type="button"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-[#1A2BC2] text-white shadow-lg shadow-[#1A2BC2]/30"
        >
          ↑
        </button>
      ) : null}
    </div>
  )
}
