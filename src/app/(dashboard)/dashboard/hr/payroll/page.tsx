'use client'

import { HrPayrollView } from '@/components/dashboard/HrPayrollView'
import { DashboardPageGuard } from '@/components/dashboard/DashboardPageGuard'
import { useAuth } from '@/contexts/AuthContext'

export default function HrPayrollPage() {
  const { user } = useAuth()
  return (
    <DashboardPageGuard capability="hr.manage">
      <HrPayrollView role={user?.role ?? 'user'} />
    </DashboardPageGuard>
  )
}
