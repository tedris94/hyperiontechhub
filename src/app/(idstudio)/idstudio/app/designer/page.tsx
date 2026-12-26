'use client'

import { Suspense } from 'react'
import { useRouter } from 'next/navigation'
import Designer from '@/components/idstudio/Designer'
import { useIdStudioSession } from '@/components/idstudio/useIdStudioSession'

function DesignerInner() {
  const router = useRouter()
  const { session, loading } = useIdStudioSession()
  if (loading || !session) {
    return <div className="h-screen flex items-center justify-center text-sm text-[#1A2BC2]">Loading designer…</div>
  }
  return <Designer onExit={() => router.push('/idstudio/app/templates')} />
}

export default function DesignerPage() {
  return (
    <Suspense fallback={<div className="h-screen flex items-center justify-center text-sm text-[#1A2BC2]">Loading designer…</div>}>
      <DesignerInner />
    </Suspense>
  )
}
