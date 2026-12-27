'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'

type Student = { id: string | number; title?: string; rollNo?: string }

export default function FillerPage() {
  const schoolSlug = String(useParams().schoolSlug || '')
  const [className, setClassName] = useState('')
  const [exam, setExam] = useState('First Term')
  const [year, setYear] = useState('2025/2026')
  const [subject, setSubject] = useState('')
  const [classes, setClasses] = useState<Array<{ title?: string; subjects?: Array<{ name: string }> }>>([])
  const [students, setStudents] = useState<Student[]>([])
  const [totals, setTotals] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    void (async () => {
      const s = await fetch(`/api/edusuite/schools/${encodeURIComponent(schoolSlug)}`).then((r) => r.json())
      if (!s.school) return
      setExam(s.school.currentTerm || 'First Term')
      setYear(s.school.currentSession || '2025/2026')
      const c = await fetch(
        `/api/edusuite/records?collection=edu-classes&schoolId=${s.school.id}&schoolSlug=${schoolSlug}`,
      ).then((r) => r.json())
      setClasses(c.docs || [])
    })()
  }, [schoolSlug])

  async function loadStudents() {
    const s = await fetch(`/api/edusuite/schools/${encodeURIComponent(schoolSlug)}`).then((r) => r.json())
    const res = await fetch(
      `/api/edusuite/records?collection=edu-students&schoolId=${s.school.id}&schoolSlug=${schoolSlug}`,
    )
    const data = await res.json()
    const rows = ((data.docs || []) as Array<Student & { className?: string; year?: string }>).filter(
      (st) => st.className === className && (!year || st.year === year),
    )
    setStudents(rows)
  }

  async function applyFill() {
    setError('')
    setMessage('')
    const res = await fetch('/api/edusuite/filler', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        schoolSlug,
        className,
        exam,
        year,
        subject,
        entries: students.map((st) => ({
          student: st.id,
          studentName: st.title,
          rollNo: st.rollNo,
          total: totals[String(st.id)] || 0,
        })),
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Fill failed')
      return
    }
    setMessage('Totals split into CA 1–3 and exam, then saved to the mark sheet.')
  }

  async function runOcr(file: File) {
    setError('')
    const form = new FormData()
    form.set('schoolSlug', schoolSlug)
    form.set('image', file)
    const res = await fetch('/api/edusuite/filler', { method: 'POST', body: form })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'OCR failed')
      return
    }
    const rows = (data.rows || []) as Array<{ name?: string; scores?: Record<string, number> }>
    const next = { ...totals }
    for (const row of rows) {
      const student = students.find((s) => (s.title || '').toLowerCase() === String(row.name || '').toLowerCase())
      if (!student) continue
      const score = row.scores?.[subject] ?? Object.values(row.scores || {})[0]
      if (score != null) next[String(student.id)] = String(score)
    }
    setTotals(next)
    setMessage('OCR scores applied. Review totals, then save.')
  }

  const subjects = classes.find((c) => c.title === className)?.subjects?.map((s) => s.name) || []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-[#1B1C1E]">Results Filler</h2>
        <p className="text-gray-600 mt-1">
          Enter subject totals or upload a photo. EduSuite splits each total into CA 1, CA 2, CA 3 and exam.
        </p>
      </div>
      {error && <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
      {message && <div className="rounded-lg bg-green-50 text-green-700 px-4 py-3 text-sm">{message}</div>}
      <div className="bg-white border rounded-xl p-4 grid md:grid-cols-4 gap-3">
        <select className="border rounded-lg px-3 py-2" value={className} onChange={(e) => setClassName(e.target.value)}>
          <option value="">Class</option>
          {classes.map((c) => (
            <option key={c.title}>{c.title}</option>
          ))}
        </select>
        <input className="border rounded-lg px-3 py-2" value={exam} onChange={(e) => setExam(e.target.value)} />
        <input className="border rounded-lg px-3 py-2" value={year} onChange={(e) => setYear(e.target.value)} />
        <select className="border rounded-lg px-3 py-2" value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">Subject</option>
          {subjects.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <div className="md:col-span-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => void loadStudents()} className="bg-[#1A2BC2] text-white px-4 py-2 rounded-lg">
            Load students
          </button>
          <label className="border border-[#1A2BC2] text-[#1A2BC2] px-4 py-2 rounded-lg cursor-pointer">
            Upload OCR photo
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void runOcr(file)
              }}
            />
          </label>
          <button type="button" onClick={() => void applyFill()} className="bg-[#0D0D52] text-white px-4 py-2 rounded-lg">
            Split totals and save
          </button>
        </div>
      </div>
      <div className="bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Total / 100</th>
            </tr>
          </thead>
          <tbody>
            {students.map((st) => (
              <tr key={String(st.id)} className="border-t">
                <td className="px-4 py-2">{st.title}</td>
                <td className="px-4 py-2">
                  <input
                    className="border rounded px-2 py-1 w-24"
                    value={totals[String(st.id)] || ''}
                    onChange={(e) => setTotals((prev) => ({ ...prev, [String(st.id)]: e.target.value }))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
