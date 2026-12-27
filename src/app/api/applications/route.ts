import { NextResponse } from 'next/server'
import {
  notifyApplicantApplicationReceived,
  notifyHrOfNewApplication,
} from '@/lib/applicationEmails'
import { formatApplicationRef } from '@/lib/applicationRef'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX_RESUME_BYTES = 5 * 1024 * 1024
const ALLOWED_RESUME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

type ParsedBody = {
  jobId?: string | number
  fullName?: string
  email?: string
  phone?: string
  coverLetter?: string
  resume?: File | null
}

async function parseBody(request: Request): Promise<ParsedBody> {
  const contentType = request.headers.get('content-type') || ''
  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData()
    const resume = form.get('resume')
    return {
      jobId: (form.get('jobId') as string | null) ?? undefined,
      fullName: (form.get('fullName') as string | null) ?? undefined,
      email: (form.get('email') as string | null) ?? undefined,
      phone: (form.get('phone') as string | null) ?? undefined,
      coverLetter: (form.get('coverLetter') as string | null) ?? undefined,
      resume: resume && typeof resume !== 'string' ? (resume as File) : null,
    }
  }

  const json = (await request.json()) as ParsedBody
  return { ...json, resume: null }
}

export async function POST(request: Request) {
  if (!isPayloadEnabled()) {
    return NextResponse.json({ error: 'Applications unavailable' }, { status: 503 })
  }

  let body: ParsedBody
  try {
    body = await parseBody(request)
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const fullName = body.fullName?.trim()
  const email = body.email?.trim()
  const phone = body.phone?.trim()
  const coverLetter = body.coverLetter?.trim()
  const { jobId, resume } = body

  if (!jobId || !fullName || !email || !phone) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const parsedJobId = typeof jobId === 'number' ? jobId : Number(jobId)
  if (!Number.isFinite(parsedJobId)) {
    return NextResponse.json({ error: 'Invalid job id' }, { status: 400 })
  }

  try {
    const payload = await getPayloadSingleton()

    const job = await payload.findByID({
      collection: 'jobs',
      id: parsedJobId,
      overrideAccess: true,
    })
    if (!job || job.status === 'closed') {
      return NextResponse.json({ error: 'This job is not open for applications.' }, { status: 400 })
    }

    let resumeId: number | undefined
    if (resume && resume.size > 0) {
      if (resume.size > MAX_RESUME_BYTES) {
        return NextResponse.json({ error: 'Resume must be 5MB or smaller.' }, { status: 400 })
      }
      const mime = resume.type || 'application/octet-stream'
      if (!ALLOWED_RESUME_TYPES.has(mime)) {
        return NextResponse.json(
          { error: 'Resume must be a PDF or Word document.' },
          { status: 400 },
        )
      }
      const buffer = Buffer.from(await resume.arrayBuffer())
      const media = await payload.create({
        collection: 'media',
        data: { alt: `Resume — ${fullName}` },
        file: {
          data: buffer,
          mimetype: mime,
          name: resume.name || `resume-${Date.now()}.pdf`,
          size: buffer.length,
        },
        overrideAccess: true,
      })
      resumeId = Number(media.id)
    }

    const doc = await payload.create({
      collection: 'applications',
      data: {
        job: parsedJobId,
        fullName,
        email,
        phone,
        coverLetter: coverLetter || undefined,
        ...(resumeId !== undefined ? { resume: resumeId } : {}),
        status: 'pending',
      },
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
        // Hook may already set ref; non-fatal for the applicant response.
      }
    }

    const jobTitle = (doc.jobTitle as string) || (job.title as string) || 'the role'
    const emailBase = {
      to: email,
      applicantName: fullName,
      jobTitle,
      applicationRef,
    }

    void Promise.allSettled([
      notifyApplicantApplicationReceived(emailBase),
      notifyHrOfNewApplication({
        ...emailBase,
        applicantEmail: email,
        phone,
      }),
    ]).then((results) => {
      for (const result of results) {
        if (result.status === 'rejected') {
          console.error('[applications POST] email', result.reason)
        }
      }
    })

    return NextResponse.json(
      {
        success: true,
        id: doc.id,
        applicationRef,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('[applications POST]', error)
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 })
  }
}
