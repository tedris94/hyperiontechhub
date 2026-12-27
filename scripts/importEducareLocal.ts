import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { loadProjectEnv } from './loadEnv.js'
import { prepareDatabaseUri } from './resolveDbUri.js'
import { DEFAULT_GRADING_SCALE, letterGrade, type GradeBand } from '../src/lib/edusuite/grading.ts'

type Json = Record<string, unknown>

const MYSQL_CANDIDATES = [
  process.env.MYSQL_BIN,
  'C:\\wamp64\\bin\\mysql\\mysql9.1.0\\bin\\mysql.exe',
  'C:\\wamp64\\bin\\mysql\\mysql9.7.4\\bin\\mysql.exe',
  'C:\\wamp64\\bin\\mariadb\\mariadb11.4.14\\bin\\mysql.exe',
].filter(Boolean) as string[]

const TENANTS = [
  {
    slug: 'bos',
    database: 'bosdb',
    prefix: 'wp2c_',
    options: 'wp2c_options',
  },
  {
    slug: 'hmis',
    database: 'hmisdb',
    prefix: 'hmis_',
    options: 'hmis_options',
  },
] as const

function mysqlBin(): string {
  const found = MYSQL_CANDIDATES.find((p) => existsSync(p))
  if (!found) throw new Error('MySQL client not found. Set MYSQL_BIN.')
  return found
}

function mysqlJsonRows(database: string, sql: string): Json[] {
  const result = spawnSync(
    mysqlBin(),
    ['-uroot', '--default-character-set=utf8mb4', '--raw', '-N', '-B', '-D', database, '-e', sql],
    { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
  )
  if (result.status !== 0) {
    throw new Error(result.stderr || `MySQL query failed on ${database}`)
  }
  return String(result.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Json)
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (value == null || value === '') return fallback
  if (typeof value === 'object') return value as T
  try {
    return JSON.parse(String(value)) as T
  } catch {
    return fallback
  }
}

function num(value: unknown): number | undefined {
  if (value == null || String(value).trim() === '') return undefined
  const n = Number(value)
  return Number.isNaN(n) ? undefined : n
}

function parseDob(value: unknown): string | undefined {
  const s = String(value || '').trim()
  let iso = ''
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/)
  if (m) iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  else if (/^\d{4}-\d{2}-\d{2}/.test(s)) iso = s.slice(0, 10)
  if (!iso) return undefined
  const d = new Date(`${iso}T00:00:00Z`)
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) return undefined
  return iso
}

function cleanLabel(value: unknown): string {
  return String(value || '')
    .replace(/Cr├¿che/g, 'Crèche')
    .trim()
}

function emailOrUndef(value: unknown): string | undefined {
  const s = String(value || '').trim()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : undefined
}

async function withRetry<T>(label: string, fn: () => Promise<T>, attempts = 5): Promise<T> {
  let lastErr: unknown
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn()
    } catch (err) {
      lastErr = err
      const msg = err instanceof Error ? err.message : String(err)
      const transient = /Connection terminated|ECONNRESET|ETIMEDOUT|timeout|too many connections|57P01/i.test(msg)
      if (!transient || i === attempts) throw err
      const waitMs = 800 * i * i
      console.log(`  retry ${label} after ${waitMs}ms (${msg.slice(0, 60)})`)
      await new Promise((r) => setTimeout(r, waitMs))
    }
  }
  throw lastErr
}

function studentStatus(raw: unknown): 'active' | 'graduated' {
  const s = String(raw || '').trim().toLowerCase()
  return s === 'promoted' ? 'graduated' : 'active'
}

function subjectTotal(row: Json): number | undefined {
  const explicit = num(row.total)
  if (explicit != null) return explicit
  const parts = [row.term1, row.term2, row.term3, row.exam]
  if (parts.every((p) => p == null || String(p).trim() === '')) return undefined
  if (parts.some((p) => String(p || '').toUpperCase() === 'ABS')) return undefined
  return parts.reduce<number>((sum, p) => sum + (num(p) || 0), 0)
}

function mapSubjects(raw: unknown, scale: GradeBand[]) {
  const obj = parseJson<Record<string, Json>>(raw, {})
  return Object.entries(obj).map(([name, row]) => {
    const score = subjectTotal(row || {})
    const grade = String(row?.grade || (score != null ? letterGrade(score, scale) : ''))
    return {
      name,
      term1: num(row?.term1),
      term2: num(row?.term2),
      term3: num(row?.term3),
      caTotal: num(row?.ca_total) ?? ((num(row?.term1) || 0) + (num(row?.term2) || 0) + (num(row?.term3) || 0) || undefined),
      examScore: num(row?.exam),
      score,
      grade,
      remark: String(row?.remark || ''),
      firstTerm: num(row?.First_Term_100),
      secondTerm: num(row?.Second_Term_100),
      cumulative: num(row?.Cumulative_Average_100),
    }
  })
}

function averageOf(subjects: Array<{ score?: number }>): number {
  const nums = subjects.map((s) => s.score).filter((n): n is number => n != null)
  if (!nums.length) return 0
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100
}

async function getPayloadForImport() {
  const root = loadProjectEnv()
  process.chdir(root)
  delete process.env.PAYLOAD_MIGRATING
  process.env.DATABASE_URI = await prepareDatabaseUri(process.env.DATABASE_URI!)
  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  return getPayload({ config, key: `import-educare:${Date.now()}` })
}

async function findSchool(payload: Awaited<ReturnType<typeof getPayloadForImport>>, slug: string) {
  const found = await payload.find({
    collection: 'schools',
    where: { slug: { equals: slug } },
    limit: 1,
    overrideAccess: true,
  })
  if (!found.totalDocs) throw new Error(`School ${slug} is missing. Run npm run seed:edusuite first.`)
  return found.docs[0]
}

async function ensureByTitle(
  payload: Awaited<ReturnType<typeof getPayloadForImport>>,
  collection: string,
  schoolId: string | number,
  title: string,
  data: Json,
) {
  const found = await payload.find({
    collection: collection as 'edu-classes',
    where: { and: [{ school: { equals: schoolId } }, { title: { equals: title } }] },
    limit: 1,
    overrideAccess: true,
  })
  if (found.totalDocs > 0) {
    return payload.update({
      collection: collection as 'edu-classes',
      id: found.docs[0].id,
      data: { school: schoolId, title, ...data } as never,
      overrideAccess: true,
    })
  }
  return payload.create({
    collection: collection as 'edu-classes',
    data: { school: schoolId, title, ...data } as never,
    overrideAccess: true,
  })
}

async function importTenant(
  payload: Awaited<ReturnType<typeof getPayloadForImport>>,
  tenant: (typeof TENANTS)[number],
) {
  const school = await findSchool(payload, tenant.slug)
  const schoolId = school.id
  const scale = ((school as { gradingScale?: GradeBand[] }).gradingScale || DEFAULT_GRADING_SCALE) as GradeBand[]
  console.log(`Importing ${tenant.slug} from local Educare…`)

  const settingsRows = mysqlJsonRows(
    tenant.database,
    `SELECT JSON_OBJECT('list', list, 'data', CAST(data AS CHAR CHARACTER SET utf8mb4)) FROM ${tenant.prefix}educare_settings`,
  )
  const settings = Object.fromEntries(settingsRows.map((r) => [String(r.list), r.data]))
  const classMap = parseJson<Record<string, string[]>>(settings.Class, {})
  const exams = parseJson<string[]>(settings.Exam, [])
  const years = parseJson<string[]>(settings.Year, [])
  const ratings = parseJson<Record<string, string[]>>(settings.Rattings, {})
  const core = parseJson<Json>(settings.Settings, {})
  const institute = parseJson<Json>(core.institute, {})
  const ratingScales = Object.entries(ratings).flatMap(([category, items]) =>
    (items || []).map((item) => ({ category, item })),
  )

  await payload.update({
    collection: 'schools',
    id: schoolId,
    data: {
      name: String(institute.name || institute.institute || (school as { name?: string }).name || tenant.slug),
      address: String(institute.address || institute.Address || (school as { address?: string }).address || ''),
      phone: String(institute.phone || institute.Phone || (school as { phone?: string }).phone || ''),
      email: String(institute.email || institute.Email || (school as { email?: string }).email || ''),
      examTerms: exams.map((name) => ({ name })),
      academicYears: years.map((name) => ({ name })),
      ratingScales,
      passMark: num(core.failed) ? Number(core.failed) + 1 : 40,
    } as never,
    overrideAccess: true,
  })

  for (const [rawClass, subjects] of Object.entries(classMap)) {
    const className = cleanLabel(rawClass)
    await ensureByTitle(payload, 'edu-classes', schoolId, className, {
      subjects: (subjects || []).map((name) => ({ name: cleanLabel(name) })),
    })
    for (const subject of subjects || []) {
      const found = await payload.find({
        collection: 'edu-subjects',
        where: {
          and: [
            { school: { equals: schoolId } },
            { title: { equals: subject } },
            { className: { equals: className } },
          ],
        },
        limit: 1,
        overrideAccess: true,
      })
      if (found.totalDocs === 0) {
        await payload.create({
          collection: 'edu-subjects',
          data: { school: schoolId, title: cleanLabel(subject), className } as never,
          overrideAccess: true,
        })
      }
    }
  }

  const students = mysqlJsonRows(
    tenant.database,
    `SELECT JSON_OBJECT(
      'id', id, 'Name', Name, 'Roll_No', Roll_No, 'Regi_No', Regi_No, 'Class', Class, 'Year', Year,
      'Group', \`Group\`, 'Details', CAST(Details AS CHAR CHARACTER SET utf8mb4),
      'Subject', CAST(Subject AS CHAR CHARACTER SET utf8mb4), 'Status', Status, 'user_email', user_email
    ) FROM ${tenant.prefix}educare_students`,
  )

  const existingStudents = await payload.find({
    collection: 'edu-students',
    where: { school: { equals: schoolId } },
    limit: 5000,
    overrideAccess: true,
  })
  const studentKey = (regiNo: string, title: string, className: string, year: string) =>
    regiNo ? `regi:${regiNo}|${year}` : `name:${title}|${className}|${year}`
  const studentsByKey = new Map<string, { id: string | number }>()
  const studentsByRegi = new Map<string, { id: string | number }>()
  const studentsByRollClass = new Map<string, { id: string | number }>()
  for (const doc of existingStudents.docs) {
    const rec = doc as {
      id: string | number
      regiNo?: string
      rollNo?: string
      title?: string
      className?: string
      year?: string
    }
    studentsByKey.set(studentKey(String(rec.regiNo || ''), String(rec.title || ''), String(rec.className || ''), String(rec.year || '')), rec)
    if (rec.regiNo) studentsByRegi.set(String(rec.regiNo), rec)
    if (rec.rollNo && rec.className) studentsByRollClass.set(`${rec.className}|${rec.rollNo}`, rec)
  }

  const studentIdMap = new Map<string, string | number>()
  let studentCount = 0
  let studentSkipped = 0
  for (const row of students) {
    const details = parseJson<Json>(row.Details, {})
    const title = String(row.Name || 'Student')
    const regiNo = String(row.Regi_No || '')
    const className = cleanLabel(row.Class)
    const year = String(row.Year || '')
    const existing = studentsByKey.get(studentKey(regiNo, title, className, year))
    const data = {
      school: schoolId,
      title,
      rollNo: String(row.Roll_No || ''),
      regiNo,
      admissionNo: regiNo,
      className,
      year,
      groupName: String(row.Group || ''),
      guardianName: String(details.Fathers_Name || details.Mothers_Name || ''),
      guardianPhone: String(details["Father's Phone No"] || details.Mobile_No || details["Mother's Phone No"] || ''),
      guardianEmail: emailOrUndef(details.Parent_Email || row.user_email),
      dateOfBirth: parseDob(details.Date_of_Birth),
      details,
      subjectList: Object.keys(parseJson<Record<string, unknown>>(row.Subject, {})).map((name) => ({ name })),
      status: studentStatus(row.Status),
    }
    try {
      const saved = existing
        ? await withRetry('student-update', () =>
            payload.update({
              collection: 'edu-students',
              id: existing.id,
              data: data as never,
              overrideAccess: true,
            }),
          )
        : await withRetry('student-create', () =>
            payload.create({
              collection: 'edu-students',
              data: data as never,
              overrideAccess: true,
            }),
          )
      const savedRec = { id: saved.id }
      studentsByKey.set(studentKey(regiNo, title, className, year), savedRec)
      if (regiNo) studentsByRegi.set(regiNo, savedRec)
      if (row.Roll_No && className) studentsByRollClass.set(`${className}|${String(row.Roll_No)}`, savedRec)
      studentIdMap.set(String(row.id), saved.id)
      studentCount += 1
    } catch (err) {
      studentSkipped += 1
      const msg = err instanceof Error ? err.message : String(err)
      console.log(`  skip student row (${msg.slice(0, 80)})`)
    }
    if ((studentCount + studentSkipped) % 50 === 0) {
      console.log(`  ${tenant.slug} students ${studentCount}/${students.length} skipped ${studentSkipped}`)
    }
  }

  const teachers = mysqlJsonRows(
    tenant.database,
    `SELECT JSON_OBJECT('id', id, 'user_id', user_id, 'Name', Name, 'user_email', user_email, 'Status', Status, 'Subject', CAST(Subject AS CHAR CHARACTER SET utf8mb4), 'Details', CAST(Details AS CHAR CHARACTER SET utf8mb4)) FROM ${tenant.prefix}educare_teachers`,
  )
  const teacherByUser = new Map<string, string>()
  for (const row of teachers) {
    const title = String(row.Name || 'Teacher')
    await ensureByTitle(payload, 'edu-staff', schoolId, title, {
      email: emailOrUndef(row.user_email),
      details: parseJson(row.Details, {}),
      status: 'active',
      jobTitle: 'Teacher',
    })
    teacherByUser.set(String(row.user_id), title)
  }

  const assignments = mysqlJsonRows(
    tenant.database,
    `SELECT JSON_OBJECT('user_id', user_id, 'class_name', class_name, 'status', status) FROM ${tenant.prefix}educare_master_mistress_assignments`,
  )
  for (const row of assignments) {
    if (String(row.status || 'active') !== 'active') continue
    const className = cleanLabel(row.class_name)
    const title = teacherByUser.get(String(row.user_id)) || `Class teacher · ${className}`
    await ensureByTitle(payload, 'edu-class-teachers', schoolId, `${title} — ${className}`, { className })
  }

  const marks = mysqlJsonRows(
    tenant.database,
    `SELECT JSON_OBJECT('Class', Class, 'Exam', Exam, 'Year', Year, 'Group', \`Group\`, 'Marks', CAST(Marks AS CHAR CHARACTER SET utf8mb4), 'Status', Status) FROM ${tenant.prefix}educare_marks`,
  )
  const existingMarks = await payload.find({
    collection: 'edu-marks',
    where: { school: { equals: schoolId } },
    limit: 5000,
    overrideAccess: true,
  })
  const marksByKey = new Map<string, string | number>()
  for (const doc of existingMarks.docs) {
    const rec = doc as { id: string | number; className?: string; exam?: string; year?: string; subject?: string }
    marksByKey.set(`${rec.className}|${rec.exam}|${rec.year}|${rec.subject}`, rec.id)
  }

  let markSheets = 0
  for (const row of marks) {
    const className = cleanLabel(row.Class)
    const exam = String(row.Exam || '')
    const year = String(row.Year || '')
    const marksObj = parseJson<Record<string, Record<string, Json>>>(row.Marks, {})
    const bySubject = new Map<string, Array<Json>>()
    for (const [oldStudentId, subjects] of Object.entries(marksObj)) {
      const studentId = studentIdMap.get(String(oldStudentId))
      if (!studentId) continue
      const student = students.find((s) => String(s.id) === String(oldStudentId))
      for (const [subject, scoreRow] of Object.entries(subjects || {})) {
        const list = bySubject.get(subject) || []
        const total = subjectTotal(scoreRow || {})
        list.push({
          student: studentId,
          studentName: String(student?.Name || ''),
          rollNo: String(student?.Roll_No || ''),
          term1: scoreRow?.term1 != null ? String(scoreRow.term1) : '',
          term2: scoreRow?.term2 != null ? String(scoreRow.term2) : '',
          term3: scoreRow?.term3 != null ? String(scoreRow.term3) : '',
          examScore: scoreRow?.exam != null ? String(scoreRow.exam) : '',
          score: total != null ? String(total) : String(scoreRow?.total || ''),
          grade: String(scoreRow?.grade || (total != null ? letterGrade(total, scale) : '')),
        })
        bySubject.set(subject, list)
      }
    }
    for (const [subject, scores] of bySubject) {
      const title = `${className} · ${subject} · ${exam} · ${year}`
      const existingId = marksByKey.get(`${className}|${exam}|${year}|${subject}`)
      const data = {
        school: schoolId,
        title,
        className,
        exam,
        year,
        subject,
        maxScore: 100,
        scores,
        status: String(row.Status || '').includes('publish') ? 'published' : 'ready',
      }
      if (existingId) {
        await payload.update({
          collection: 'edu-marks',
          id: existingId,
          data: data as never,
          overrideAccess: true,
        })
      } else {
        const created = await payload.create({
          collection: 'edu-marks',
          data: data as never,
          overrideAccess: true,
        })
        marksByKey.set(`${className}|${exam}|${year}|${subject}`, created.id)
      }
      markSheets += 1
    }
  }

  const results = mysqlJsonRows(
    tenant.database,
    `SELECT JSON_OBJECT(
      'Name', Name, 'Roll_No', Roll_No, 'Regi_No', Regi_No, 'Class', Class, 'Exam', Exam, 'Year', Year,
      'Group', \`Group\`, 'Subject', CAST(Subject AS CHAR CHARACTER SET utf8mb4),
      'Others', CAST(Others AS CHAR CHARACTER SET utf8mb4), 'Result', Result, 'GPA', GPA, 'Status', Status
    ) FROM ${tenant.prefix}educare_results`,
  )
  const existingResults = await payload.find({
    collection: 'edu-results',
    where: { school: { equals: schoolId } },
    limit: 5000,
    overrideAccess: true,
  })
  const resultsByKey = new Map<string, string | number>()
  for (const doc of existingResults.docs) {
    const rec = doc as { id: string | number; student?: unknown; exam?: string; year?: string }
    const sid =
      rec.student && typeof rec.student === 'object' && 'id' in rec.student
        ? (rec.student as { id: string | number }).id
        : rec.student
    resultsByKey.set(`${sid}|${rec.exam}|${rec.year}`, rec.id)
  }

  let resultCount = 0
  for (const row of results) {
    const regiNo = String(row.Regi_No || '')
    const className = cleanLabel(row.Class)
    const year = String(row.Year || '')
    const exam = String(row.Exam || '').trim()
    const titleName = String(row.Name || 'Student')
    const student =
      (regiNo && studentsByRegi.get(regiNo)) ||
      (row.Roll_No && className ? studentsByRollClass.get(`${className}|${String(row.Roll_No)}`) : undefined) ||
      studentsByKey.get(studentKey(regiNo, titleName, className, year))
    if (!student) continue
    const subjects = mapSubjects(row.Subject, scale)
    const others = parseJson<Json>(row.Others, {})
    const remarks = parseJson<Json>(others.remarks, {})
    const ratingsObj = parseJson<Record<string, string>>(others.Rattings, {})
    const average = averageOf(subjects)
    const data = {
      school: schoolId,
      title: `${titleName} · ${exam} · ${year}`,
      student: student.id,
      studentName: titleName,
      rollNo: String(row.Roll_No || ''),
      regiNo,
      className,
      groupName: String(row.Group || ''),
      exam,
      year,
      subjects,
      totalScore: subjects.reduce((sum, s) => sum + (s.score || 0), 0),
      average,
      gpa: num(row.GPA),
      resultStatus: String(row.Result || (average >= 40 ? 'Passed' : 'Failed')),
      teacherRemark: String(remarks.teacher || remarks.Teacher || remarks.class_teacher || ''),
      principalRemark: String(remarks.principal || remarks.Principal || ''),
      published: String(row.Status || '').toLowerCase().includes('publish'),
      ratings: Object.entries(ratingsObj).map(([label, value]) => ({ label, value: String(value || '') })),
    }
    const existingId = resultsByKey.get(`${student.id}|${exam}|${year}`)
    try {
      if (existingId) {
        await withRetry('result-update', () =>
          payload.update({
            collection: 'edu-results',
            id: existingId,
            data: data as never,
            overrideAccess: true,
          }),
        )
      } else {
        const created = await withRetry('result-create', () =>
          payload.create({
            collection: 'edu-results',
            data: data as never,
            overrideAccess: true,
          }),
        )
        resultsByKey.set(`${student.id}|${exam}|${year}`, created.id)
      }
      resultCount += 1
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.log(`  skip result row (${msg.slice(0, 80)})`)
    }
    if (resultCount % 50 === 0) console.log(`  ${tenant.slug} results ${resultCount}/${results.length}`)
  }

  console.log(
    `${tenant.slug}: students ${studentCount} (skipped ${studentSkipped}), staff ${teachers.length}, mark sheets ${markSheets}, results ${resultCount}`,
  )
}

async function main() {
  const payload = await getPayloadForImport()
  for (const tenant of TENANTS) {
    await importTenant(payload, tenant)
  }
  console.log('Local Educare import complete.')
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
