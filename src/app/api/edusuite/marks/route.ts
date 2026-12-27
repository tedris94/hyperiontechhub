import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { requireModule, requireSchoolAccess } from '@/lib/edusuite/guard'
import {
  computeResult,
  DEFAULT_GRADING_SCALE,
  letterGrade,
  subjectTotalFromParts,
  type GradeBand,
} from '@/lib/edusuite/grading'
import { autoRemark } from '@/lib/edusuite/grading'

function numOrUndef(value: unknown): number | undefined {
  if (value == null || String(value).trim() === '') return undefined
  const n = Number(value)
  return Number.isNaN(n) ? undefined : n
}

export async function GET(req: NextRequest) {
  if (!isPayloadEnabled()) return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  const user = await getCurrentUser(req)
  const schoolSlug = req.nextUrl.searchParams.get('schoolSlug') || ''
  const className = req.nextUrl.searchParams.get('className') || ''
  const exam = req.nextUrl.searchParams.get('exam') || ''
  const year = req.nextUrl.searchParams.get('year') || ''
  const subject = req.nextUrl.searchParams.get('subject') || ''

  const gate = await requireSchoolAccess(user, schoolSlug)
  if (gate instanceof NextResponse) return gate
  const denied = requireModule(gate, 'marks')
  if (denied) return denied

  const payload = await getPayloadSingleton()
  const schoolId = gate.school.id

  const students = await payload.find({
    collection: 'edu-students',
    where: {
      and: [
        { school: { equals: schoolId } },
        { className: { equals: className } },
        ...(year ? [{ year: { equals: year } }] : []),
        { status: { equals: 'active' } },
      ],
    },
    limit: 500,
    sort: 'rollNo',
    overrideAccess: true,
  })

  const existing = await payload.find({
    collection: 'edu-marks',
    where: {
      and: [
        { school: { equals: schoolId } },
        { className: { equals: className } },
        { exam: { equals: exam } },
        { year: { equals: year } },
        { subject: { equals: subject } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })

  return NextResponse.json({
    students: students.docs,
    markSheet: existing.docs[0] || null,
    school: {
      id: gate.school.id,
      slug: gate.school.slug,
      name: gate.school.name,
      currentTerm: gate.school.currentTerm,
      currentSession: gate.school.currentSession,
    },
  })
}

export async function POST(req: NextRequest) {
  if (!isPayloadEnabled()) return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  const user = await getCurrentUser(req)
  const body = await req.json()
  const schoolSlug = String(body.schoolSlug || '')
  const className = String(body.className || '')
  const exam = String(body.exam || '')
  const year = String(body.year || '')
  const subject = String(body.subject || '')
  const maxScore = Number(body.maxScore || 100)
  const scores = (body.scores || []) as Array<{
    student: string | number
    studentName?: string
    rollNo?: string
    score?: string
    term1?: string
    term2?: string
    term3?: string
    examScore?: string
  }>

  const gate = await requireSchoolAccess(user, schoolSlug)
  if (gate instanceof NextResponse) return gate
  const denied = requireModule(gate, 'marks')
  if (denied) return denied

  const payload = await getPayloadSingleton()
  const fullSchool = await payload.findByID({
    collection: 'schools',
    id: gate.school.id,
    depth: 0,
    overrideAccess: true,
  })
  const scale = ((fullSchool as { gradingScale?: GradeBand[] }).gradingScale ||
    DEFAULT_GRADING_SCALE) as GradeBand[]

  const scored = scores.map((s) => {
    const total = subjectTotalFromParts(s)
    const n = Number(total)
    const grade =
      String(total).toUpperCase() === 'ABS'
        ? 'ABS'
        : !Number.isNaN(n)
          ? letterGrade(n, scale)
          : ''
    return { ...s, score: total == null ? s.score : String(total), grade }
  })

  const title = `${className} · ${subject} · ${exam} · ${year}`
  const existing = await payload.find({
    collection: 'edu-marks',
    where: {
      and: [
        { school: { equals: gate.school.id } },
        { className: { equals: className } },
        { exam: { equals: exam } },
        { year: { equals: year } },
        { subject: { equals: subject } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })

  const data = {
    school: Number(gate.school.id),
    title,
    className,
    exam,
    year,
    subject,
    maxScore,
    scores: scored,
    status: 'ready' as const,
  }

  let doc
  if (existing.totalDocs > 0) {
    doc = await payload.update({
      collection: 'edu-marks',
      id: existing.docs[0].id,
      data: data as never,
      overrideAccess: true,
    })
  } else {
    doc = await payload.create({
      collection: 'edu-marks',
      data: data as never,
      overrideAccess: true,
    })
  }

  return NextResponse.json({ markSheet: doc })
}

export async function PUT(req: NextRequest) {
  if (!isPayloadEnabled()) return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  const user = await getCurrentUser(req)
  const body = await req.json()
  const schoolSlug = String(body.schoolSlug || '')
  const className = String(body.className || '')
  const exam = String(body.exam || '')
  const year = String(body.year || '')
  const publish = body.publish !== false

  const gate = await requireSchoolAccess(user, schoolSlug)
  if (gate instanceof NextResponse) return gate
  const denied = requireModule(gate, 'marks')
  if (denied) return denied

  const payload = await getPayloadSingleton()
  const fullSchool = await payload.findByID({
    collection: 'schools',
    id: gate.school.id,
    depth: 0,
    overrideAccess: true,
  })
  const scale = ((fullSchool as { gradingScale?: GradeBand[] }).gradingScale ||
    DEFAULT_GRADING_SCALE) as GradeBand[]
  const passMark = Number((fullSchool as { passMark?: number }).passMark ?? 40)
  const principalRemark = (fullSchool as { principalAutoRemark?: string }).principalAutoRemark
  const ratingScales = ((fullSchool as { ratingScales?: Array<{ item?: string }> }).ratingScales ||
    []) as Array<{ item?: string }>

  const markSheets = await payload.find({
    collection: 'edu-marks',
    where: {
      and: [
        { school: { equals: gate.school.id } },
        { className: { equals: className } },
        { exam: { equals: exam } },
        { year: { equals: year } },
      ],
    },
    limit: 200,
    overrideAccess: true,
  })

  type ScoreRow = {
    student: string | number | { id: string | number }
    studentName?: string
    rollNo?: string
    score?: string
    term1?: string
    term2?: string
    term3?: string
    examScore?: string
  }

  const byStudent = new Map<
    string,
    {
      studentId: string | number
      studentName: string
      rollNo: string
      subjects: Array<{
        name: string
        score: unknown
        term1?: unknown
        term2?: unknown
        term3?: unknown
        examScore?: unknown
      }>
    }
  >()

  for (const sheet of markSheets.docs) {
    const subject = String((sheet as { subject?: string }).subject || '')
    const scores = ((sheet as { scores?: ScoreRow[] }).scores || []) as ScoreRow[]
    for (const row of scores) {
      const sid = typeof row.student === 'object' ? row.student.id : row.student
      const key = String(sid)
      if (!byStudent.has(key)) {
        byStudent.set(key, {
          studentId: sid,
          studentName: row.studentName || '',
          rollNo: row.rollNo || '',
          subjects: [],
        })
      }
      byStudent.get(key)!.subjects.push({
        name: subject,
        score: row.score,
        term1: row.term1,
        term2: row.term2,
        term3: row.term3,
        examScore: row.examScore,
      })
    }
  }

  const students = await payload.find({
    collection: 'edu-students',
    where: {
      and: [{ school: { equals: gate.school.id } }, { className: { equals: className } }],
    },
    limit: 500,
    overrideAccess: true,
  })
  const studentMap = new Map(students.docs.map((s) => [String(s.id), s]))

  const pending: Array<{ studentId: string | number; average: number; data: Record<string, unknown> }> =
    []

  for (const [, entry] of byStudent) {
    const computed = computeResult(entry.subjects, scale, passMark)
    const stud = studentMap.get(String(entry.studentId)) as
      | { title?: string; rollNo?: string; regiNo?: string; groupName?: string }
      | undefined
    const title = `${entry.studentName || stud?.title || 'Student'} · ${exam} · ${year}`
    const teacherRemark = autoRemark(computed.average, computed.resultStatus)

    pending.push({
      studentId: entry.studentId,
      average: computed.average,
      data: {
        school: Number(gate.school.id),
        title,
        student: Number(entry.studentId),
        studentName: entry.studentName || stud?.title || '',
        rollNo: entry.rollNo || stud?.rollNo || '',
        regiNo: stud?.regiNo || '',
        className,
        groupName: stud?.groupName || '',
        exam,
        year,
        subjects: computed.subjects.map((s, idx) => {
          const src = entry.subjects[idx]
          const ca =
            (numOrUndef(src?.term1) || 0) + (numOrUndef(src?.term2) || 0) + (numOrUndef(src?.term3) || 0)
          return {
            name: s.name,
            term1: numOrUndef(src?.term1),
            term2: numOrUndef(src?.term2),
            term3: numOrUndef(src?.term3),
            caTotal: ca || undefined,
            examScore: numOrUndef(src?.examScore),
            score: s.score ?? undefined,
            grade: s.grade,
            points: s.points,
            remark: s.remark,
          }
        }),
        totalScore: computed.totalScore,
        average: computed.average,
        gpa: computed.gpa,
        resultStatus: computed.resultStatus,
        teacherRemark,
        principalRemark: principalRemark || undefined,
        published: publish,
        ratings: ratingScales
          .filter((r) => r.item)
          .map((r) => ({ label: r.item, value: computed.average >= 70 ? 'A' : computed.average >= 50 ? 'B' : 'C' })),
      },
    })
  }

  pending.sort((a, b) => b.average - a.average)
  let created = 0
  for (let i = 0; i < pending.length; i++) {
    const row = pending[i]
    const data = { ...row.data, position: `${i + 1} / ${pending.length}` }
    const existing = await payload.find({
      collection: 'edu-results',
      where: {
        and: [
          { school: { equals: gate.school.id } },
          { student: { equals: row.studentId } },
          { exam: { equals: exam } },
          { year: { equals: year } },
        ],
      },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.totalDocs > 0) {
      await payload.update({
        collection: 'edu-results',
        id: existing.docs[0].id,
        data: data as never,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'edu-results',
        data: data as never,
        overrideAccess: true,
      })
    }
    created += 1
  }

  for (const sheet of markSheets.docs) {
    await payload.update({
      collection: 'edu-marks',
      id: sheet.id,
      data: { status: 'published' },
      overrideAccess: true,
    })
  }

  return NextResponse.json({ ok: true, results: created })
}
