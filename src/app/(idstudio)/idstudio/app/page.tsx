'use client'

import { useRouter } from 'next/navigation'
import Dashboard from '@/components/idstudio/Dashboard'

export default function DashboardPage() {
  const router = useRouter()
  return (
    <Dashboard
      onNavigate={(page) => {
        const map: Record<string, string> = {
          employees: '/idstudio/app/employees',
          designer: '/idstudio/app/designer',
          templates: '/idstudio/app/templates',
          brandkit: '/idstudio/app/brand',
          generated: '/idstudio/app/cards',
          billing: '/idstudio/app/billing',
          settings: '/idstudio/app/settings',
          reports: '/idstudio/app/reports',
          dashboard: '/idstudio/app',
        }
        router.push(map[page] || '/idstudio/app')
      }}
    />
  )
}
