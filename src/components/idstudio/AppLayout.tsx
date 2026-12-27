'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Palette,
  PenTool,
  Plus,
  Search,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import type { IdStudioSession } from './useIdStudioSession'
import { idstudioFetch } from '@/lib/idstudio/client'
import { IdStudioMark } from '@/components/idstudio/IdStudioLogo'

type Page = 'dashboard' | 'employees' | 'designer' | 'templates' | 'brandkit' | 'generated' | 'settings' | 'reports' | 'billing'

interface LayoutProps {
  currentPage: Page
  onNavigate: (page: Page) => void
  children: React.ReactNode
  session: IdStudioSession
}

const NAV_ITEMS: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'designer', label: 'ID Card Designer', icon: PenTool },
  { id: 'templates', label: 'Templates', icon: Layers },
  { id: 'brandkit', label: 'Brand Kit', icon: Palette },
  { id: 'generated', label: 'Generated Cards', icon: CreditCard },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'billing', label: 'Billing', icon: Wallet },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const MOBILE_TABS: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'employees', label: 'People', icon: Users },
  { id: 'designer', label: 'Design', icon: PenTool },
  { id: 'generated', label: 'Cards', icon: CreditCard },
]

export default function Layout({ currentPage, onNavigate, children, session }: LayoutProps) {
  const router = useRouter()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [orgSwitcherOpen, setOrgSwitcherOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Array<{ id: string | number; displayName: string; employeeNumber: string }>>([])
  const [searching, setSearching] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  const orgs = useMemo(() => session.memberships.map((m) => {
    const org = typeof m.organization === 'object' ? m.organization : { id: m.organization, name: 'Organization' }
    return { id: String(org.id), name: org.name, role: m.role }
  }), [session.memberships])
  const currentOrg = session.organization
  const currentOrgId = session.organizationId || ''
  const initials = (currentOrg?.name || 'OR').slice(0, 2).toUpperCase()
  const displayName = session.user.fullName || session.user.email
  const pageLabel = NAV_ITEMS.find((n) => n.id === currentPage)?.label ?? 'Dashboard'

  const go = (page: Page) => {
    setMobileNavOpen(false)
    setProfileOpen(false)
    setOrgSwitcherOpen(false)
    onNavigate(page)
  }

  const switchOrg = async (organizationId: string) => {
    await idstudioFetch('/api/idstudio/v1/organizations', {
      method: 'PATCH',
      body: JSON.stringify({ organizationId }),
    })
    setOrgSwitcherOpen(false)
    window.location.reload()
  }

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    router.push('/idstudio/login')
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileNavOpen(false)
        setProfileOpen(false)
        setOrgSwitcherOpen(false)
        setSearchOpen(false)
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    const onClick = (event: MouseEvent) => {
      const target = event.target as Node
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false)
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onClick)
    }
  }, [])

  useEffect(() => {
    if (!searchOpen) return
    const q = searchQuery.trim()
    if (!q) {
      setSearchResults([])
      return
    }
    const handle = window.setTimeout(() => {
      setSearching(true)
      idstudioFetch<{ docs: Array<{ id: string | number; displayName: string; employeeNumber: string }> }>(
        `/api/idstudio/v1/employees?limit=8&q=${encodeURIComponent(q)}`,
      )
        .then((res) => setSearchResults(res.docs || []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false))
    }, 200)
    return () => window.clearTimeout(handle)
  }, [searchOpen, searchQuery])

  const sidebar = (
    <aside
      className={`flex h-full flex-col bg-[#0D0D52] text-white ${
        sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-64'
      } w-72`}
    >
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-4">
        <IdStudioMark size={36} className="shrink-0" />
        {(!sidebarCollapsed || mobileNavOpen) && (
          <div className="min-w-0">
            <div className="font-display truncate text-sm font-bold leading-none">Hyperion ID</div>
            <div className="mt-1 font-mono text-[10px] text-white/45">Studio</div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setSidebarCollapsed((v) => !v)}
          className="ml-auto hidden rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white lg:inline-flex"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="ml-auto rounded-lg p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = currentPage === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                active ? 'bg-[#1A2BC2] text-white shadow-lg shadow-[#1A2BC2]/30' : 'text-white/65 hover:bg-white/10 hover:text-white'
              } ${sidebarCollapsed && !mobileNavOpen ? 'lg:justify-center lg:px-0' : ''}`}
              title={sidebarCollapsed ? item.label : undefined}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
              {(!sidebarCollapsed || mobileNavOpen) && (
                <span className="truncate text-sm font-medium">{item.label}</span>
              )}
            </button>
          )
        })}
      </nav>

      <div className="relative border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => setOrgSwitcherOpen((v) => !v)}
          className={`flex w-full items-center gap-2 rounded-xl bg-white/5 px-2.5 py-2 text-left hover:bg-white/10 ${
            sidebarCollapsed && !mobileNavOpen ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] text-[10px] font-bold">
            {initials}
          </div>
          {(!sidebarCollapsed || mobileNavOpen) && (
            <>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium">{currentOrg?.name || 'Organization'}</div>
                <div className="text-[10px] text-white/40">{session.membershipRole || 'Member'}</div>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-white/40" />
            </>
          )}
        </button>

        {orgSwitcherOpen && (
          <div className="absolute bottom-full left-3 right-3 z-50 mb-2 overflow-hidden rounded-2xl border border-white/10 bg-[#16165C] shadow-2xl">
            <div className="px-3 pb-2 pt-3">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-white/35">Organizations</div>
              {orgs.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => void switchOrg(org.id)}
                  className="mb-0.5 flex w-full items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-white/10"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#1A2BC2] to-[#4F6AFF] text-[9px] font-bold">
                    {org.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className={`truncate text-xs font-medium ${org.id === currentOrgId ? 'text-white' : 'text-white/65'}`}>{org.name}</div>
                    <div className="text-[9px] text-white/30">{org.role}</div>
                  </div>
                </button>
              ))}
            </div>
            <div className="border-t border-white/10 px-3 py-2">
              <button
                type="button"
                onClick={() => router.push('/idstudio/onboarding')}
                className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-xs text-white/60 hover:bg-white/10 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Create organization
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  )

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#F4F6FB]">
      <div className="hidden lg:block">{sidebar}</div>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[#0D0D52]/55 backdrop-blur-sm"
            aria-label="Close menu overlay"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative h-full w-72 shadow-2xl">{sidebar}</div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="relative z-40 flex h-16 shrink-0 items-center gap-3 border-b border-[#E2E6F0] bg-white/90 px-4 backdrop-blur md:px-6">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#3A3C42] hover:bg-[#F4F6FB] lg:hidden"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="font-display truncate text-base font-semibold leading-none text-[#1B1C1E] md:text-lg">{pageLabel}</h1>
            <p className="mt-1 truncate text-xs text-[#9CA3B0]">{currentOrg?.name || 'Workspace'}</p>
          </div>

          <div ref={searchRef} className="relative hidden md:block">
            <label className="flex w-64 items-center gap-2 rounded-xl border border-[#E2E6F0] bg-[#F8F9FC] px-3 py-2 lg:w-72">
              <Search className="h-4 w-4 text-[#9CA3B0]" />
              <input
                className="w-full bg-transparent text-sm text-[#1B1C1E] outline-none placeholder:text-[#9CA3B0]"
                placeholder="Search employees…"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSearchOpen(true)
                }}
              />
              <kbd className="rounded bg-[#E2E6F0] px-1.5 py-0.5 font-mono text-[10px] text-[#9CA3B0]">⌘K</kbd>
            </label>
            {searchOpen ? (
              <div className="absolute right-0 top-[calc(100%+8px)] w-80 overflow-hidden rounded-2xl border border-[#E2E6F0] bg-white shadow-xl">
                <div className="px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-[#9CA3B0]">Employees</div>
                {searching ? <p className="px-3 pb-3 text-sm text-[#9CA3B0]">Searching…</p> : null}
                {!searching && searchQuery.trim() && searchResults.length === 0 ? (
                  <p className="px-3 pb-3 text-sm text-[#9CA3B0]">No matches.</p>
                ) : null}
                {searchResults.map((emp) => (
                  <button
                    key={String(emp.id)}
                    type="button"
                    className="flex w-full items-center justify-between px-3 py-2.5 text-left hover:bg-[#F8F9FC]"
                    onClick={() => {
                      setSearchOpen(false)
                      setSearchQuery('')
                      go('employees')
                    }}
                  >
                    <span className="text-sm text-[#1B1C1E]">{emp.displayName}</span>
                    <span className="font-mono text-xs text-[#9CA3B0]">{emp.employeeNumber}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className="w-full border-t border-[#F1F3F9] px-3 py-2.5 text-left text-sm text-[#1A2BC2] hover:bg-[#F8F9FC]"
                  onClick={() => {
                    setSearchOpen(false)
                    go('employees')
                  }}
                >
                  Open employee directory
                </button>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#6B7080] hover:bg-[#F4F6FB] md:hidden"
            onClick={() => {
              setSearchOpen(true)
              go('employees')
            }}
            aria-label="Search employees"
          >
            <Search className="h-5 w-5" />
          </button>

          <button
            type="button"
            className="hidden h-10 w-10 items-center justify-center rounded-xl text-[#6B7080] hover:bg-[#F4F6FB] sm:inline-flex"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
          </button>

          <button
            type="button"
            className="hidden h-10 w-10 items-center justify-center rounded-xl text-[#6B7080] hover:bg-[#F4F6FB] md:inline-flex"
            onClick={() => router.push('/idstudio/verify')}
            aria-label="Verify a card"
          >
            <CircleHelp className="h-5 w-5" />
          </button>

          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className="flex items-center gap-2 rounded-xl py-1.5 pl-1.5 pr-2 hover:bg-[#F4F6FB]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A2BC2] text-[10px] font-bold text-white">
                {displayName.slice(0, 2).toUpperCase()}
              </div>
              <div className="hidden text-left lg:block">
                <div className="text-xs font-semibold leading-none text-[#1B1C1E]">{displayName}</div>
                <div className="mt-1 text-[10px] text-[#9CA3B0]">{session.membershipRole || 'Member'}</div>
              </div>
            </button>
            {profileOpen ? (
              <div className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-44 rounded-2xl border border-[#E2E6F0] bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => go('settings')}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-[#F8F9FC]"
                >
                  <Settings className="h-4 w-4 text-[#6B7080]" />
                  Settings
                </button>
                {session.isPlatformAdmin ? (
                  <button
                    type="button"
                    onClick={() => router.push('/idstudio/admin')}
                    className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-[#F8F9FC]"
                  >
                    Platform admin
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-auto pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
          {children}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E6F0] bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {MOBILE_TABS.map((item) => {
            const Icon = item.icon
            const active = currentPage === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium ${
                  active ? 'text-[#1A2BC2]' : 'text-[#6B7080]'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[#1A2BC2]' : 'text-[#6B7080]'}`} />
                {item.label}
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium text-[#6B7080]"
          >
            <Menu className="h-5 w-5" />
            More
          </button>
        </div>
      </nav>
    </div>
  )
}
