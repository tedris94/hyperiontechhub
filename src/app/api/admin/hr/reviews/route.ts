import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import { toReviewResponse } from '@/lib/hrExtended'
import { notifyReviewSubmitted } from '@/lib/hrOpsEmails'
import { getPayloadSingleton } from '@/lib/payload'
import { hrCreate, hrFind } from '@/lib/payloadHr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response
  try {
    const payload = await getPayloadSingleton()
    const result = await hrFind(payload, {
      collection: 'performance-reviews',
      limit: 500,
      sort: '-createdAt',
      depth: 1,
    })
    return NextResponse.json(result.docs.map((d) => toReviewResponse(d as never)), {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (e) {
    console.error('[admin/hr/reviews GET]', e)
    return NextResponse.json({ error: 'Failed to load reviews' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await authorizeCapability(request, 'hr.manage')
  if (!auth.ok) return auth.response

  try {
    const body = (await request.json()) as {
      employeeId?: number | string
      reviewerName?: string
      periodLabel?: string
      periodStart?: string
      periodEnd?: string
      overallRating?: number
      strengths?: string
      improvements?: string
      goals?: string
      status?: 'draft' | 'submitted'
    }

    if (
      !body.employeeId ||
      !body.reviewerName?.trim() ||
      !body.periodLabel?.trim() ||
      !body.periodStart ||
      !body.periodEnd ||
      !body.overallRating
    ) {
      return NextResponse.json(
        { error: 'Employee, reviewer, period, and rating are required.' },
        { status: 400 },
      )
    }

    const rating = Number(body.overallRating)
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be 1–5.' }, { status: 400 })
    }

    const status = body.status === 'submitted' ? 'submitted' : 'draft'
    const payload = await getPayloadSingleton()
    const created = await hrCreate(payload, {
      collection: 'performance-reviews',
      data: {
        employee: body.employeeId,
        reviewerName: body.reviewerName.trim(),
        periodLabel: body.periodLabel.trim(),
        periodStart: body.periodStart,
        periodEnd: body.periodEnd,
        overallRating: rating,
        strengths: body.strengths?.trim() || undefined,
        improvements: body.improvements?.trim() || undefined,
        goals: body.goals?.trim() || undefined,
        status,
        submittedAt: status === 'submitted' ? new Date().toISOString() : undefined,
      },
      depth: 1,
    })

    const review = toReviewResponse(created as never)
    if (status === 'submitted' && review.employee?.email) {
      void notifyReviewSubmitted({
        to: review.employee.email,
        fullName: review.employee.fullName,
        periodLabel: review.periodLabel,
        overallRating: review.overallRating,
        reviewerName: review.reviewerName,
      }).catch((err) => console.error('[reviews] submit mail', err))
    }

    return NextResponse.json(review, { status: 201 })
  } catch (e) {
    console.error('[admin/hr/reviews POST]', e)
    return NextResponse.json({ error: 'Failed to create review' }, { status: 500 })
  }
}
