'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'

interface TemplateDoc {
  id: string | number
  name: string
  scope: string
  cardType?: string
  primaryColor?: string
  secondaryColor?: string
}

export default function Templates({ onNavigate }: { onNavigate?: (page: string) => void }) {
  const router = useRouter()
  const [docs, setDocs] = useState<TemplateDoc[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    try {
      const res = await idstudioFetch<{ docs: TemplateDoc[] }>('/api/idstudio/v1/templates')
      setDocs(res.docs || [])
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const openDesigner = (id: string | number) => {
    router.push(`/idstudio/app/designer?template=${id}`)
  }

  const useTemplate = async (tmpl: TemplateDoc) => {
    setBusy(true)
    try {
      if (tmpl.scope === 'SYSTEM') {
        const created = await idstudioFetch<{ doc: TemplateDoc }>('/api/idstudio/v1/templates', {
          method: 'POST',
          body: JSON.stringify({ name: `${tmpl.name} copy`, duplicatedFromId: String(tmpl.id), cardType: tmpl.cardType }),
        })
        openDesigner(created.doc.id)
      } else {
        openDesigner(tmpl.id)
      }
    } catch (e) {
      setError(apiErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const createCustom = async () => {
    setBusy(true)
    try {
      const created = await idstudioFetch<{ doc: TemplateDoc }>('/api/idstudio/v1/templates', {
        method: 'POST',
        body: JSON.stringify({ name: 'Custom template' }),
      })
      openDesigner(created.doc.id)
    } catch (e) {
      setError(apiErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl">Templates</h2>
          <p className="text-sm text-[#9CA3B0]">System templates are cloned into your workspace before editing.</p>
        </div>
        <button disabled={busy} onClick={() => void createCustom()} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm font-semibold">Create Custom Template</button>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {docs.map((tmpl) => (
          <div key={String(tmpl.id)} className="bg-white border border-[#E2E6F0] rounded-2xl overflow-hidden">
            <div className="h-36 flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${tmpl.primaryColor || '#1A2BC2'}, ${tmpl.secondaryColor || '#0D0D52'})` }}>
              <div className="w-16 h-24 rounded-lg bg-white/20 border border-white/30" />
            </div>
            <div className="p-4 space-y-3">
              <div>
                <div className="font-semibold text-sm">{tmpl.name}</div>
                <div className="text-xs text-[#9CA3B0]">{tmpl.scope} · {tmpl.cardType || 'EMPLOYEE'}</div>
              </div>
              <div className="flex gap-2">
                <button disabled={busy} onClick={() => void useTemplate(tmpl)} className="flex-1 py-2 bg-[#1A2BC2] text-white rounded-xl text-xs font-semibold">
                  {tmpl.scope === 'SYSTEM' ? 'Use Template' : 'Edit'}
                </button>
                {tmpl.scope !== 'SYSTEM' ? (
                  <button onClick={() => openDesigner(tmpl.id)} className="px-3 py-2 border rounded-xl text-xs">Open</button>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>
      {docs.length === 0 ? <p className="text-sm text-[#9CA3B0]">No templates yet. Create one or run the ID Studio seed.</p> : null}
      <button className="hidden" onClick={() => onNavigate?.('designer')} />
    </div>
  )
}
