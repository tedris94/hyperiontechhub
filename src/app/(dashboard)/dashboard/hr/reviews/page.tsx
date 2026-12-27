'use client'

import { HrReviewsView } from '@/components/dashboard/HrReviewsView'
import { DashboardPageGuard } from '@/components/dashboard/DashboardPageGuard'
import { useAuth } from '@/contexts/AuthContext'

export default function HrReviewsPage() {
  const { user } = useAuth()
  return (
    <DashboardPageGuard capability="hr.manage">
      <HrReviewsView role={user?.role ?? 'user'} />
    </DashboardPageGuard>
  )
}
