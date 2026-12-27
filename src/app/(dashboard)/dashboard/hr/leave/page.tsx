'use client'

import { HrLeaveView } from '@/components/dashboard/HrLeaveView'
import { DashboardPageGuard } from '@/components/dashboard/DashboardPageGuard'
import { useAuth } from '@/contexts/AuthContext'

export default function HrLeavePage() {
  const { user } = useAuth()
  return (
    <DashboardPageGuard capability="hr.manage">
      <HrLeaveView role={user?.role ?? 'user'} />
    </DashboardPageGuard>
  )
}
