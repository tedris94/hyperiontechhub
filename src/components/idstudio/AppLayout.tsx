'use client'

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { IdStudioSession } from './useIdStudioSession';
import { idstudioFetch } from '@/lib/idstudio/client';

type Page = 'dashboard' | 'employees' | 'designer' | 'templates' | 'brandkit' | 'generated' | 'settings' | 'reports' | 'billing';

interface LayoutProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  children: React.ReactNode;
  session: IdStudioSession;
}

const NAV_ITEMS: { id: Page; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { id: 'employees', label: 'Employees', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z' },
  { id: 'designer', label: 'ID Card Designer', icon: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2h-2' },
  { id: 'templates', label: 'Templates', icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10' },
  { id: 'brandkit', label: 'Brand Kit', icon: 'M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01' },
  { id: 'generated', label: 'Generated Cards', icon: 'M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2' },
  { id: 'reports', label: 'Reports', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
  { id: 'billing', label: 'Billing', icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' },
  { id: 'settings', label: 'Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
];

export default function Layout({ currentPage, onNavigate, children, session }: LayoutProps) {
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [orgSwitcherOpen, setOrgSwitcherOpen] = useState(false);
  const orgs = useMemo(() => session.memberships.map((m) => {
    const org = typeof m.organization === 'object' ? m.organization : { id: m.organization, name: 'Organization' };
    return { id: String(org.id), name: org.name, role: m.role };
  }), [session.memberships]);
  const currentOrg = session.organization;
  const currentOrgId = session.organizationId || '';
  const initials = (currentOrg?.name || 'OR').slice(0, 2).toUpperCase();
  const displayName = session.user.fullName || session.user.email;

  const switchOrg = async (organizationId: string) => {
    await idstudioFetch('/api/idstudio/v1/organizations', {
      method: 'PATCH',
      body: JSON.stringify({ organizationId }),
    });
    setOrgSwitcherOpen(false);
    window.location.reload();
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    router.push('/idstudio/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F9FC]">
      {/* Sidebar */}
      <aside
        className={`flex flex-col shrink-0 transition-all duration-300 bg-[#0D0D52] border-r border-white/10 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {/* Logo area */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10 min-h-[64px]">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center">
            <svg className="w-4.5 h-4.5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <div className="font-display font-bold text-white text-sm leading-none truncate">Hyperion ID</div>
              <div className="text-[10px] text-white/40 font-mono mt-0.5">Studio</div>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="ml-auto text-white/40 hover:text-white/80 p-1 rounded"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sidebarCollapsed ? 'M9 5l7 7-7 7' : 'M15 19l-7-7 7-7'} />
            </svg>
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                currentPage === item.id
                  ? 'bg-[#1A2BC2] text-white'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              } ${sidebarCollapsed ? 'justify-center' : ''}`}
              title={sidebarCollapsed ? item.label : undefined}
            >
              <svg className="w-4.5 h-4.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {item.icon.split('M').filter(Boolean).map((d, i) => (
                  <path key={i} strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={`M${d}`} />
                ))}
              </svg>
              {!sidebarCollapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Org switcher */}
        <div className={`border-t border-white/10 ${sidebarCollapsed ? 'px-2 py-3' : 'px-3 py-4'} relative`}>
          {sidebarCollapsed ? (
            <button
              onClick={() => setOrgSwitcherOpen(!orgSwitcherOpen)}
              className="w-full flex items-center justify-center"
              title="Switch organization"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center text-white text-[10px] font-bold">
                {initials}
              </div>
            </button>
          ) : (
            <button
              onClick={() => setOrgSwitcherOpen(!orgSwitcherOpen)}
              className="w-full flex items-center gap-2 px-2 py-2 rounded-lg bg-white/5 cursor-pointer hover:bg-white/10"
            >
              <div className="w-6 h-6 rounded bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center text-white text-[9px] font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-white text-xs font-medium truncate">{currentOrg?.name || 'Organization'}</div>
                <div className="text-white/40 text-[10px]">{session.membershipRole || 'Member'}</div>
              </div>
              <svg className="w-3.5 h-3.5 text-white/40 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
              </svg>
            </button>
          )}

          {orgSwitcherOpen && (
            <div className={`absolute bottom-full ${sidebarCollapsed ? 'left-14' : 'left-3 right-3'} mb-2 bg-[#1A1A4E] border border-white/15 rounded-2xl overflow-hidden shadow-2xl z-50`}>
              <div className="px-3 pt-3 pb-2">
                <div className="text-[10px] text-white/30 font-semibold uppercase tracking-wider mb-2">Your Organizations</div>
                {orgs.map(org => (
                  <button
                    key={org.id}
                    onClick={() => void switchOrg(org.id)}
                    className="w-full flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-white/10 mb-0.5"
                  >
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] flex items-center justify-center text-white text-[9px] font-bold shrink-0">
                      {org.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <div className={`text-xs font-medium truncate ${org.id === currentOrgId ? 'text-white' : 'text-white/60'}`}>{org.name}</div>
                      <div className="text-[9px] text-white/30">{org.role}</div>
                    </div>
                    {org.id === currentOrgId && (
                      <svg className="w-3.5 h-3.5 text-[#4F6AFF] shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                    )}
                  </button>
                ))}
              </div>
              <div className="border-t border-white/10 px-3 py-2">
                <button onClick={() => router.push('/idstudio/onboarding')} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 text-xs">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
                  Create organization
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-4 px-6 py-0 h-16 bg-white border-b border-[#E2E6F0] shrink-0">
          {/* Breadcrumb/title */}
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-semibold text-[#1B1C1E] text-lg leading-none">
              {NAV_ITEMS.find(n => n.id === currentPage)?.label ?? 'Dashboard'}
            </h1>
            <p className="text-xs text-[#9CA3B0] mt-0.5">{currentOrg?.name || 'Workspace'}</p>
          </div>

          {/* Search */}
          <div className="hidden md:flex items-center gap-2 bg-[#F8F9FC] border border-[#E2E6F0] rounded-xl px-3 py-2 w-64">
            <svg className="w-4 h-4 text-[#9CA3B0]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input className="bg-transparent text-sm text-[#1B1C1E] placeholder-[#9CA3B0] outline-none w-full" placeholder="Search employees, cards..." />
            <kbd className="text-[10px] text-[#9CA3B0] bg-[#E2E6F0] px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-[#F8F9FC] text-[#6B7080]" onClick={() => setNotifOpen(!notifOpen)}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#EF4444] rounded-full pulse-dot"></span>
            </button>

            <button className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-[#F8F9FC] text-[#6B7080]">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>

            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-[#F8F9FC] border border-transparent hover:border-[#E2E6F0]"
            >
              <div className="w-7 h-7 rounded-lg bg-[#1A2BC2] text-white text-[10px] font-bold flex items-center justify-center">
                {displayName.slice(0, 2).toUpperCase()}
              </div>
              <div className="hidden lg:block text-left">
                <div className="text-xs font-semibold text-[#1B1C1E] leading-none">{displayName}</div>
                <div className="text-[10px] text-[#9CA3B0] mt-0.5">{session.membershipRole || 'Member'}</div>
              </div>
              <svg className="w-3 h-3 text-[#9CA3B0]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </header>

        {profileOpen ? (
          <div className="absolute right-6 top-16 z-50 bg-white border border-[#E2E6F0] rounded-xl shadow-lg p-2 min-w-40">
            <button onClick={() => { setProfileOpen(false); onNavigate('settings'); }} className="w-full text-left px-3 py-2 text-xs hover:bg-[#F8F9FC] rounded-lg">Settings</button>
            {session.isPlatformAdmin ? (
              <button onClick={() => router.push('/idstudio/admin')} className="w-full text-left px-3 py-2 text-xs hover:bg-[#F8F9FC] rounded-lg">Platform admin</button>
            ) : null}
            <button onClick={() => void logout()} className="w-full text-left px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-lg">Sign out</button>
          </div>
        ) : null}

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
