import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { requireModule, requireSchoolAccess } from '@/lib/edusuite/guard'
import { splitTotalScore, asciiDigits } from '@/lib/edusuite/filler'
import { letterGrade, DEFAULT_GRADING_SCALE, type GradeBand } from '@/lib/edusuite/grading'

export async function POST(req: NextRequest) {
  if (!isPayloadEnabled()) return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
  const user = await getCurrentUser(req)
  const contentType = req.headers.get('content-type') || ''

  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData()
    const schoolSlug = String(form.get('schoolSlug') || '')
    const gate = await requireSchoolAccess(user, schoolSlug)
    if (gate instanceof NextResponse) return gate
    const denied = requireModule(gate, 'filler')
    if (denied) return denied
    const file = form.get('image')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Image file required' }, { status: 400 })
    }
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
    if (!apiKey) {
      return NextResponse.json({
        error: 'Set GEMINI_API_KEY to enable photo OCR. You can still type totals manually.',
      }, { status: 400 })
    }
    const buf = Buffer.from(await file.arrayBuffer())
    const model = process.env.GEMINI_OCR_MODEL || 'gemini-2.0-flash'
    const prompt =
      'Extract a JSON array of students from this mark sheet photo. Each item: {"name":"","scores":{"Subject": number}}. Convert Arabic digits to ASCII. Return JSON only.'
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: file.type || 'image/jpeg', data: buf.toString('base64') } },
              ],
            },
          ],
        }),
      },
    )
    const json = await res.json()
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || ''
    const cleaned = asciiDigits(String(text)).replace(/```json|```/g, '').trim()
    try {
      return NextResponse.json({ rows: JSON.parse(cleaned), raw: cleaned })
    } catch {
      return NextResponse.json({ error: 'OCR did not return JSON', raw: cleaned }, { status: 422 })
    }
  }

  const body = await req.json()
  const schoolSlug = String(body.schoolSlug || '')
  const gate = await requireSchoolAccess(user, schoolSlug)
  if (gate instanceof NextResponse) return gate
  const denied = requireModule(gate, 'filler')
  if (denied) return denied

  const className = String(body.className || '')
  const exam = String(body.exam || '')
  const year = String(body.year || '')
  const subject = String(body.subject || '')
  const entries = (body.entries || []) as Array<{ student: string | number; studentName?: string; rollNo?: string; total?: number | string }>

  const payload = await getPayloadSingleton()
  const school = await payload.findByID({
    collection: 'schools',
    id: gate.school.id,
    depth: 0,
    overrideAccess: true,
  })
  const scale = ((school as { gradingScale?: GradeBand[] }).gradingScale || DEFAULT_GRADING_SCALE) as GradeBand[]

  const scores = entries.map((entry) => {
    const split = splitTotalScore(Number(entry.total || 0), `${entry.student}:${subject}`)
    return {
      student: entry.student,
      studentName: entry.studentName,
      rollNo: entry.rollNo,
      term1: String(split.tests[0] ?? 0),
      term2: String(split.tests[1] ?? 0),
      term3: String(split.tests[2] ?? 0),
      examScore: String(split.exam),
      score: String(split.total),
      grade: letterGrade(split.total, scale),
    }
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
    school: gate.school.id,
    title,
    className,
    exam,
    year,
    subject,
    maxScore: 100,
    scores,
    status: 'ready',
  }
  const doc =
    existing.totalDocs > 0
      ? await payload.update({
          collection: 'edu-marks',
          id: existing.docs[0].id,
          data: data as never,
          overrideAccess: true,
        })
      : await payload.create({
          collection: 'edu-marks',
          data: data as never,
          overrideAccess: true,
        })

  return NextResponse.json({ markSheet: doc, scores })
}
