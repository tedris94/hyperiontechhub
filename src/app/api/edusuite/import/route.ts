import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { requireModule, requireSchoolAccess } from '@/lib/edusuite/guard'

/** CSV import for students. Header: Name,Roll_No,Regi_No,Class,Year,Group,GuardianName,GuardianPhone */
export async function POST(req: NextRequest) {
  if (!isPayloadEnabled()) return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const schoolSlug = String(body.schoolSlug || '')
  const type = String(body.type || 'students')
  const csv = String(body.csv || '')
  const gate = await requireSchoolAccess(user, schoolSlug)
  if (gate instanceof NextResponse) return gate
  const denied = requireModule(gate, 'import')
  if (denied) return denied
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length < 2) {
    return NextResponse.json({ error: 'CSV needs header + at least one row' }, { status: 400 })
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.trim())
  const payload = await getPayloadSingleton()
  let created = 0

  if (type === 'students') {
    for (const line of lines.slice(1)) {
      const cols = splitCsvLine(line)
      const row = Object.fromEntries(headers.map((h, i) => [h, cols[i] ?? '']))
      const name = row.Name || row.title || row.name
      if (!name) continue
      await payload.create({
        collection: 'edu-students',
        data: {
          school: Number(gate.school.id),
          title: name,
          rollNo: row.Roll_No || row.rollNo || '',
          regiNo: row.Regi_No || row.regiNo || '',
          className: row.Class || row.className || '',
          year: row.Year || row.year || '',
          groupName: row.Group || row.groupName || '',
          guardianName: row.GuardianName || row.guardianName || '',
          guardianPhone: row.GuardianPhone || row.guardianPhone || '',
          status: 'active',
        },
        overrideAccess: true,
      })
      created += 1
    }
  } else if (type === 'results') {
    const students = await payload.find({
      collection: 'edu-students',
      where: { school: { equals: gate.school.id } },
      limit: 2000,
      overrideAccess: true,
    })
    const byKey = new Map<string, { id: string | number; title?: string; rollNo?: string; className?: string }>()
    for (const st of students.docs) {
      const rec = st as { id: string | number; title?: string; rollNo?: string; regiNo?: string; className?: string }
      if (rec.regiNo) byKey.set(`regi:${rec.regiNo}`, rec)
      if (rec.rollNo && rec.className) byKey.set(`roll:${rec.className}:${rec.rollNo}`, rec)
    }
    for (const line of lines.slice(1)) {
      const cols = splitCsvLine(line)
      const row = Object.fromEntries(headers.map((h, i) => [h, cols[i] ?? '']))
      const className = row.Class || row.className || ''
      const exam = row.Exam || row.exam || ''
      const year = row.Year || row.year || ''
      const rollNo = row.Roll_No || row.rollNo || ''
      const regiNo = row.Regi_No || row.regiNo || ''
      const name = row.Name || row.title || row.name || ''
      if (!exam || !year || !className) continue
      const student =
        (regiNo && byKey.get(`regi:${regiNo}`)) ||
        (rollNo && className ? byKey.get(`roll:${className}:${rollNo}`) : undefined)
      if (!student) continue
      const subjectsRaw = row.Subjects || row.subjects || ''
      let subjects: Array<Record<string, unknown>> = []
      try {
        const parsed = JSON.parse(subjectsRaw)
        if (Array.isArray(parsed)) subjects = parsed
        else if (parsed && typeof parsed === 'object') {
          subjects = Object.entries(parsed as Record<string, Record<string, unknown>>).map(([n, v]) => ({
            name: n,
            term1: v.term1 != null ? Number(v.term1) : undefined,
            term2: v.term2 != null ? Number(v.term2) : undefined,
            term3: v.term3 != null ? Number(v.term3) : undefined,
            examScore: v.exam != null ? Number(v.exam) : v.examScore != null ? Number(v.examScore) : undefined,
            score: v.total != null ? Number(v.total) : v.score != null ? Number(v.score) : undefined,
            grade: v.grade,
          }))
        }
      } catch {
        subjects = []
      }
      const title = `${name || student.title || 'Student'} · ${exam} · ${year}`
      const existing = await payload.find({
        collection: 'edu-results',
        where: {
          and: [
            { school: { equals: gate.school.id } },
            { student: { equals: student.id } },
            { exam: { equals: exam } },
            { year: { equals: year } },
          ],
        },
        limit: 1,
        overrideAccess: true,
      })
      const data = {
        school: Number(gate.school.id),
        title,
        student: Number(student.id),
        studentName: name || student.title || '',
        rollNo: rollNo || student.rollNo || '',
        regiNo,
        className,
        exam,
        year,
        subjects,
        average: row.Average ? Number(row.Average) : undefined,
        gpa: row.GPA ? Number(row.GPA) : undefined,
        resultStatus: row.Result || row.resultStatus || '',
        position: row.Position || row.position || '',
        published: String(row.Published || row.Status || 'yes').toLowerCase() !== 'no',
      }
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
  } else {
    return NextResponse.json({ error: 'Unsupported import type' }, { status: 400 })
  }

  return NextResponse.json({ ok: true, created })
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      inQ = !inQ
      continue
    }
    if (c === ',' && !inQ) {
      out.push(cur)
      cur = ''
      continue
    }
    cur += c
  }
  out.push(cur)
  return out
}
