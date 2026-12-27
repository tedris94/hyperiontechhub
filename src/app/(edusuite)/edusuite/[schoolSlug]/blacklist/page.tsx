'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'

type Row = {
  id: string | number
  title?: string
  studentName?: string
  regiNo?: string
  className?: string
  year?: string
  status?: string
}

export default function BlacklistPage() {
  const schoolSlug = String(useParams().schoolSlug || '')
  const [rows, setRows] = useState<Row[]>([])
  const [form, setForm] = useState({ studentName: '', regiNo: '', className: '', year: '', reason: '' })
  const [error, setError] = useState('')

  async function load() {
    const s = await fetch(`/api/edusuite/schools/${encodeURIComponent(schoolSlug)}`).then((r) => r.json())
    if (!s.school) return
    const res = await fetch(
      `/api/edusuite/records?collection=edu-payment-blacklist&schoolId=${s.school.id}&schoolSlug=${schoolSlug}`,
    )
    const data = await res.json()
    setRows(data.docs || [])
  }

  useEffect(() => {
    void load()
  }, [schoolSlug])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const res = await fetch('/api/edusuite/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        collection: 'edu-payment-blacklist',
        schoolSlug,
        data: {
          title: `${form.studentName} · ${form.regiNo}`,
          ...form,
          status: 'active',
        },
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Save failed')
      return
    }
    setForm({ studentName: '', regiNo: '', className: '', year: '', reason: '' })
    await load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-[#1B1C1E]">Payment blacklist</h2>
        <p className="text-gray-600 mt-1">Blocked students are skipped by result email and WhatsApp.</p>
      </div>
      {error && <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
      <form onSubmit={add} className="bg-white border rounded-xl p-4 grid md:grid-cols-3 gap-3">
        <input className="border rounded-lg px-3 py-2" placeholder="Student name" value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} required />
        <input className="border rounded-lg px-3 py-2" placeholder="Regi no" value={form.regiNo} onChange={(e) => setForm({ ...form, regiNo: e.target.value })} required />
        <input className="border rounded-lg px-3 py-2" placeholder="Class" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} />
        <input className="border rounded-lg px-3 py-2" placeholder="Year" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 md:col-span-2" placeholder="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        <button className="bg-[#1A2BC2] text-white rounded-lg px-4 py-2" type="submit">
          Add to blacklist
        </button>
      </form>
      <div className="bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Regi</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Year</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={String(r.id)} className="border-t">
                <td className="px-4 py-2">{r.studentName || r.title}</td>
                <td className="px-4 py-2">{r.regiNo}</td>
                <td className="px-4 py-2">{r.className}</td>
                <td className="px-4 py-2">{r.year}</td>
                <td className="px-4 py-2">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
