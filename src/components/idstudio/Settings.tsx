'use client'

import { useEffect, useState } from 'react'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'
import { IDSTUDIO_ROLES } from '@/lib/idstudio/permissions/rbac'

export default function Settings() {
  const [tab, setTab] = useState<'organization' | 'users' | 'departments'>('organization')
  const [org, setOrg] = useState({ name: '', email: '', phone: '', website: '', address: '' })
  const [members, setMembers] = useState<Array<{ id: string | number; role: string; user?: { email?: string; fullName?: string } | string }>>([])
  const [departments, setDepartments] = useState<Array<{ id: string | number; name: string }>>([])
  const [invite, setInvite] = useState({ email: '', fullName: '', role: 'HR_MANAGER' })
  const [deptName, setDeptName] = useState('')
  const [status, setStatus] = useState('')
  const [tempPassword, setTempPassword] = useState('')

  const load = async () => {
    const me = await idstudioFetch<{ organization: typeof org | null }>('/api/idstudio/v1/me')
    if (me.organization) setOrg({
      name: me.organization.name || '',
      email: (me.organization as { email?: string }).email || '',
      phone: (me.organization as { phone?: string }).phone || '',
      website: (me.organization as { website?: string }).website || '',
      address: (me.organization as { address?: string }).address || '',
    })
    try {
      const m = await idstudioFetch<{ docs: typeof members }>('/api/idstudio/v1/members')
      setMembers(m.docs || [])
    } catch {
      setMembers([])
    }
    const d = await idstudioFetch<{ departments: typeof departments }>('/api/idstudio/v1/departments')
    setDepartments(d.departments || [])
  }

  useEffect(() => {
    load().catch((e) => setStatus(apiErrorMessage(e)))
  }, [])

  return (
    <div className="p-6 space-y-5">
      <h2 className="font-display font-bold text-xl">Settings</h2>
      <div className="flex gap-2">
        {(['organization', 'users', 'departments'] as const).map((id) => (
          <button key={id} onClick={() => setTab(id)} className={`px-3 py-1.5 rounded-xl text-sm ${tab === id ? 'bg-[#1A2BC2] text-white' : 'border'}`}>{id}</button>
        ))}
      </div>
      {status ? <p className="text-sm text-[#1A2BC2]">{status}</p> : null}
      {tempPassword ? <p className="text-sm">Temporary password: <code>{tempPassword}</code></p> : null}

      {tab === 'organization' ? (
        <div className="bg-white border rounded-2xl p-5 space-y-3 max-w-xl">
          {(['name', 'email', 'phone', 'website', 'address'] as const).map((key) => (
            <input key={key} value={org[key]} onChange={(e) => setOrg({ ...org, [key]: e.target.value })} placeholder={key} className="w-full border rounded-xl px-3 py-2 text-sm" />
          ))}
          <button onClick={async () => { await idstudioFetch('/api/idstudio/v1/organizations', { method: 'PATCH', body: JSON.stringify(org) }); setStatus('Organization saved') }} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm">Save</button>
        </div>
      ) : null}

      {tab === 'users' ? (
        <div className="bg-white border rounded-2xl p-5 space-y-4 max-w-2xl">
          <div className="grid md:grid-cols-3 gap-2">
            <input value={invite.fullName} onChange={(e) => setInvite({ ...invite, fullName: e.target.value })} placeholder="Full name" className="border rounded-xl px-3 py-2 text-sm" />
            <input value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} placeholder="Email" className="border rounded-xl px-3 py-2 text-sm" />
            <select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })} className="border rounded-xl px-3 py-2 text-sm">
              {IDSTUDIO_ROLES.filter((r) => r !== 'PLATFORM_ADMIN').map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <button onClick={async () => {
            const res = await idstudioFetch<{ temporaryPassword?: string }>('/api/idstudio/v1/members', { method: 'POST', body: JSON.stringify(invite) })
            setTempPassword(res.temporaryPassword || '')
            setStatus('Member invited')
            await load()
          }} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm">Invite member</button>
          {members.map((m) => (
            <div key={String(m.id)} className="flex justify-between text-sm border-t pt-2">
              <span>{typeof m.user === 'object' ? m.user?.fullName || m.user?.email : m.user}</span>
              <span className="text-[#9CA3B0]">{m.role}</span>
            </div>
          ))}
        </div>
      ) : null}

      {tab === 'departments' ? (
        <div className="bg-white border rounded-2xl p-5 space-y-3 max-w-xl">
          <div className="flex gap-2">
            <input value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Department name" className="flex-1 border rounded-xl px-3 py-2 text-sm" />
            <button onClick={async () => { await idstudioFetch('/api/idstudio/v1/departments', { method: 'POST', body: JSON.stringify({ kind: 'department', name: deptName }) }); setDeptName(''); await load() }} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm">Add</button>
          </div>
          {departments.map((d) => <div key={String(d.id)} className="text-sm border-t pt-2">{d.name}</div>)}
        </div>
      ) : null}
    </div>
  )
}
