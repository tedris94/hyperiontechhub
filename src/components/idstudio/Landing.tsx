'use client'

type AppView = 'landing' | 'login' | 'register' | 'onboarding' | 'app' | 'verification' | 'admin';

interface LandingProps {
  onNavigate: (view: AppView) => void;
}

const FEATURES = [
  { icon: '🎨', title: 'Drag-and-Drop Designer', desc: 'Build professional ID cards visually — no design skills needed. Canva-style editor with layers, shapes, photos, and dynamic data fields.' },
  { icon: '🏢', title: 'Organization Brand Kit', desc: 'Upload your logo, define brand colors, fonts and assets. Every card automatically reflects your organization\'s identity.' },
  { icon: '⚡', title: 'Bulk Card Generation', desc: 'Import employees via CSV, map columns, validate records, and generate hundreds of personalized cards in seconds.' },
  { icon: '📱', title: 'QR Verification', desc: 'Embed scannable QR codes on every card. Verify employee identity instantly — online or offline.' },
  { icon: '👥', title: 'Employee Directory', desc: 'Full employee management with departments, roles, card status tracking, and expiry alerts built in.' },
  { icon: '🖨️', title: 'Print-Ready Export', desc: 'Export to PNG, JPG, or PDF with crop marks, bleed, and safe-area guides. Print-shop ready in one click.' },
];

const ORG_TYPES = ['Companies', 'Schools', 'Universities', 'Hospitals', 'Government Agencies', 'NGOs', 'Banks', 'Security Firms', 'Religious Organizations', 'Event Organizations'];

const HOW_IT_WORKS = [
  { step: '01', title: 'Create your workspace', desc: 'Register your organization and set up your brand kit in minutes.' },
  { step: '02', title: 'Add your employees', desc: 'Import from CSV or add manually. Attach photos, assign departments, set expiry.' },
  { step: '03', title: 'Design your ID card', desc: 'Pick a template or start from scratch. Your brand, your layout.' },
  { step: '04', title: 'Generate & print', desc: 'Generate cards for all employees. Export PDF, print sheets, or scan QR to verify.' },
];

export default function Landing({ onNavigate }: LandingProps) {
  return (
    <div className="min-h-screen bg-[#F8F9FC] overflow-x-hidden">
      {/* Top nav */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-[#E2E6F0]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center">
              <svg className="w-4.5 h-4.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <div className="font-display font-bold text-[#1B1C1E] text-base leading-none">Hyperion ID Studio</div>
              <div className="text-[9px] font-mono text-[#9CA3B0] leading-none mt-0.5">Design. Manage. Verify. Print.</div>
            </div>
          </div>

          {/* Links */}
          <div className="hidden md:flex items-center gap-6">
            {['Features', 'Templates', 'Pricing', 'Enterprise'].map(l => (
              <a key={l} href="#" className="text-sm text-[#6B7080] hover:text-[#1A2BC2] font-medium">{l}</a>
            ))}
          </div>

          {/* CTA */}
          <div className="flex items-center gap-3">
            <button onClick={() => onNavigate('login')} className="hidden sm:block text-sm font-medium text-[#3A3C42] hover:text-[#1A2BC2] px-3 py-2">Sign In</button>
            <button onClick={() => onNavigate('register')} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm font-semibold hover:bg-[#0D1E9A] shadow-md shadow-[#1A2BC2]/25">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0D0D52] via-[#1A2BC2] to-[#4F6AFF]"></div>
        {/* Grid */}
        <div className="absolute inset-0 opacity-[0.07]">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs><pattern id="hero-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M 50 0 L 0 0 0 50" fill="none" stroke="white" strokeWidth="0.5"/></pattern></defs>
            <rect width="100%" height="100%" fill="url(#hero-grid)" />
          </svg>
        </div>
        {/* Decorative circles */}
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-white/5 pointer-events-none"></div>
        <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-[#4F6AFF]/30 blur-3xl pointer-events-none"></div>

        <div className="relative max-w-7xl mx-auto px-6 pt-24 pb-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Text */}
          <div>
            <div className="inline-flex items-center gap-2 bg-white/10 text-white/80 border border-white/20 rounded-full px-3 py-1.5 text-xs font-medium mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>
              Now supporting 10+ organization types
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
              <button onClick={() => onNavigate('register')} className="px-6 py-3 bg-white text-[#1A2BC2] rounded-xl font-semibold text-base hover:bg-white/90 shadow-xl">
                Get Started Free
              </button>
              <button onClick={() => onNavigate('login')} className="px-6 py-3 bg-white/15 text-white border border-white/25 rounded-xl font-medium text-base hover:bg-white/25">
                Sign in →
              </button>
            </div>
            {/* Social proof */}
            <div className="flex items-center gap-4 mt-8">
              <div className="flex -space-x-2">
                {[12, 47, 33, 45, 51].map(n => (
                  <img key={n} src={`https://i.pravatar.cc/40?img=${n}`} alt="" className="w-8 h-8 rounded-full border-2 border-[#1A2BC2] object-cover" />
                ))}
              </div>
              <div className="text-white/60 text-sm"><strong className="text-white">2,400+</strong> organizations worldwide</div>
            </div>
          </div>

          {/* Card visual */}
          <div className="flex items-center justify-center relative">
            {/* Shadow card (back) */}
            <div className="absolute left-8 top-4 w-64 h-96 rounded-2xl bg-white/10 rotate-6 border border-white/20"></div>
            {/* Main card */}
            <div className="relative w-64 rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-gradient-to-br from-[#1A2BC2]/90 to-[#0D0D52]/90 backdrop-blur-sm">
              <div className="px-5 pt-5 pb-3" style={{ background: 'rgba(0,0,0,0.3)' }}>
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                    <span className="text-white text-xs font-bold font-display">HT</span>
                  </div>
                  <div className="text-right">
                    <div className="text-white text-[9px] font-display font-bold">Hyperion Technologies Ltd.</div>
                    <div className="text-white/40 text-[7px]">Technology • Innovation • Excellence</div>
                  </div>
                </div>
              </div>
              <div className="h-1" style={{ background: '#4F6AFF' }}></div>
              <div className="p-5">
                <div className="flex justify-center mb-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-white/20 shadow-lg">
                    <img src="https://i.pravatar.cc/150?img=12" alt="" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="text-center mb-4">
                  <div className="font-display font-extrabold text-white text-lg">IDRIS USMAN</div>
                  <div className="text-white/70 text-xs mt-1">Software Engineer</div>
                  <div className="text-white/40 text-[9px] mt-1">Software Engineering</div>
                  <div className="mt-2 inline-flex items-center bg-black/20 rounded-full px-3 py-1">
                    <span className="text-white/60 text-[9px] font-mono">HT-EMP-001</span>
                  </div>
                </div>
                <div className="flex justify-center">
                  <div className="w-14 h-14 rounded-xl bg-white p-1">
                    <svg viewBox="0 0 100 100" className="w-full h-full text-[#1A2BC2]">
                      <rect x="10" y="10" width="30" height="30" rx="3" fill="currentColor"/>
                      <rect x="16" y="16" width="18" height="18" rx="1" fill="white"/>
                      <rect x="60" y="10" width="30" height="30" rx="3" fill="currentColor"/>
                      <rect x="66" y="16" width="18" height="18" rx="1" fill="white"/>
                      <rect x="10" y="60" width="30" height="30" rx="3" fill="currentColor"/>
                      <rect x="16" y="66" width="18" height="18" rx="1" fill="white"/>
                      <rect x="48" y="48" width="8" height="8" fill="currentColor"/>
                      <rect x="60" y="48" width="8" height="8" fill="currentColor"/>
                    </svg>
                  </div>
                </div>
              </div>
              <div className="px-5 py-2.5 flex justify-between" style={{ background: 'rgba(0,0,0,0.3)' }}>
                <span className="text-white/30 text-[8px] font-mono">Issued: 01/09/2026</span>
                <span className="text-white/30 text-[8px] font-mono">Exp: 31/08/2027</span>
              </div>
            </div>
            {/* Design tool overlay hint */}
            <div className="absolute -right-4 top-16 bg-white rounded-xl shadow-xl border border-[#E2E6F0] p-3 text-xs">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-2 h-2 rounded-full bg-[#22C55E]"></div>
                <span className="font-semibold text-[#1B1C1E]">Element selected</span>
              </div>
              <div className="text-[10px] text-[#9CA3B0] space-y-0.5">
                <div>X: 90px · Y: 78px</div>
                <div>W: 100px · H: 100px</div>
                <div>Font: Outfit Bold</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Org types marquee */}
      <div className="bg-[#0D0D52] py-3 overflow-hidden">
        <div className="flex gap-6 animate-pulse items-center">
          {[...ORG_TYPES, ...ORG_TYPES].map((t, i) => (
            <span key={i} className="text-white/40 text-xs font-medium whitespace-nowrap px-2">• {t}</span>
          ))}
        </div>
      </div>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 bg-[#EEF2FF] text-[#1A2BC2] rounded-full px-3 py-1.5 text-xs font-semibold mb-4">Everything you need</div>
          <h2 className="font-display font-bold text-[#1B1C1E] text-4xl mb-4">One platform for every<br/>organization's identity needs</h2>
          <p className="text-[#6B7080] text-lg max-w-xl mx-auto">From a 20-person startup to a 5,000-person enterprise — Hyperion ID Studio scales with your organization.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(feat => (
            <div key={feat.title} className="bg-white border border-[#E2E6F0] rounded-2xl p-6 hover:shadow-lg hover:shadow-[#1A2BC2]/8 hover:border-[#1A2BC2]/30 group">
              <div className="text-3xl mb-4">{feat.icon}</div>
              <h3 className="font-display font-bold text-[#1B1C1E] text-lg mb-2">{feat.title}</h3>
              <p className="text-[#6B7080] text-sm leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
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

      {/* Pricing */}
      <section className="max-w-7xl mx-auto px-6 py-20" id="pricing">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 bg-[#EEF2FF] text-[#1A2BC2] rounded-full px-3 py-1.5 text-xs font-semibold mb-4">Simple pricing</div>
          <h2 className="font-display font-bold text-[#1B1C1E] text-4xl mb-4">Start free. Scale when you're ready.</h2>
          <p className="text-[#6B7080] text-lg">No contracts. Cancel anytime.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { name: 'Starter', price: '$29', period: '/mo', desc: 'For small teams', color: '#6366F1', features: ['50 employees', 'Basic templates', 'PNG/JPG export', 'Email support'], highlight: false },
            { name: 'Professional', price: '$79', period: '/mo', desc: 'For growing orgs', color: '#1A2BC2', features: ['500 employees', 'All templates', 'Bulk generation', 'QR verification', 'Priority support'], highlight: true },
            { name: 'Business', price: '$199', period: '/mo', desc: 'For large orgs', color: '#0D0D52', features: ['Unlimited employees', 'Multiple admins', 'API access', 'Custom domain', 'Phone support'], highlight: false },
            { name: 'Enterprise', price: 'Custom', period: '', desc: 'Dedicated deployment', color: '#1B1C1E', features: ['Dedicated server', 'Custom domain', 'SSO / SAML', 'Dedicated DB', 'SLA guarantee'], highlight: false },
          ].map(plan => (
            <div key={plan.name} className={`relative rounded-2xl border overflow-hidden ${plan.highlight ? 'border-[#1A2BC2] shadow-xl shadow-[#1A2BC2]/15' : 'border-[#E2E6F0] bg-white'}`}>
              {plan.highlight && (
                <div className="absolute top-0 left-0 right-0 h-1 bg-[#1A2BC2]"></div>
              )}
              {plan.highlight && (
                <div className="absolute -top-0 right-4 bg-[#1A2BC2] text-white text-[10px] font-semibold px-2 py-0.5 rounded-b-lg">Popular</div>
              )}
              <div className={`p-6 ${plan.highlight ? 'bg-[#EEF2FF]' : ''}`}>
                <div className="font-display font-bold text-[#1B1C1E] text-lg">{plan.name}</div>
                <div className="text-xs text-[#9CA3B0] mt-0.5 mb-4">{plan.desc}</div>
                <div className="flex items-baseline gap-1">
                  <span className="font-display font-bold text-3xl text-[#1B1C1E]">{plan.price}</span>
                  <span className="text-[#9CA3B0] text-sm">{plan.period}</span>
                </div>
              </div>
              <div className="px-6 pb-6">
                <ul className="space-y-2 mb-5">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-sm text-[#3A3C42]">
                      <svg className="w-4 h-4 text-[#10B981] shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <button onClick={() => onNavigate(plan.name === 'Enterprise' ? 'register' : 'register')}
                  className={`w-full py-2.5 rounded-xl text-sm font-semibold ${plan.highlight ? 'bg-[#1A2BC2] text-white hover:bg-[#0D1E9A]' : 'border border-[#E2E6F0] text-[#1B1C1E] hover:bg-[#F8F9FC]'}`}>
                  {plan.name === 'Enterprise' ? 'Contact Sales' : 'Get Started'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Enterprise CTA */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0D0D52] via-[#1A2BC2] to-[#4F6AFF] p-10 text-center text-white">
          <div className="absolute inset-0 opacity-10">
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs><pattern id="cta-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5"/></pattern></defs>
              <rect width="100%" height="100%" fill="url(#cta-grid)" />
            </svg>
          </div>
          <div className="relative">
            <h2 className="font-display font-bold text-4xl mb-4">Ready to issue your first ID card?</h2>
            <p className="text-white/70 text-lg mb-8 max-w-xl mx-auto">Join 2,400+ organizations using Hyperion ID Studio to manage professional identity cards.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button onClick={() => onNavigate('register')} className="px-6 py-3 bg-white text-[#1A2BC2] rounded-xl font-semibold hover:bg-white/90 shadow-lg">
                Start for Free
              </button>
              <button onClick={() => onNavigate('login')} className="px-6 py-3 bg-white/15 text-white border border-white/25 rounded-xl font-medium hover:bg-white/25">
                Sign In
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2E6F0] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="font-display font-bold text-[#1B1C1E] text-sm">Hyperion ID Studio</span>
          </div>
          <div className="flex gap-6">
            {['Privacy', 'Terms', 'Security', 'Support'].map(l => (
              <a key={l} href="#" className="text-xs text-[#9CA3B0] hover:text-[#1A2BC2]">{l}</a>
            ))}
          </div>
          <div className="text-xs text-[#C5CAD6]">© 2026 Hyperion ID Studio. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
