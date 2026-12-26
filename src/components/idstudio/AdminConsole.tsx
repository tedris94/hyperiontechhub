'use client'

import { useEffect, useState } from 'react'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'
import { useIdStudioSession } from './useIdStudioSession'

export default function AdminConsole({ onExit }: { onExit: () => void }) {
  const { session, loading } = useIdStudioSession({ redirect: false })
  const [orgs, setOrgs] = useState<Array<{ id: string | number; name: string; slug?: string; status?: string }>>([])
  const [plans, setPlans] = useState<Array<{ key: string; name: string }>>([])
  const [form, setForm] = useState({ name: '', ownerEmail: '', ownerName: '', planKey: 'starter' })
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!session?.isPlatformAdmin) return
    idstudioFetch<{ organizations: typeof orgs; plans: typeof plans }>('/api/idstudio/v1/admin/organizations')
      .then((res) => {
        setOrgs(res.organizations || [])
        setPlans(res.plans || [])
      })
      .catch((e) => setMessage(apiErrorMessage(e)))
  }, [session])

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading…</div>
  if (!session?.isPlatformAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <p>Platform admin access required.</p>
          <button onClick={onExit} className="text-[#1A2BC2] text-sm">Back</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0D0D52] text-white p-6 space-y-6">
      <div className="flex justify-between">
        <h1 className="font-display font-bold text-xl">ID Studio Admin</h1>
        <button onClick={onExit} className="text-sm text-white/60">Exit</button>
      </div>
      {message ? <p className="text-sm text-[#A5B4FC]">{message}</p> : null}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5 grid md:grid-cols-4 gap-2">
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Organization" className="px-3 py-2 rounded-xl text-sm text-[#1B1C1E]" />
        <input value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} placeholder="Owner name" className="px-3 py-2 rounded-xl text-sm text-[#1B1C1E]" />
        <input value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} placeholder="Owner email" className="px-3 py-2 rounded-xl text-sm text-[#1B1C1E]" />
        <select value={form.planKey} onChange={(e) => setForm({ ...form, planKey: e.target.value })} className="px-3 py-2 rounded-xl text-sm text-[#1B1C1E]">
          {plans.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
        </select>
        <button
          onClick={async () => {
            const res = await idstudioFetch<{ temporaryPassword?: string; organization: { name: string } }>('/api/idstudio/v1/admin/organizations', {
              method: 'POST',
              body: JSON.stringify(form),
            })
            setMessage(`Created ${res.organization.name}${res.temporaryPassword ? ` · temp password ${res.temporaryPassword}` : ''}`)
            const list = await idstudioFetch<{ organizations: typeof orgs }>('/api/idstudio/v1/admin/organizations')
            setOrgs(list.organizations || [])
          }}
          className="px-4 py-2 bg-[#1A2BC2] rounded-xl text-sm"
        >
          Provision organization
        </button>
      </div>
      <div className="space-y-2">
        {orgs.map((org) => (
          <div key={String(org.id)} className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 flex justify-between text-sm">
            <span>{org.name}</span>
            <span className="text-white/40">{org.slug} · {org.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
