import { NextRequest, NextResponse } from 'next/server'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { getSchoolBySlug } from '@/lib/edusuite/tenant'
import { buildReportCardPayload } from '@/lib/edusuite/reportCard'
import { buildReportCardPdf } from '@/lib/edusuite/pdf'
import { loadVisibleResult } from '@/lib/edusuite/resultAccess'
import type { GradeBand } from '@/lib/edusuite/grading'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, ctx: Ctx) {
  if (!isPayloadEnabled()) return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  const { id } = await ctx.params
  const schoolSlug = req.nextUrl.searchParams.get('schoolSlug') || ''
  const schoolLite = await getSchoolBySlug(schoolSlug)
  if (!schoolLite) return NextResponse.json({ error: 'School not found' }, { status: 404 })

  const payload = await getPayloadSingleton()
  const visible = await loadVisibleResult({ schoolSlug, resultId: id, payload })
  if ('error' in visible && visible.error) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!('result' in visible) || !visible.result) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const school = await payload.findByID({
    collection: 'schools',
    id: schoolLite.id,
    depth: 0,
    overrideAccess: true,
  })
  const result = visible.result
  const className = String((result as { className?: string }).className || '')
  const ct = await payload.find({
    collection: 'edu-class-teachers',
    where: {
      and: [{ school: { equals: schoolLite.id } }, { className: { equals: className } }],
    },
    limit: 1,
    overrideAccess: true,
  })
  const card = buildReportCardPayload({
    school: {
      name: String((school as { name?: string }).name || schoolLite.name),
      address: (school as { address?: string }).address,
      phone: (school as { phone?: string }).phone,
      email: (school as { email?: string }).email,
      logoUrl: (school as { logoUrl?: string }).logoUrl,
      primaryColor: (school as { primaryColor?: string }).primaryColor,
      principalName: (school as { principalName?: string }).principalName,
      principalSignatureUrl: (school as { principalSignatureUrl?: string }).principalSignatureUrl,
      gradingScale: (school as { gradingScale?: GradeBand[] }).gradingScale,
      reportCardTemplate: (school as { reportCardTemplate?: string }).reportCardTemplate,
      locale: (school as { locale?: string }).locale,
      textDirection: (school as { textDirection?: string }).textDirection,
    },
    result: result as Parameters<typeof buildReportCardPayload>[0]['result'],
    classTeacher: ct.docs[0]
      ? {
          title: (ct.docs[0] as { title?: string }).title,
          signatureUrl: (ct.docs[0] as { signatureUrl?: string }).signatureUrl,
        }
      : null,
  })

  const bytes = await buildReportCardPdf(card)
  const filename = `${card.studentName.replace(/\s+/g, '-')}-${card.exam}.pdf`
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
