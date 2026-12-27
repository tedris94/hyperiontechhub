import { notFound } from 'next/navigation'
import { getSchoolBySlug } from '@/lib/edusuite/tenant'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { buildReportCardPayload } from '@/lib/edusuite/reportCard'
import type { GradeBand } from '@/lib/edusuite/grading'
import ReportCardPrint from '@/components/edusuite/ReportCardPrint'
import { loadVisibleResult } from '@/lib/edusuite/resultAccess'

type Props = { params: Promise<{ schoolSlug: string; id: string }> }

export default async function ResultCardPage({ params }: Props) {
  const { schoolSlug, id } = await params
  const schoolLite = await getSchoolBySlug(schoolSlug)
  if (!schoolLite || !isPayloadEnabled()) notFound()

  const payload = await getPayloadSingleton()
  const visible = await loadVisibleResult({ schoolSlug, resultId: id, payload })
  if ('error' in visible && visible.error) notFound()
  if (!('result' in visible) || !visible.result) notFound()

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
      secondaryColor: (school as { secondaryColor?: string }).secondaryColor,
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
          autoRemark: (ct.docs[0] as { autoRemark?: string }).autoRemark,
        }
      : null,
  })

  return (
    <ReportCardPrint
      card={card}
      backHref={`/edusuite/${schoolSlug}/results`}
      pdfHref={`/api/edusuite/results/${id}/pdf?schoolSlug=${encodeURIComponent(schoolSlug)}`}
    />
  )
}
