'use client'

import { useEffect, useState } from 'react'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'
import { IDSTUDIO_ROLES } from '@/lib/idstudio/permissions/rbac'
import SignaturePad from '@/components/idstudio/SignaturePad'
import { parseCustomFieldDefs, slugFieldKey, type CustomFieldDef } from '@/lib/idstudio/customFields'

export default function Settings() {
  const [tab, setTab] = useState<'organization' | 'fields' | 'signatures' | 'users' | 'departments'>('organization')
  const [org, setOrg] = useState({ name: '', email: '', phone: '', website: '', address: '', authorizedOfficerName: '', authorizedSignatureUrl: '' })
  const [fields, setFields] = useState<CustomFieldDef[]>([])
  const [draft, setDraft] = useState({ label: '', type: 'text' as CustomFieldDef['type'] })
  const [members, setMembers] = useState<Array<{ id: string | number; role: string; user?: { email?: string; fullName?: string } | string }>>([])
  const [departments, setDepartments] = useState<Array<{ id: string | number; name: string }>>([])
  const [invite, setInvite] = useState({ email: '', fullName: '', role: 'HR_MANAGER' })
  const [deptName, setDeptName] = useState('')
  const [status, setStatus] = useState('')
  const [tempPassword, setTempPassword] = useState('')

  const load = async () => {
    const me = await idstudioFetch<{ organization: Record<string, unknown> | null }>('/api/idstudio/v1/me')
    if (me.organization) {
      setOrg({
        name: String(me.organization.name || ''),
        email: String(me.organization.email || ''),
        phone: String(me.organization.phone || ''),
        website: String(me.organization.website || ''),
        address: String(me.organization.address || ''),
        authorizedOfficerName: String(me.organization.authorizedOfficerName || ''),
        authorizedSignatureUrl: String(me.organization.authorizedSignatureUrl || ''),
      })
      setFields(parseCustomFieldDefs(me.organization.customFieldDefs))
    }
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
      <div className="flex flex-wrap gap-2">
        {([
          ['organization', 'organization'],
          ['fields', 'custom fields'],
          ['signatures', 'signatures'],
          ['users', 'users'],
          ['departments', 'departments'],
        ] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`px-3 py-1.5 rounded-xl text-sm ${tab === id ? 'bg-[#1A2BC2] text-white' : 'border'}`}>{label}</button>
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

      {tab === 'fields' ? (
        <div className="bg-white border rounded-2xl p-5 space-y-3 max-w-xl">
          <p className="text-sm text-[#6B7080]">Add fields that belong on this organization’s cards, such as blood group, faculty, or staff grade.</p>
          <div className="flex gap-2">
            <input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} placeholder="Field label" className="flex-1 border rounded-xl px-3 py-2 text-sm" />
            <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as CustomFieldDef['type'] })} className="border rounded-xl px-3 py-2 text-sm">
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="date">Date</option>
            </select>
            <button
              onClick={() => {
                const key = slugFieldKey(draft.label)
                if (!key) return
                setFields((prev) => [...prev.filter((f) => f.key !== key), { key, label: draft.label.trim(), type: draft.type }])
                setDraft({ label: '', type: 'text' })
              }}
              className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm"
            >
              Add
            </button>
          </div>
          {fields.map((field) => (
            <div key={field.key} className="flex items-center justify-between border-t pt-2 text-sm">
              <span>{field.label} <span className="text-[#9CA3B0]">({field.key})</span></span>
              <button className="text-red-600 text-xs" onClick={() => setFields((prev) => prev.filter((f) => f.key !== field.key))}>Remove</button>
            </div>
          ))}
          <button
            onClick={async () => {
              await idstudioFetch('/api/idstudio/v1/organizations', { method: 'PATCH', body: JSON.stringify({ customFieldDefs: fields }) })
              setStatus('Custom fields saved')
            }}
            className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm"
          >
            Save fields
          </button>
        </div>
      ) : null}

      {tab === 'signatures' ? (
        <div className="bg-white border rounded-2xl p-5 space-y-3 max-w-xl">
          <input
            value={org.authorizedOfficerName}
            onChange={(e) => setOrg({ ...org, authorizedOfficerName: e.target.value })}
            placeholder="Authorised officer name"
            className="w-full border rounded-xl px-3 py-2 text-sm"
          />
          <button
            onClick={async () => {
              await idstudioFetch('/api/idstudio/v1/organizations', { method: 'PATCH', body: JSON.stringify({ authorizedOfficerName: org.authorizedOfficerName }) })
              setStatus('Authorised officer saved')
            }}
            className="px-4 py-2 border rounded-xl text-sm"
          >
            Save officer name
          </button>
          <SignaturePad
            label="Authorised officer signature"
            valueUrl={org.authorizedSignatureUrl}
            onSave={async ({ file, dataUrl }) => {
              if (file) {
                const fd = new FormData()
                fd.append('file', file)
                const res = await idstudioFetch<{ url: string }>('/api/idstudio/v1/organizations/signature', { method: 'POST', body: fd })
                setOrg((prev) => ({ ...prev, authorizedSignatureUrl: res.url }))
              } else if (dataUrl) {
                const res = await idstudioFetch<{ url: string }>('/api/idstudio/v1/organizations/signature', { method: 'POST', body: JSON.stringify({ dataUrl }) })
                setOrg((prev) => ({ ...prev, authorizedSignatureUrl: res.url }))
              }
              setStatus('Authorised signature saved')
            }}
          />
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
