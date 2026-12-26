'use client'

import { useRouter } from 'next/navigation'
import Landing from '@/components/idstudio/Landing'

export default function IdStudioLandingPage() {
  const router = useRouter()
  return (
    <Landing
      onNavigate={(view) => {
        const map: Record<string, string> = {
          login: '/idstudio/login',
          register: '/idstudio/register',
          onboarding: '/idstudio/onboarding',
          app: '/idstudio/app',
          verification: '/idstudio/verify',
          admin: '/idstudio/admin',
          landing: '/idstudio',
        }
        router.push(map[view] || '/idstudio')
      }}
    />
  )
}
