'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'

type Membership = {
  id: string | number
  schoolRole?: string
  status?: string
  user?: { email?: string; fullName?: string } | string | number
}

export default function RolesPage() {
  const schoolSlug = String(useParams().schoolSlug || '')
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [roles, setRoles] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [schoolRole, setSchoolRole] = useState('teacher')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function load() {
    const res = await fetch(`/api/edusuite/roles?schoolSlug=${encodeURIComponent(schoolSlug)}`)
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Failed to load roles')
      return
    }
    setMemberships(data.memberships || [])
    setRoles(data.roles || [])
  }

  useEffect(() => {
    void load()
  }, [schoolSlug])

  async function invite(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setMessage('')
    const res = await fetch('/api/edusuite/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolSlug, email, name, schoolRole }),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Invite failed')
      return
    }
    setMessage('Membership saved.')
    setEmail('')
    await load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-[#1B1C1E]">Role manager</h2>
        <p className="text-gray-600 mt-1">Assign Educare-style school roles and invite staff or parents.</p>
      </div>
      {error && <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
      {message && <div className="rounded-lg bg-green-50 text-green-700 px-4 py-3 text-sm">{message}</div>}
      <form onSubmit={invite} className="bg-white border rounded-xl p-4 grid md:grid-cols-4 gap-3">
        <input className="border rounded-lg px-3 py-2" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="border rounded-lg px-3 py-2" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <select className="border rounded-lg px-3 py-2" value={schoolRole} onChange={(e) => setSchoolRole(e.target.value)}>
          {roles.map((r) => (
            <option key={r} value={r}>
              {r.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
        <button className="bg-[#1A2BC2] text-white rounded-lg px-4 py-2" type="submit">
          Assign role
        </button>
      </form>
      <div className="bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {memberships.map((m) => (
              <tr key={String(m.id)} className="border-t">
                <td className="px-4 py-2">
                  {typeof m.user === 'object' ? m.user.fullName || m.user.email : String(m.user)}
                </td>
                <td className="px-4 py-2 capitalize">{String(m.schoolRole || '').replace(/_/g, ' ')}</td>
                <td className="px-4 py-2">{m.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
