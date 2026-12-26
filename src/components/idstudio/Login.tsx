'use client'

import { useState } from 'react'

interface LoginProps {
  onLogin: (email: string, password: string) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  return (
    <div className="min-h-screen flex bg-[#F8F9FC]">
      {/* Left: Brand panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#0D0D52] p-12 relative overflow-hidden">
        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[#1A2BC2]/30 blur-3xl"></div>
          <div className="absolute bottom-0 -left-20 w-80 h-80 rounded-full bg-[#4F6AFF]/20 blur-3xl"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-white/5"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full border border-white/5"></div>
          {/* Grid pattern */}
          <svg className="absolute inset-0 w-full h-full opacity-5" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center shadow-lg">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <div className="font-display font-bold text-white text-lg leading-none">Hyperion ID Studio</div>
            <div className="text-white/40 text-xs font-mono mt-0.5">Design. Manage. Verify. Print.</div>
          </div>
        </div>

        {/* Main copy */}
        <div className="relative">
          <h2 className="font-display font-bold text-white text-5xl leading-tight mb-6">
            Professional<br />
            <span className="text-[#4F6AFF]">ID Cards</span><br />
            Made Simple.
          </h2>
          <p className="text-white/60 text-lg leading-relaxed max-w-sm">
            Design, manage, and generate stunning employee ID cards for any organization — from startups to governments.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 mt-8">
            {['Drag & Drop Designer', 'Bulk Generation', 'Brand Kit', 'QR Verification', 'Print Ready'].map(f => (
              <span key={f} className="text-xs text-white/70 bg-white/10 border border-white/20 rounded-full px-3 py-1.5">
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Sample ID card preview */}
        <div className="relative">
          <p className="text-white/30 text-xs font-mono mb-4 uppercase tracking-wider">Sample ID Card</p>
          <div className="w-72 rounded-2xl overflow-hidden shadow-2xl bg-gradient-to-br from-[#1A2BC2] to-[#0D0D52] border border-white/20 p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                <div className="text-white text-xs font-bold font-display">HT</div>
              </div>
              <div className="text-right">
                <div className="text-white text-xs font-display font-bold">Hyperion Technologies Ltd.</div>
                <div className="text-white/50 text-[9px]">Technology • Innovation • Excellence</div>
              </div>
            </div>
            <div className="flex items-end gap-4">
              <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-white/30">
                <img src="https://i.pravatar.cc/150?img=12" alt="Employee" className="w-full h-full object-cover" />
              </div>
              <div className="flex-1">
                <div className="text-white font-display font-bold text-base">IDRIS USMAN</div>
                <div className="text-white/70 text-xs">Software Engineer</div>
                <div className="text-white/50 text-[10px] font-mono mt-1">HT-EMP-001</div>
              </div>
              <div className="w-12 h-12 bg-white rounded-lg p-1 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <rect x="10" y="10" width="30" height="30" rx="3" fill="#1A2BC2"/>
                  <rect x="16" y="16" width="18" height="18" rx="1" fill="white"/>
                  <rect x="60" y="10" width="30" height="30" rx="3" fill="#1A2BC2"/>
                  <rect x="66" y="16" width="18" height="18" rx="1" fill="white"/>
                  <rect x="10" y="60" width="30" height="30" rx="3" fill="#1A2BC2"/>
                  <rect x="16" y="66" width="18" height="18" rx="1" fill="white"/>
                  <rect x="48" y="48" width="8" height="8" fill="#1A2BC2"/>
                  <rect x="60" y="48" width="8" height="8" fill="#1A2BC2"/>
                  <rect x="72" y="48" width="8" height="8" fill="#1A2BC2"/>
                  <rect x="48" y="60" width="8" height="8" fill="#1A2BC2"/>
                  <rect x="72" y="60" width="8" height="8" fill="#1A2BC2"/>
                  <rect x="60" y="72" width="8" height="8" fill="#1A2BC2"/>
                  <rect x="72" y="72" width="8" height="8" fill="#1A2BC2"/>
                </svg>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-white/10 flex justify-between items-center">
              <div className="text-white/40 text-[9px] font-mono">Dept: Software Engineering</div>
              <div className="text-white/40 text-[9px] font-mono">Exp: 08/2027</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Login form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center">
              <svg className="w-4.5 h-4.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="font-display font-bold text-[#1B1C1E] text-lg">Hyperion ID Studio</div>
          </div>

          <div className="mb-8">
            <h2 className="font-display font-bold text-[#1B1C1E] text-3xl mb-2">Welcome back</h2>
            <p className="text-[#6B7080]">Sign in to your workspace to continue.</p>
          </div>

          {/* Form */}
          <form onSubmit={e => { e.preventDefault(); onLogin(email, password); }} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#3A3C42] mb-1.5">Work email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-[#E2E6F0] rounded-xl text-[#1B1C1E] text-sm placeholder-[#9CA3B0] focus:outline-none focus:ring-2 focus:ring-[#1A2BC2]/30 focus:border-[#1A2BC2]"
                placeholder="you@company.com"
                autoComplete="email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#3A3C42] mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-[#E2E6F0] rounded-xl text-[#1B1C1E] text-sm placeholder-[#9CA3B0] focus:outline-none focus:ring-2 focus:ring-[#1A2BC2]/30 focus:border-[#1A2BC2]"
                placeholder="Your password"
                autoComplete="current-password"
              />
              <div className="flex justify-end mt-2">
                <a href="/forgot-password" className="text-xs text-[#1A2BC2] hover:underline">Forgot password?</a>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#1A2BC2] hover:bg-[#0D1E9A] text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-[#1A2BC2]/30"
            >
              Sign In
            </button>
          </form>

          <p className="text-center text-xs text-[#9CA3B0] mt-8">
            Don&apos;t have an account?{' '}
            <a href="/idstudio/register" className="text-[#1A2BC2] font-medium hover:underline">Create a workspace</a>
          </p>
        </div>
      </div>
    </div>
  );
}
