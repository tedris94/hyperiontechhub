'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'

export default function ImportExportPage() {
  const params = useParams()
  const schoolSlug = String(params.schoolSlug || '')
  const [csv, setCsv] = useState(
    'Name,Roll_No,Regi_No,Class,Year,Group,GuardianName,GuardianPhone\nAisha Bello,001,REG001,JSS 1A,2025/2026,Science,Mrs Bello,+2348012345678',
  )
  const [resultsCsv, setResultsCsv] = useState(
    'Name,Roll_No,Regi_No,Class,Exam,Year,Average,GPA,Result,Published,Subjects\nAisha Bello,001,REG001,JSS 1A,First Term,2025/2026,80,4.5,Passed,yes,"{""Mathematics"":{""term1"":15,""term2"":16,""term3"":17,""exam"":30,""total"":78}}"',
  )
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function importCsv(type: 'students' | 'results', body: string) {
    setError('')
    setMessage('')
    const res = await fetch('/api/edusuite/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolSlug, type, csv: body }),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Import failed')
      return
    }
    setMessage(`Imported ${data.created} ${type === 'students' ? 'student' : 'result'} row(s).`)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-semibold text-[#1B1C1E]">Import / Export</h2>
        <p className="text-gray-600 mt-1">Educare-style CSV for students and results.</p>
      </div>
      {error && <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
      {message && <div className="rounded-lg bg-green-50 text-green-700 px-4 py-3 text-sm">{message}</div>}

      <div className="bg-white border rounded-xl p-5 space-y-3">
        <h3 className="font-medium">Import students</h3>
        <textarea
          className="w-full border rounded-lg px-3 py-2 font-mono text-xs"
          rows={8}
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
        />
        <button type="button" onClick={() => void importCsv('students', csv)} className="bg-[#1A2BC2] text-white px-4 py-2 rounded-lg">
          Import students
        </button>
      </div>

      <div className="bg-white border rounded-xl p-5 space-y-3">
        <h3 className="font-medium">Import results</h3>
        <p className="text-sm text-gray-500">
          Subjects column accepts Educare JSON keyed by subject name.
        </p>
        <textarea
          className="w-full border rounded-lg px-3 py-2 font-mono text-xs"
          rows={8}
          value={resultsCsv}
          onChange={(e) => setResultsCsv(e.target.value)}
        />
        <button type="button" onClick={() => void importCsv('results', resultsCsv)} className="bg-[#1A2BC2] text-white px-4 py-2 rounded-lg">
          Import results
        </button>
      </div>

      <div className="bg-white border rounded-xl p-5 space-y-3">
        <h3 className="font-medium">Export</h3>
        <div className="flex flex-wrap gap-3">
          <a
            className="text-[#1A2BC2] hover:underline text-sm"
            href={`/api/edusuite/export?schoolSlug=${encodeURIComponent(schoolSlug)}&type=students`}
          >
            Download students CSV
          </a>
          <a
            className="text-[#1A2BC2] hover:underline text-sm"
            href={`/api/edusuite/export?schoolSlug=${encodeURIComponent(schoolSlug)}&type=results`}
          >
            Download results CSV
          </a>
        </div>
      </div>
    </div>
  )
}
