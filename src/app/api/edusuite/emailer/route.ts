import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { requireModule, requireSchoolAccess } from '@/lib/edusuite/guard'
import { buildReportCardPayload } from '@/lib/edusuite/reportCard'
import { buildReportCardPdf } from '@/lib/edusuite/pdf'
import { sendResultEmail, sendResultWhatsApp } from '@/lib/edusuite/delivery'
import type { GradeBand } from '@/lib/edusuite/grading'

export async function POST(req: NextRequest) {
  if (!isPayloadEnabled()) return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  const user = await getCurrentUser(req)
  const body = await req.json()
  const schoolSlug = String(body.schoolSlug || '')
  const channel = String(body.channel || 'email') as 'email' | 'whatsapp'
  const className = String(body.className || '')
  const exam = String(body.exam || '')
  const year = String(body.year || '')
  const resultIds = Array.isArray(body.resultIds) ? body.resultIds.map(String) : []

  const gate = await requireSchoolAccess(user, schoolSlug)
  if (gate instanceof NextResponse) return gate
  const denied = requireModule(gate, 'emailer')
  if (denied) return denied

  const payload = await getPayloadSingleton()
  const school = await payload.findByID({
    collection: 'schools',
    id: gate.school.id,
    depth: 0,
    overrideAccess: true,
  })

  const where: Record<string, unknown>[] = [{ school: { equals: gate.school.id } }, { published: { equals: true } }]
  if (className) where.push({ className: { equals: className } })
  if (exam) where.push({ exam: { equals: exam } })
  if (year) where.push({ year: { equals: year } })
  if (resultIds.length) where.push({ id: { in: resultIds } })

  const results = await payload.find({
    collection: 'edu-results',
    where: { and: where } as never,
    limit: 500,
    overrideAccess: true,
  })

  let blacklist = new Set<string>()
  if ((school as { blacklistEnabled?: boolean }).blacklistEnabled) {
    const blocked = await payload.find({
      collection: 'edu-payment-blacklist',
      where: {
        and: [{ school: { equals: gate.school.id } }, { status: { equals: 'active' } }],
      },
      limit: 1000,
      overrideAccess: true,
    })
    blacklist = new Set(
      blocked.docs.map((d) => String((d as { regiNo?: string }).regiNo || '').toLowerCase()),
    )
  }

  const summary = { sent: 0, skipped: 0, failed: 0 }
  for (const result of results.docs) {
    const studentRel = (result as { student?: unknown }).student
    const studentId =
      studentRel && typeof studentRel === 'object' && 'id' in studentRel
        ? (studentRel as { id: string | number }).id
        : studentRel
    const student = studentId
      ? await payload.findByID({
          collection: 'edu-students',
          id: studentId as string | number,
          depth: 0,
          overrideAccess: true,
        })
      : null
    const regiNo = String((result as { regiNo?: string }).regiNo || (student as { regiNo?: string } | null)?.regiNo || '')
    const studentName = String((result as { studentName?: string }).studentName || 'Student')
    if (regiNo && blacklist.has(regiNo.toLowerCase())) {
      summary.skipped += 1
      await payload.create({
        collection: 'edu-delivery-logs',
        data: {
          school: gate.school.id,
          title: `${studentName} skipped`,
          result: result.id,
          student: studentId,
          studentName,
          channel,
          status: 'skipped',
          detail: 'Payment blacklist',
        } as never,
        overrideAccess: true,
      })
      continue
    }

    const card = buildReportCardPayload({
      school: {
        name: String((school as { name?: string }).name || ''),
        address: (school as { address?: string }).address,
        phone: (school as { phone?: string }).phone,
        email: (school as { email?: string }).email,
        primaryColor: (school as { primaryColor?: string }).primaryColor,
        gradingScale: (school as { gradingScale?: GradeBand[] }).gradingScale,
        reportCardTemplate: (school as { reportCardTemplate?: string }).reportCardTemplate,
        locale: (school as { locale?: string }).locale,
        textDirection: (school as { textDirection?: string }).textDirection,
      },
      result: result as Parameters<typeof buildReportCardPayload>[0]['result'],
    })
    const pdf = await buildReportCardPdf(card)
    const to =
      channel === 'whatsapp'
        ? String((student as { guardianPhone?: string } | null)?.guardianPhone || '')
        : String((student as { guardianEmail?: string } | null)?.guardianEmail || '')

    const outcome =
      channel === 'whatsapp'
        ? await sendResultWhatsApp({
            school: school as never,
            to,
            studentName,
            exam: String((result as { exam?: string }).exam || ''),
            year: String((result as { year?: string }).year || ''),
          })
        : to
          ? await sendResultEmail({
              school: school as never,
              to,
              studentName,
              exam: String((result as { exam?: string }).exam || ''),
              year: String((result as { year?: string }).year || ''),
              pdf,
            })
          : { sent: false, detail: 'No guardian email' }

    if (outcome.sent) summary.sent += 1
    else if (outcome.detail.includes('No guardian') || outcome.detail.includes('blacklist')) summary.skipped += 1
    else summary.failed += 1

    await payload.create({
      collection: 'edu-delivery-logs',
      data: {
        school: gate.school.id,
        title: `${studentName} · ${channel}`,
        result: result.id,
        student: studentId,
        studentName,
        channel,
        recipient: to,
        status: outcome.sent ? 'sent' : 'failed',
        detail: outcome.detail,
      } as never,
      overrideAccess: true,
    })
  }

  return NextResponse.json({ ok: true, ...summary, total: results.totalDocs })
}
