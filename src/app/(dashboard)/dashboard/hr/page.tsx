'use client'

import { HrOverviewView } from '@/components/dashboard/HrOverviewView'
import { DashboardPageGuard } from '@/components/dashboard/DashboardPageGuard'
import { useAuth } from '@/contexts/AuthContext'

export default function HrPage() {
  const { user } = useAuth()
  return (
    <DashboardPageGuard capability="hr.manage">
      <HrOverviewView role={user?.role ?? 'user'} />
    </DashboardPageGuard>
  )
}
