import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import { toReviewResponse } from '@/lib/hrExtended'
import { notifyReviewSubmitted } from '@/lib/hrOpsEmails'
import { getPayloadSingleton } from '@/lib/payload'
import { hrDelete, hrFindByID, hrUpdate } from '@/lib/payloadHr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function parseId(raw: string): number | string {
  const n = Number(raw)
  return Number.isFinite(n) ? n : raw
}

type RouteContext = { params: Promise<{ id: string }> }

export async function PUT(request: Request, { params }: RouteContext) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  try {
    const { id } = await params
    const body = (await request.json()) as {
      status?: 'draft' | 'submitted' | 'acknowledged'
      overallRating?: number
      strengths?: string
      improvements?: string
      goals?: string
      reviewerName?: string
      periodLabel?: string
    }

    const data: Record<string, unknown> = {}
    if (body.overallRating !== undefined) data.overallRating = body.overallRating
    if (body.strengths !== undefined) data.strengths = body.strengths
    if (body.improvements !== undefined) data.improvements = body.improvements
    if (body.goals !== undefined) data.goals = body.goals
    if (body.reviewerName !== undefined) data.reviewerName = body.reviewerName
    if (body.periodLabel !== undefined) data.periodLabel = body.periodLabel
    if (body.status) {
      data.status = body.status
      if (body.status === 'submitted') data.submittedAt = new Date().toISOString()
      if (body.status === 'acknowledged') data.acknowledgedAt = new Date().toISOString()
    }

    const payload = await getPayloadSingleton()
    const previous = await hrFindByID(payload, {
      collection: 'performance-reviews',
      id: parseId(id),
      depth: 1,
    })
    const updated = await hrUpdate(payload, {
      collection: 'performance-reviews',
      id: parseId(id),
      data,
      depth: 1,
    })
    const review = toReviewResponse(updated as never)
    const prev = toReviewResponse(previous as never)

    if (
      body.status === 'submitted' &&
      prev.status !== 'submitted' &&
      review.employee?.email
    ) {
      void notifyReviewSubmitted({
        to: review.employee.email,
        fullName: review.employee.fullName,
        periodLabel: review.periodLabel,
        overallRating: review.overallRating,
        reviewerName: review.reviewerName,
      }).catch((err) => console.error('[reviews] submit mail', err))
    }

    return NextResponse.json(review)
  } catch (e) {
    console.error('[admin/hr/reviews PUT]', e)
    return NextResponse.json({ error: 'Failed to update review' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  if (auth.user?.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only super admin can delete reviews.' }, { status: 403 })
  }
  try {
    const { id } = await params
    const payload = await getPayloadSingleton()
    await hrDelete(payload, { collection: 'performance-reviews', id: parseId(id) })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[admin/hr/reviews DELETE]', e)
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 })
  }
}
