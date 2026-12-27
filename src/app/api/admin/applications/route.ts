import { NextResponse } from 'next/server'
import { authorizeCapability } from '@/lib/dashboardAuth'
import { toApplicationResponse } from '@/lib/applicationApi'
import {
  notifyApplicantApplicationReceived,
  notifyApplicantOfApplicationStatus,
  notifyHrOfNewApplication,
} from '@/lib/applicationEmails'
import {
  formatApplicationRef,
  isApplicationStatus,
  type ApplicationStatus,
} from '@/lib/applicationRef'
import { resolveMediaFromDoc } from '@/lib/mediaUrl'
import { getPayloadSingleton } from '@/lib/payload'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type CreateBody = {
  jobId?: number | string
  fullName?: string
  email?: string
  phone?: string
  coverLetter?: string
  status?: ApplicationStatus
  notifyApplicant?: boolean
  notifyHr?: boolean
}

export async function GET(request: Request) {
  const auth = await authorizeCapability(request, 'applications.manage')
  if (!auth.ok) return auth.response
  try {
    const payload = await getPayloadSingleton()
    const result = await payload.find({
      collection: 'applications',
      limit: 500,
      sort: '-createdAt',
      depth: 1,
      overrideAccess: true,
    })
    return NextResponse.json(
      result.docs.map((doc) =>
        toApplicationResponse(doc, resolveMediaFromDoc(doc.resume)),
      ),
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (e) {
    console.error('[admin/applications GET]', e)
    return NextResponse.json({ error: 'Failed to load applications' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await authorizeCapability(request, 'applications.manage')
  if (!auth.ok) return auth.response

  let body: CreateBody
  try {
    body = (await request.json()) as CreateBody
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const fullName = body.fullName?.trim()
  const email = body.email?.trim()
  const phone = body.phone?.trim()
  const coverLetter = body.coverLetter?.trim()
  const status: ApplicationStatus =
    body.status && isApplicationStatus(body.status) ? body.status : 'pending'
  const notifyApplicant = body.notifyApplicant !== false
  const notifyHr = body.notifyHr !== false

  if (!body.jobId || !fullName || !email || !phone) {
    return NextResponse.json(
      { error: 'jobId, fullName, email, and phone are required.' },
      { status: 400 },
    )
  }

  const parsedJobId =
    typeof body.jobId === 'number' ? body.jobId : Number(body.jobId)
  if (!Number.isFinite(parsedJobId)) {
    return NextResponse.json({ error: 'Invalid job id.' }, { status: 400 })
  }

  try {
    const payload = await getPayloadSingleton()
    const job = await payload.findByID({
      collection: 'jobs',
      id: parsedJobId,
      overrideAccess: true,
    })
    if (!job) {
      return NextResponse.json({ error: 'Job not found.' }, { status: 404 })
    }

    const doc = await payload.create({
      collection: 'applications',
      data: {
        job: parsedJobId,
        jobTitle: (job.title as string) || undefined,
        fullName,
        email,
        phone,
        coverLetter: coverLetter || undefined,
        status,
      },
      depth: 1,
      overrideAccess: true,
    })

    const applicationRef = doc.applicationRef || formatApplicationRef(doc.id)
    if (!doc.applicationRef) {
      try {
        await payload.update({
          collection: 'applications',
          id: doc.id,
          data: { applicationRef },
          overrideAccess: true,
        })
      } catch {
        // Hook may already set ref.
      }
    }

    const jobTitle = (doc.jobTitle as string) || (job.title as string) || 'the role'
    const emailBase = {
      to: email,
      applicantName: fullName,
      jobTitle,
      applicationRef,
    }

    let emailSent = false
    let emailError: string | undefined

    if (notifyApplicant || notifyHr) {
      const tasks: Promise<unknown>[] = []
      if (notifyApplicant) {
        tasks.push(
          status === 'pending'
            ? notifyApplicantApplicationReceived(emailBase)
            : notifyApplicantOfApplicationStatus({ ...emailBase, status }),
        )
      }
      if (notifyHr && status === 'pending') {
        tasks.push(
          notifyHrOfNewApplication({
            ...emailBase,
            applicantEmail: email,
            phone,
          }),
        )
      }
      const results = await Promise.allSettled(tasks)
      for (const result of results) {
        if (result.status === 'fulfilled') emailSent = true
        if (result.status === 'rejected') {
          emailError =
            result.reason instanceof Error
              ? result.reason.message
              : 'Could not send notification email.'
          console.error('[admin/applications POST] email', result.reason)
        }
      }
    }

    const fresh = await payload.findByID({
      collection: 'applications',
      id: doc.id,
      depth: 1,
      overrideAccess: true,
    })

    return NextResponse.json(
      {
        ...toApplicationResponse(fresh, resolveMediaFromDoc(fresh.resume)),
        emailSent,
        emailError,
      },
      { status: 201 },
    )
  } catch (e) {
    console.error('[admin/applications POST]', e)
    return NextResponse.json({ error: 'Failed to create application' }, { status: 500 })
  }
}
