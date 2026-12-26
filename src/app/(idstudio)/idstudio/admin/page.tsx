'use client'

import { useRouter } from 'next/navigation'
import AdminConsole from '@/components/idstudio/AdminConsole'

export default function AdminPage() {
  const router = useRouter()
  return <AdminConsole onExit={() => router.push('/idstudio/app')} />
}
