'use client'

import { HrEmployeesView } from '@/components/dashboard/HrEmployeesView'
import { DashboardPageGuard } from '@/components/dashboard/DashboardPageGuard'
import { useAuth } from '@/contexts/AuthContext'

export default function HrEmployeesPage() {
  const { user } = useAuth()
  return (
    <DashboardPageGuard capability="hr.manage">
      <HrEmployeesView role={user?.role ?? 'user'} />
    </DashboardPageGuard>
  )
}
