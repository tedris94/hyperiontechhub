'use client'

import { HrAttendanceView } from '@/components/dashboard/HrAttendanceView'
import { DashboardPageGuard } from '@/components/dashboard/DashboardPageGuard'
import { useAuth } from '@/contexts/AuthContext'

export default function HrAttendancePage() {
  const { user } = useAuth()
  return (
    <DashboardPageGuard capability="hr.manage">
      <HrAttendanceView role={user?.role ?? 'user'} />
    </DashboardPageGuard>
  )
}
