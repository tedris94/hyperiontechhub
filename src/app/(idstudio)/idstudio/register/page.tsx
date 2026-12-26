'use client'

import { useRouter } from 'next/navigation'
import Register from '@/components/idstudio/Register'

export default function IdStudioRegisterPage() {
  const router = useRouter()
  return (
    <Register
      onNavigate={(view) => {
        if (view === 'onboarding') router.push('/idstudio/onboarding')
        else if (view === 'login') router.push('/idstudio/login')
        else router.push('/idstudio')
      }}
    />
  )
}
