'use client'

import { useParams } from 'next/navigation'
import Verification from '@/components/idstudio/Verification'

export default function VerifyTokenPage() {
  const params = useParams()
  const token = typeof params.token === 'string' ? params.token : ''
  return <Verification token={token} />
}
