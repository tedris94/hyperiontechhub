'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'

export default function EmailerPage() {
  const schoolSlug = String(useParams().schoolSlug || '')
  const [className, setClassName] = useState('')
  const [exam, setExam] = useState('First Term')
  const [year, setYear] = useState('2025/2026')
  const [classes, setClasses] = useState<Array<{ title?: string }>>([])
  const [logs, setLogs] = useState<Array<{ title?: string; status?: string; channel?: string; detail?: string }>>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void (async () => {
      const s = await fetch(`/api/edusuite/schools/${encodeURIComponent(schoolSlug)}`).then((r) => r.json())
      if (s.school) {
        setExam(s.school.currentTerm || 'First Term')
        setYear(s.school.currentSession || '2025/2026')
        const c = await fetch(
          `/api/edusuite/records?collection=edu-classes&schoolId=${s.school.id}&schoolSlug=${schoolSlug}`,
        ).then((r) => r.json())
        setClasses(c.docs || [])
        const l = await fetch(
          `/api/edusuite/records?collection=edu-delivery-logs&schoolId=${s.school.id}&schoolSlug=${schoolSlug}`,
        ).then((r) => r.json())
        setLogs(l.docs || [])
      }
    })()
  }, [schoolSlug])

  async function send(channel: 'email' | 'whatsapp') {
    setBusy(true)
    setError('')
    setMessage('')
    const res = await fetch('/api/edusuite/emailer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolSlug, channel, className, exam, year }),
    })
    const data = await res.json()
    setBusy(false)
    if (!res.ok) {
      setError(data.error || 'Send failed')
      return
    }
    setMessage(`Sent ${data.sent}, skipped ${data.skipped}, failed ${data.failed}.`)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-[#1B1C1E]">Send Results</h2>
        <p className="text-gray-600 mt-1">
          Generate PDFs and deliver published cards by email (Brevo or SMTP) or WhatsApp.
        </p>
      </div>
      {error && <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
      {message && <div className="rounded-lg bg-green-50 text-green-700 px-4 py-3 text-sm">{message}</div>}
      <div className="bg-white border rounded-xl p-4 grid md:grid-cols-3 gap-3">
        <label className="text-sm">
          Class
          <select className="mt-1 w-full border rounded-lg px-3 py-2" value={className} onChange={(e) => setClassName(e.target.value)}>
            <option value="">All classes</option>
            {classes.map((c) => (
              <option key={c.title} value={c.title}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Exam
          <input className="mt-1 w-full border rounded-lg px-3 py-2" value={exam} onChange={(e) => setExam(e.target.value)} />
        </label>
        <label className="text-sm">
          Year
          <input className="mt-1 w-full border rounded-lg px-3 py-2" value={year} onChange={(e) => setYear(e.target.value)} />
        </label>
        <div className="md:col-span-3 flex flex-wrap gap-2">
          <button disabled={busy} type="button" onClick={() => void send('email')} className="bg-[#1A2BC2] text-white px-4 py-2 rounded-lg">
            Bulk email PDFs
          </button>
          <button disabled={busy} type="button" onClick={() => void send('whatsapp')} className="bg-[#0D0D52] text-white px-4 py-2 rounded-lg">
            Bulk WhatsApp
          </button>
        </div>
      </div>
      <div className="bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-4 py-3">Delivery</th>
              <th className="px-4 py-3">Channel</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Detail</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log, i) => (
              <tr key={i} className="border-t">
                <td className="px-4 py-2">{log.title}</td>
                <td className="px-4 py-2">{log.channel}</td>
                <td className="px-4 py-2">{log.status}</td>
                <td className="px-4 py-2 text-gray-500">{log.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
