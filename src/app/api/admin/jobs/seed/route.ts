import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import { seedSampleJobsIfEmpty } from '@/lib/seedJobs'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(request: Request) {
  const auth = await authorizeCapability(request, 'careers.manage')
  if (!auth.ok) return auth.response

  try {
    const result = await seedSampleJobsIfEmpty()
    return NextResponse.json(result)
  } catch (e) {
    console.error('[admin/jobs/seed]', e)
    return NextResponse.json({ error: 'Failed to seed jobs' }, { status: 500 })
  }
}
