'use client'

import { useEffect, useState } from 'react';

type AppView = 'landing' | 'login' | 'register' | 'onboarding' | 'app' | 'verification' | 'admin';

export interface OnboardingPayload {
  name: string
  type?: string
  email?: string
  phone?: string
  website?: string
  address?: string
  country?: string
  primaryColor?: string
  secondaryColor?: string
  accentColor?: string
}

interface OnboardingProps {
  onComplete: (payload: OnboardingPayload) => Promise<void> | void;
  onNavigate: (view: AppView) => void;
}

const STEPS = [
  { id: 1, label: 'Organization Info', icon: '🏢' },
  { id: 2, label: 'Brand Identity', icon: '🎨' },
  { id: 3, label: 'ID Card Type', icon: '🪪' },
  { id: 4, label: 'Choose Template', icon: '📋' },
  { id: 5, label: 'Finish', icon: '✅' },
];

const CARD_TYPES = [
  { id: 'employee', label: 'Employee ID', icon: '👤', desc: 'For staff and employees' },
  { id: 'staff', label: 'Staff ID', icon: '🏷', desc: 'For support and auxiliary staff' },
  { id: 'student', label: 'Student ID', icon: '🎓', desc: 'For educational institutions' },
  { id: 'membership', label: 'Membership Card', icon: '⭐', desc: 'For clubs and associations' },
  { id: 'visitor', label: 'Visitor Badge', icon: '🔖', desc: 'For guest and visitor access' },
  { id: 'contractor', label: 'Contractor ID', icon: '🔧', desc: 'For temporary workers' },
  { id: 'event', label: 'Event Badge', icon: '🎟', desc: 'For events and conferences' },
  { id: 'custom', label: 'Custom', icon: '✏️', desc: 'Define your own card type' },
];

const STARTER_TEMPLATES = [
  { id: 'corporate', name: 'Corporate Blue', category: 'Employee', primaryColor: '#1A2BC2', secondaryColor: '#0D0D52' },
  { id: 'school', name: 'School Green', category: 'Student', primaryColor: '#047857', secondaryColor: '#064E3B' },
  { id: 'visitor', name: 'Visitor Amber', category: 'Visitor', primaryColor: '#B45309', secondaryColor: '#78350F' },
];

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(1);
  const [selectedCardType, setSelectedCardType] = useState('employee');
  const [selectedTemplate, setSelectedTemplate] = useState(STARTER_TEMPLATES[0].id);
  const [primaryColor, setPrimaryColor] = useState('#1A2BC2');
  const [secondaryColor, setSecondaryColor] = useState('#0D0D52');
  const [accentColor, setAccentColor] = useState('#4F6AFF');
  const [orgName, setOrgName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [country, setCountry] = useState('NG');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem('idstudio-org-draft') || '{}') as { name?: string };
      if (draft.name) setOrgName(draft.name);
    } catch {
      /* ignore */
    }
  }, []);

  const go = (n: number) => setStep(n);

  const finish = async () => {
    if (!orgName.trim()) {
      setError('Organization name is required');
      setStep(1);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onComplete({
        name: orgName.trim(),
        email,
        phone,
        website,
        address,
        country,
        primaryColor,
        secondaryColor,
        accentColor,
      });
      setStep(5);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create organization');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-[#E2E6F0] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center">
            <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" /></svg>
          </div>
          <span className="font-display font-bold text-[#1B1C1E] text-sm">Hyperion ID Studio</span>
        </div>
        <div className="text-xs text-[#9CA3B0]">Setting up your workspace...</div>
      </div>

      {/* Progress steps */}
      <div className="bg-white border-b border-[#F1F3F9] px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-2 overflow-x-auto">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2 shrink-0">
              <div
                onClick={() => s.id < step && go(s.id)}
                className={`flex items-center gap-2 ${s.id < step ? 'cursor-pointer' : ''}`}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  s.id < step ? 'bg-[#10B981] text-white' :
                  s.id === step ? 'bg-[#1A2BC2] text-white' :
                  'bg-[#F1F3F9] text-[#9CA3B0]'
                }`}>
                  {s.id < step ? '✓' : s.id}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${s.id === step ? 'text-[#1A2BC2]' : s.id < step ? 'text-[#10B981]' : 'text-[#9CA3B0]'}`}>
                  {s.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-8 h-px rounded ${s.id < step ? 'bg-[#10B981]' : 'bg-[#E2E6F0]'}`}></div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl">
          {error ? <p className="text-sm text-red-600 mb-4 text-center">{error}</p> : null}
          {/* Step 1: Organization Info */}
          {step === 1 && (
            <div>
              <div className="text-center mb-8">
                <div className="text-4xl mb-3">🏢</div>
                <h2 className="font-display font-bold text-[#1B1C1E] text-2xl mb-2">Organization Information</h2>
                <p className="text-[#6B7080]">Tell us about your organization so we can tailor the experience.</p>
              </div>
              <div className="bg-white border border-[#E2E6F0] rounded-2xl p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Organization Name</label>
                    <input name="orgName" value={orgName} onChange={e => setOrgName(e.target.value)} className="w-full px-3 py-2.5 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] bg-white" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Phone</label>
                    <input value={phone} onChange={e => setPhone(e.target.value)} className="w-full px-3 py-2.5 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] bg-white" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Email</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-3 py-2.5 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] bg-white" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Website</label>
                    <input value={website} onChange={e => setWebsite(e.target.value)} className="w-full px-3 py-2.5 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] bg-white" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Country</label>
                    <select value={country} onChange={e => setCountry(e.target.value)} className="w-full px-3 py-2.5 border border-[#E2E6F0] rounded-xl text-sm text-[#3A3C42] focus:outline-none bg-white">
                      <option value="NG">Nigeria</option><option value="GH">Ghana</option><option value="KE">Kenya</option><option value="GB">United Kingdom</option><option value="US">United States</option><option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Address</label>
                    <input value={address} onChange={e => setAddress(e.target.value)} className="w-full px-3 py-2.5 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] bg-white" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Brand Identity */}
          {step === 2 && (
            <div>
              <div className="text-center mb-8">
                <div className="text-4xl mb-3">🎨</div>
                <h2 className="font-display font-bold text-[#1B1C1E] text-2xl mb-2">Brand Identity</h2>
                <p className="text-[#6B7080]">Define your brand colors and upload your logo.</p>
              </div>
              <div className="bg-white border border-[#E2E6F0] rounded-2xl p-6 space-y-5">
                {/* Logo upload */}
                <div>
                  <label className="text-xs font-medium text-[#3A3C42] block mb-2">Organization Logo</label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center shrink-0">
                      <span className="text-white font-bold font-display text-xl">HT</span>
                    </div>
                    <div className="flex-1">
                      <div className="border-2 border-dashed border-[#E2E6F0] rounded-xl p-4 text-center hover:border-[#1A2BC2] cursor-pointer hover:bg-[#EEF2FF]">
                        <div className="text-2xl mb-1">📎</div>
                        <div className="text-xs font-medium text-[#3A3C42]">Click to upload logo</div>
                        <div className="text-[10px] text-[#9CA3B0] mt-0.5">PNG, SVG or JPG · Max 2MB</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Colors */}
                <div>
                  <label className="text-xs font-medium text-[#3A3C42] block mb-3">Brand Colors</label>
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { label: 'Primary', key: 'primary', value: primaryColor, setter: setPrimaryColor },
                      { label: 'Secondary', key: 'secondary', value: secondaryColor, setter: setSecondaryColor },
                      { label: 'Accent', key: 'accent', value: accentColor, setter: setAccentColor },
                    ].map(c => (
                      <div key={c.key}>
                        <div className="text-[10px] text-[#9CA3B0] mb-1.5">{c.label}</div>
                        <div className="flex items-center gap-2 border border-[#E2E6F0] rounded-xl p-2 bg-white">
                          <input type="color" value={c.value} onChange={e => c.setter(e.target.value)} className="w-9 h-9 rounded-lg cursor-pointer border-0" style={{ padding: 0 }} />
                          <input type="text" value={c.value} onChange={e => c.setter(e.target.value)} className="flex-1 text-xs font-mono text-[#3A3C42] outline-none bg-transparent" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Preview swatch */}
                <div className="rounded-xl overflow-hidden border border-[#E2E6F0]">
                  <div style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }} className="h-16 flex items-center px-4">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs" style={{ background: accentColor, color: '#fff' }}>HT</div>
                    <div className="ml-3">
                      <div className="font-display font-bold text-white text-sm">{orgName || 'Your organization'}</div>
                      <div className="text-white/50 text-[9px]">Technology • Innovation • Excellence</div>
                    </div>
                  </div>
                  <div className="bg-[#F8F9FC] px-4 py-2 text-xs text-[#9CA3B0]">Brand preview</div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Card Type */}
          {step === 3 && (
            <div>
              <div className="text-center mb-8">
                <div className="text-4xl mb-3">🪪</div>
                <h2 className="font-display font-bold text-[#1B1C1E] text-2xl mb-2">What kind of ID cards do you need?</h2>
                <p className="text-[#6B7080]">Choose the primary card type. You can add more later.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {CARD_TYPES.map(type => (
                  <div
                    key={type.id}
                    onClick={() => setSelectedCardType(type.id)}
                    className={`border-2 rounded-2xl p-4 cursor-pointer text-center transition-all ${
                      selectedCardType === type.id
                        ? 'border-[#1A2BC2] bg-[#EEF2FF]'
                        : 'border-[#E2E6F0] bg-white hover:border-[#C7D2FE]'
                    }`}
                  >
                    <div className="text-3xl mb-2">{type.icon}</div>
                    <div className={`text-xs font-semibold ${selectedCardType === type.id ? 'text-[#1A2BC2]' : 'text-[#1B1C1E]'}`}>{type.label}</div>
                    <div className="text-[10px] text-[#9CA3B0] mt-1 leading-tight">{type.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 4: Template */}
          {step === 4 && (
            <div>
              <div className="text-center mb-8">
                <div className="text-4xl mb-3">📋</div>
                <h2 className="font-display font-bold text-[#1B1C1E] text-2xl mb-2">Choose a starting template</h2>
                <p className="text-[#6B7080]">Pick a template as your starting point. You can customize everything.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-80 overflow-y-auto pr-1">
                {STARTER_TEMPLATES.map(tpl => (
                  <div
                    key={tpl.id}
                    onClick={() => setSelectedTemplate(tpl.id)}
                    className={`border-2 rounded-xl overflow-hidden cursor-pointer ${selectedTemplate === tpl.id ? 'border-[#1A2BC2]' : 'border-[#E2E6F0] hover:border-[#C7D2FE]'}`}
                  >
                    <div className="h-24 flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${tpl.primaryColor}, ${tpl.secondaryColor})` }}>
                      <div className="w-10 h-16 rounded-lg opacity-60 bg-white/20 border border-white/30"></div>
                    </div>
                    <div className="px-2 py-2">
                      <div className={`text-[10px] font-semibold truncate ${selectedTemplate === tpl.id ? 'text-[#1A2BC2]' : 'text-[#1B1C1E]'}`}>{tpl.name}</div>
                      <div className="text-[9px] text-[#9CA3B0]">{tpl.category}</div>
                    </div>
                    {selectedTemplate === tpl.id && (
                      <div className="bg-[#1A2BC2] text-white text-center py-1 text-[9px] font-semibold">Selected</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 5: Complete */}
          {step === 5 && (
            <div className="text-center py-8">
              <div className="w-20 h-20 rounded-full bg-[#DCFCE7] flex items-center justify-center text-4xl mx-auto mb-5">✅</div>
              <h2 className="font-display font-bold text-[#1B1C1E] text-3xl mb-3">Your workspace is ready!</h2>
              <p className="text-[#6B7080] mb-2">
                <strong className="text-[#1B1C1E]">{orgName}</strong> workspace is ready.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
                <a href="/idstudio/app" className="px-8 py-3 bg-[#1A2BC2] text-white rounded-xl font-semibold hover:bg-[#0D1E9A] shadow-lg shadow-[#1A2BC2]/25">
                  Go to Dashboard →
                </a>
                <a href="/idstudio/app/settings" className="px-8 py-3 border border-[#E2E6F0] text-[#3A3C42] rounded-xl font-medium hover:bg-[#F8F9FC]">
                  Invite team members
                </a>
              </div>
            </div>
          )}

          {/* Navigation */}
          {step < 5 && (
            <div className="flex items-center justify-between mt-6">
              <button
                onClick={() => step > 1 ? go(step - 1) : undefined}
                className={`px-5 py-2.5 border border-[#E2E6F0] rounded-xl text-sm text-[#3A3C42] font-medium hover:bg-[#F8F9FC] ${step === 1 ? 'opacity-30 cursor-not-allowed' : ''}`}
                disabled={step === 1}
              >
                Back
              </button>
              <div className="text-xs text-[#9CA3B0]">{step} of {STEPS.length - 1}</div>
              <button disabled={busy} onClick={() => step === 4 ? void finish() : go(step + 1)} className="px-6 py-2.5 bg-[#1A2BC2] text-white rounded-xl text-sm font-semibold hover:bg-[#0D1E9A] disabled:opacity-60">
                {busy ? 'Creating…' : step === 4 ? 'Finish Setup' : 'Continue →'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
