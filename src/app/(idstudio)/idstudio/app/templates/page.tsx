'use client'

import { useRouter } from 'next/navigation'
import Templates from '@/components/idstudio/Templates'

export default function TemplatesPage() {
  const router = useRouter()
  return (
    <Templates
      onNavigate={(page) => {
        if (page === 'designer') router.push('/idstudio/app/designer')
        else router.push('/idstudio/app')
      }}
    />
  )
}
