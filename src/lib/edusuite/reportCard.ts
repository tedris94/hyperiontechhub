import type { GradeBand } from './grading'
import { DEFAULT_GRADING_SCALE, autoRemark } from './grading'

export type ReportCardSubject = {
  name: string
  score: number | null
  grade: string
  points?: number
  remark?: string
  term1?: number | null
  term2?: number | null
  term3?: number | null
  caTotal?: number | null
  examScore?: number | null
  firstTerm?: number | null
  secondTerm?: number | null
  cumulative?: number | null
}

export type ReportCardTemplate = 'generic' | 'bos-legacy' | 'hmis-arabic-rtl'

export type ReportCardPayload = {
  schoolName: string
  schoolAddress?: string
  schoolPhone?: string
  schoolEmail?: string
  logoUrl?: string
  primaryColor?: string
  secondaryColor?: string
  principalName?: string
  principalSignatureUrl?: string
  classTeacherName?: string
  classTeacherSignatureUrl?: string
  studentName: string
  rollNo?: string
  regiNo?: string
  className: string
  groupName?: string
  exam: string
  year: string
  subjects: ReportCardSubject[]
  totalScore?: number
  average?: number
  gpa?: number
  resultStatus?: string
  position?: string
  teacherRemark?: string
  principalRemark?: string
  gradingScale: GradeBand[]
  ratings?: Array<{ label: string; value: string }>
  template: ReportCardTemplate
  locale: 'en' | 'ar'
  textDirection: 'ltr' | 'rtl'
}

export function buildReportCardPayload(input: {
  school: {
    name: string
    address?: string | null
    phone?: string | null
    email?: string | null
    logoUrl?: string | null
    primaryColor?: string | null
    secondaryColor?: string | null
    principalName?: string | null
    principalSignatureUrl?: string | null
    gradingScale?: GradeBand[] | null
    reportCardTemplate?: string | null
    locale?: string | null
    textDirection?: string | null
  }
  result: {
    studentName?: string | null
    rollNo?: string | null
    regiNo?: string | null
    className: string
    groupName?: string | null
    exam: string
    year: string
    subjects?: ReportCardSubject[] | null
    totalScore?: number | null
    average?: number | null
    gpa?: number | null
    resultStatus?: string | null
    position?: string | null
    teacherRemark?: string | null
    principalRemark?: string | null
    ratings?: Array<{ label?: string | null; value?: string | null }> | null
  }
  classTeacher?: { title?: string; signatureUrl?: string | null; autoRemark?: string | null } | null
}): ReportCardPayload {
  const scale =
    input.school.gradingScale && input.school.gradingScale.length > 0
      ? input.school.gradingScale
      : DEFAULT_GRADING_SCALE
  const average = input.result.average ?? 0
  const status = input.result.resultStatus || 'Passed'
  const teacherRemark =
    input.result.teacherRemark ||
    input.classTeacher?.autoRemark ||
    autoRemark(average, status)
  const principalRemark =
    input.result.principalRemark ||
    (status === 'Passed'
      ? 'Promoted / satisfactory. Keep up the good work.'
      : 'Requires remedial support. Parents please follow up.')
  const template = (['generic', 'bos-legacy', 'hmis-arabic-rtl'] as const).includes(
    input.school.reportCardTemplate as ReportCardTemplate,
  )
    ? (input.school.reportCardTemplate as ReportCardTemplate)
    : 'generic'
  const locale = input.school.locale === 'ar' || template === 'hmis-arabic-rtl' ? 'ar' : 'en'
  const textDirection =
    input.school.textDirection === 'rtl' || template === 'hmis-arabic-rtl' ? 'rtl' : 'ltr'

  return {
    schoolName: input.school.name,
    schoolAddress: input.school.address || undefined,
    schoolPhone: input.school.phone || undefined,
    schoolEmail: input.school.email || undefined,
    logoUrl: input.school.logoUrl || undefined,
    primaryColor: input.school.primaryColor || '#1A2BC2',
    secondaryColor: input.school.secondaryColor || undefined,
    principalName: input.school.principalName || undefined,
    principalSignatureUrl: input.school.principalSignatureUrl || undefined,
    classTeacherName: input.classTeacher?.title,
    classTeacherSignatureUrl: input.classTeacher?.signatureUrl || undefined,
    studentName: input.result.studentName || 'Student',
    rollNo: input.result.rollNo || undefined,
    regiNo: input.result.regiNo || undefined,
    className: input.result.className,
    groupName: input.result.groupName || undefined,
    exam: input.result.exam,
    year: input.result.year,
    subjects: (input.result.subjects || []).map((s) => ({
      name: s.name,
      score: s.score ?? null,
      grade: s.grade || '',
      points: s.points,
      remark: s.remark,
      term1: s.term1 ?? null,
      term2: s.term2 ?? null,
      term3: s.term3 ?? null,
      caTotal: s.caTotal ?? null,
      examScore: s.examScore ?? null,
      firstTerm: s.firstTerm ?? null,
      secondTerm: s.secondTerm ?? null,
      cumulative: s.cumulative ?? null,
    })),
    totalScore: input.result.totalScore ?? undefined,
    average: input.result.average ?? undefined,
    gpa: input.result.gpa ?? undefined,
    resultStatus: status,
    position: input.result.position || undefined,
    teacherRemark,
    principalRemark,
    gradingScale: scale,
    ratings: (input.result.ratings || [])
      .filter((r) => r.label)
      .map((r) => ({ label: String(r.label), value: String(r.value || '') })),
    template,
    locale,
    textDirection,
  }
}
