'use client'

import Link from 'next/link'
import type { ReportCardPayload } from '@/lib/edusuite/reportCard'

const AR = {
  card: 'بطاقة النتيجة',
  name: 'الاسم',
  className: 'الفصل',
  regi: 'رقم التسجيل',
  roll: 'رقم الجلوس',
  subject: 'المادة',
  ca1: 'الاختبار الأول',
  ca2: 'الاختبار الثاني',
  ca3: 'الاختبار الثالث',
  caTotal: 'مجموع الاختبارات',
  exam: 'الامتحان النهائي',
  total: 'المجموع',
  grade: 'التقدير',
  average: 'المعدل',
  position: 'الترتيب',
  result: 'النتيجة',
  teacher: 'ملاحظة معلمة الفصل',
  principal: 'ملاحظة المديرة',
}

export default function ReportCardPrint({
  card,
  backHref,
  pdfHref,
}: {
  card: ReportCardPayload
  backHref: string
  pdfHref?: string
}) {
  const color = card.primaryColor || '#1A2BC2'
  const rtl = card.textDirection === 'rtl'
  const arabic = card.locale === 'ar' || card.template === 'hmis-arabic-rtl'
  const showCa = card.subjects.some(
    (s) => s.term1 != null || s.term2 != null || s.term3 != null || s.examScore != null,
  )
  const t = (en: string, ar: string) => (arabic ? ar : en)

  return (
    <div className="space-y-4" dir={rtl ? 'rtl' : 'ltr'} lang={arabic ? 'ar' : 'en'}>
      <div className="flex flex-wrap gap-3 print:hidden">
        <Link href={backHref} className="text-sm text-[#1A2BC2] hover:underline">
          {rtl ? '→ العودة' : '← Back to results'}
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="text-sm bg-[#1A2BC2] text-white px-4 py-1.5 rounded-lg"
        >
          Print report card
        </button>
        {pdfHref ? (
          <a href={pdfHref} className="text-sm border border-[#1A2BC2] text-[#1A2BC2] px-4 py-1.5 rounded-lg">
            Download PDF
          </a>
        ) : null}
      </div>

      <article
        className="bg-white border-2 mx-auto max-w-4xl p-6 print:border-0 print:max-w-none"
        style={{ borderColor: color }}
      >
        <header className="text-center border-b pb-4 mb-4" style={{ borderColor: color }}>
          {card.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card.logoUrl} alt="" className="h-16 mx-auto mb-2 object-contain" />
          ) : null}
          <h1 className="text-2xl font-bold" style={{ color }}>
            {card.schoolName}
          </h1>
          {card.schoolAddress ? <p className="text-sm text-gray-600 mt-1">{card.schoolAddress}</p> : null}
          <p className="text-xs text-gray-500">
            {[card.schoolPhone, card.schoolEmail].filter(Boolean).join(' · ')}
          </p>
          <p className="mt-2 font-semibold tracking-wide uppercase text-sm">
            {t('Student Report Card', AR.card)}
          </p>
          <p className="text-sm text-gray-600">
            {card.exam} · {card.year}
          </p>
        </header>

        <section className="grid grid-cols-2 gap-2 text-sm mb-6">
          <p>
            <span className="text-gray-500">{t('Name', AR.name)}:</span> <strong>{card.studentName}</strong>
          </p>
          <p>
            <span className="text-gray-500">{t('Class', AR.className)}:</span> {card.className}
            {card.groupName ? ` (${card.groupName})` : ''}
          </p>
          <p>
            <span className="text-gray-500">{t('Roll', AR.roll)}:</span> {card.rollNo || '—'}
          </p>
          <p>
            <span className="text-gray-500">{t('Regi', AR.regi)}:</span> {card.regiNo || '—'}
          </p>
        </section>

        <div className="overflow-x-auto mb-6">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr style={{ background: `${color}15` }}>
                <th className="border px-2 py-2 text-start">{t('Subject', AR.subject)}</th>
                {showCa ? (
                  <>
                    <th className="border px-2 py-2">{t('CA 1', AR.ca1)}</th>
                    <th className="border px-2 py-2">{t('CA 2', AR.ca2)}</th>
                    <th className="border px-2 py-2">{t('CA 3', AR.ca3)}</th>
                    <th className="border px-2 py-2">{t('CA total', AR.caTotal)}</th>
                    <th className="border px-2 py-2">{t('Exam', AR.exam)}</th>
                  </>
                ) : null}
                <th className="border px-2 py-2">{t('Total', AR.total)}</th>
                <th className="border px-2 py-2">{t('Grade', AR.grade)}</th>
              </tr>
            </thead>
            <tbody>
              {card.subjects.map((s) => (
                <tr key={s.name}>
                  <td className="border px-2 py-1.5">{s.name}</td>
                  {showCa ? (
                    <>
                      <td className="border px-2 py-1.5 text-center">{s.term1 ?? '—'}</td>
                      <td className="border px-2 py-1.5 text-center">{s.term2 ?? '—'}</td>
                      <td className="border px-2 py-1.5 text-center">{s.term3 ?? '—'}</td>
                      <td className="border px-2 py-1.5 text-center">{s.caTotal ?? '—'}</td>
                      <td className="border px-2 py-1.5 text-center">{s.examScore ?? '—'}</td>
                    </>
                  ) : null}
                  <td className="border px-2 py-1.5 text-center">{s.score ?? '—'}</td>
                  <td className="border px-2 py-1.5 text-center">{s.grade || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-6">
          <div className="border rounded p-3">
            <p className="text-gray-500">{t('Total', AR.total)}</p>
            <p className="text-lg font-semibold">{card.totalScore ?? '—'}</p>
          </div>
          <div className="border rounded p-3">
            <p className="text-gray-500">{t('Average', AR.average)}</p>
            <p className="text-lg font-semibold">{card.average ?? '—'}</p>
          </div>
          <div className="border rounded p-3">
            <p className="text-gray-500">{t('Position', AR.position)}</p>
            <p className="text-lg font-semibold">{card.position ?? '—'}</p>
          </div>
          <div className="border rounded p-3">
            <p className="text-gray-500">{t('Result', AR.result)}</p>
            <p className="text-lg font-semibold">{card.resultStatus ?? '—'}</p>
          </div>
        </section>

        <section className="grid md:grid-cols-2 gap-4 text-sm mb-6">
          <div>
            <p className="font-medium mb-1">{t('Class teacher remark', AR.teacher)}</p>
            <p className="text-gray-700 border rounded p-3 min-h-[4rem]">{card.teacherRemark}</p>
            {card.classTeacherName ? <p className="mt-2 text-xs text-gray-500">{card.classTeacherName}</p> : null}
          </div>
          <div>
            <p className="font-medium mb-1">{t('Principal remark', AR.principal)}</p>
            <p className="text-gray-700 border rounded p-3 min-h-[4rem]">{card.principalRemark}</p>
            {card.principalName ? <p className="mt-2 text-xs text-gray-500">{card.principalName}</p> : null}
          </div>
        </section>

        {card.ratings && card.ratings.length > 0 ? (
          <section className="mb-6">
            <p className="font-medium text-sm mb-2">{arabic ? 'التقييم' : 'Ratings'}</p>
            <ul className="text-sm grid grid-cols-2 gap-1">
              {card.ratings.map((r) => (
                <li key={r.label} className="flex justify-between border-b py-1">
                  <span>{r.label}</span>
                  <span>{r.value}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section>
          <p className="font-medium text-sm mb-2">{arabic ? 'مفتاح التقدير' : 'Grading key'}</p>
          <div className="flex flex-wrap gap-2 text-xs">
            {card.gradingScale.map((g) => (
              <span key={g.grade} className="border rounded px-2 py-1">
                {g.grade}: {g.minScore}–{g.maxScore}
              </span>
            ))}
          </div>
        </section>
      </article>
    </div>
  )
}
