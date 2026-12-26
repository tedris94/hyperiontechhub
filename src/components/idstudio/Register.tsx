'use client'

import { useState } from 'react';

type AppView = 'landing' | 'login' | 'register' | 'onboarding' | 'app' | 'verification' | 'admin';

interface RegisterProps {
  onNavigate: (view: AppView) => void;
}

const ORG_TYPES = ['Company', 'School', 'University', 'Hospital', 'Government', 'NGO', 'Bank', 'Security Company', 'Religious Organization', 'Association', 'Event Organization', 'Other'];

export default function Register({ onNavigate }: RegisterProps) {
  const [step, setStep] = useState<'account' | 'org'>('account');
  const [orgType, setOrgType] = useState('Company');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [orgName, setOrgName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submitAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      setError('Enter your name, email, and a password of at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setStep('org');
  };

  const submitOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) {
      setError('Organization name is required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/idstudio/v1/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || 'Registration failed');
      sessionStorage.setItem('idstudio-org-draft', JSON.stringify({ name: orgName.trim(), type: orgType.toLowerCase() }));
      onNavigate('onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8F9FC]">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-[420px] shrink-0 bg-[#0D0D52] p-10 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-32 -right-32 w-80 h-80 rounded-full bg-[#1A2BC2]/30 blur-3xl"></div>
          <div className="absolute bottom-0 -left-20 w-72 h-72 rounded-full bg-[#4F6AFF]/20 blur-3xl"></div>
          <svg className="absolute inset-0 w-full h-full opacity-5" xmlns="http://www.w3.org/2000/svg">
            <defs><pattern id="reg-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5"/></pattern></defs>
            <rect width="100%" height="100%" fill="url(#reg-grid)" />
          </svg>
        </div>

        <div className="relative flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center">
            <svg className="w-4.5 h-4.5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <div className="font-display font-bold text-white text-base leading-none">Hyperion ID Studio</div>
            <div className="text-white/40 text-[9px] font-mono mt-0.5">Design. Manage. Verify. Print.</div>
          </div>
        </div>

        <div className="relative">
          <h2 className="font-display font-bold text-white text-4xl leading-tight mb-5">
            Your workspace.<br/>
            <span className="text-[#A5B4FC]">Your organization.</span><br/>
            Your identity.
          </h2>
          <p className="text-white/50 text-sm leading-relaxed mb-8 max-w-xs">
            Set up your organization workspace in under 2 minutes and start creating professional ID cards immediately.
          </p>
          <div className="space-y-3">
            {['Isolated organization workspace', 'Custom branding & templates', 'Unlimited design iterations', 'Professional PDF export'].map(f => (
              <div key={f} className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-full bg-[#10B981]/20 flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-[#10B981]" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                </div>
                <span className="text-white/60 text-sm">{f}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Step indicator */}
        <div className="relative flex items-center gap-3">
          <div className="flex gap-2">
            {['account', 'org'].map((s) => (
              <div key={s} className={`h-1.5 rounded-full transition-all ${step === s ? 'bg-[#4F6AFF] w-6' : 'bg-white/20 w-3'}`}></div>
            ))}
          </div>
          <span className="text-white/30 text-xs">{step === 'account' ? 'Step 1 of 2' : 'Step 2 of 2'}</span>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" /></svg>
            </div>
            <span className="font-display font-bold text-[#1B1C1E]">Hyperion ID Studio</span>
          </div>

          {step === 'account' ? (
            <>
              <div className="mb-8">
                <h2 className="font-display font-bold text-[#1B1C1E] text-3xl mb-2">Create your account</h2>
                <p className="text-[#6B7080]">Free forever. No credit card required.</p>
              </div>
              {error ? <p className="text-sm text-red-600 mb-3">{error}</p> : null}
              <form className="space-y-4" onSubmit={submitAccount}>
                <div>
                  <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Full Name</label>
                  <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full px-4 py-3 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] focus:ring-2 focus:ring-[#1A2BC2]/20 bg-white" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Work Email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-3 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] focus:ring-2 focus:ring-[#1A2BC2]/20 bg-white" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Password</label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-3 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] focus:ring-2 focus:ring-[#1A2BC2]/20 bg-white" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Confirm Password</label>
                  <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} className="w-full px-4 py-3 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] focus:ring-2 focus:ring-[#1A2BC2]/20 bg-white" />
                </div>
                <div className="flex items-start gap-3 pt-1">
                  <input type="checkbox" id="terms" defaultChecked className="mt-0.5 accent-[#1A2BC2]" />
                  <label htmlFor="terms" className="text-xs text-[#6B7080]">
                    I agree to the <a href="#" className="text-[#1A2BC2] hover:underline">Terms of Service</a> and <a href="#" className="text-[#1A2BC2] hover:underline">Privacy Policy</a>
                  </label>
                </div>
                <button type="submit" className="w-full py-3 bg-[#1A2BC2] text-white rounded-xl font-semibold text-sm hover:bg-[#0D1E9A] shadow-lg shadow-[#1A2BC2]/25 mt-2">
                  Continue →
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-8">
                <button onClick={() => setStep('account')} className="flex items-center gap-1.5 text-xs text-[#9CA3B0] hover:text-[#1A2BC2] mb-4">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
                  Back
                </button>
                <h2 className="font-display font-bold text-[#1B1C1E] text-3xl mb-2">Your organization</h2>
                <p className="text-[#6B7080]">Tell us about your organization to set up your workspace.</p>
              </div>
              {error ? <p className="text-sm text-red-600 mb-3">{error}</p> : null}
              <form className="space-y-4" onSubmit={submitOrg}>
                <div>
                  <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Organization Name</label>
                  <input type="text" value={orgName} onChange={e => setOrgName(e.target.value)} className="w-full px-4 py-3 border border-[#E2E6F0] rounded-xl text-sm text-[#1B1C1E] focus:outline-none focus:border-[#1A2BC2] bg-white" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Organization Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    {ORG_TYPES.slice(0, 9).map(type => (
                      <button key={type} type="button" onClick={() => setOrgType(type)}
                        className={`py-2 px-2 rounded-xl text-xs font-medium border text-center ${orgType === type ? 'border-[#1A2BC2] bg-[#EEF2FF] text-[#1A2BC2]' : 'border-[#E2E6F0] text-[#6B7080] hover:border-[#C7D2FE] hover:text-[#1A2BC2] bg-white'}`}>
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Workspace URL</label>
                  <div className="flex items-center border border-[#E2E6F0] rounded-xl overflow-hidden bg-white focus-within:border-[#1A2BC2]">
                    <input type="text" defaultValue="hyperion" className="flex-1 px-4 py-3 text-sm text-[#1B1C1E] focus:outline-none bg-transparent" />
                    <span className="px-3 py-3 text-xs text-[#9CA3B0] bg-[#F8F9FC] border-l border-[#E2E6F0] whitespace-nowrap">.hyperionid.com</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Country</label>
                    <select className="w-full px-3 py-3 border border-[#E2E6F0] rounded-xl text-sm text-[#3A3C42] focus:outline-none bg-white">
                      <option>United States</option><option>United Kingdom</option><option>Canada</option><option>Australia</option><option>Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#3A3C42] block mb-1.5">Team size</label>
                    <select className="w-full px-3 py-3 border border-[#E2E6F0] rounded-xl text-sm text-[#3A3C42] focus:outline-none bg-white">
                      <option>1–10</option><option>11–50</option><option>51–200</option><option selected>201–500</option><option>500+</option>
                    </select>
                  </div>
                </div>
                <button type="submit" disabled={busy} className="w-full py-3 bg-[#1A2BC2] text-white rounded-xl font-semibold text-sm hover:bg-[#0D1E9A] shadow-lg shadow-[#1A2BC2]/25 mt-2 disabled:opacity-60">
                  {busy ? 'Creating account…' : 'Create Workspace →'}
                </button>
              </form>
            </>
          )}

          <p className="text-center text-xs text-[#9CA3B0] mt-6">
            Already have an account?{' '}
            <button onClick={() => onNavigate('login')} className="text-[#1A2BC2] font-medium hover:underline">Sign in</button>
          </p>
        </div>
      </div>
    </div>
  );
}
