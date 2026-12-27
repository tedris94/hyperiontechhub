'use client'

import { usePathname, useRouter } from 'next/navigation'
import AppLayout from '@/components/idstudio/AppLayout'
import { useIdStudioSession } from '@/components/idstudio/useIdStudioSession'

type Page =
  | 'dashboard'
  | 'employees'
  | 'designer'
  | 'templates'
  | 'brandkit'
  | 'generated'
  | 'settings'
  | 'reports'
  | 'billing'

const PATH_TO_PAGE: Record<string, Page> = {
  '/idstudio/app': 'dashboard',
  '/idstudio/app/employees': 'employees',
  '/idstudio/app/designer': 'designer',
  '/idstudio/app/templates': 'templates',
  '/idstudio/app/brand': 'brandkit',
  '/idstudio/app/cards': 'generated',
  '/idstudio/app/settings': 'settings',
  '/idstudio/app/reports': 'reports',
  '/idstudio/app/billing': 'billing',
}

const PAGE_TO_PATH: Record<Page, string> = {
  dashboard: '/idstudio/app',
  employees: '/idstudio/app/employees',
  designer: '/idstudio/app/designer',
  templates: '/idstudio/app/templates',
  brandkit: '/idstudio/app/brand',
  generated: '/idstudio/app/cards',
  settings: '/idstudio/app/settings',
  reports: '/idstudio/app/reports',
  billing: '/idstudio/app/billing',
}

export default function IdStudioAppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { session, loading } = useIdStudioSession()
  const currentPage =
    PATH_TO_PAGE[pathname] ||
    (pathname.startsWith('/idstudio/app/designer') ? 'designer' : pathname.startsWith('/idstudio/app/billing') ? 'billing' : 'dashboard')

  if (loading || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC] text-sm text-[#1A2BC2]">
        Loading workspace…
      </div>
    )
  }

  if (currentPage === 'designer') {
    return <div className="h-screen overflow-hidden">{children}</div>
  }

  return (
    <AppLayout
      currentPage={currentPage}
      session={session}
      onNavigate={(page) => router.push(PAGE_TO_PATH[page])}
    >
      {children}
    </AppLayout>
  )
}
