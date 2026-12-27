'use client'

import { useEffect, useState } from 'react'
import { apiErrorMessage, idstudioDownload, idstudioFetch } from '@/lib/idstudio/client'

interface CardDoc {
  id: string | number
  cardNumber: string
  status: string
  verificationToken?: string
  employee?: { displayName?: string; employeeNumber?: string } | string | number
  frontAsset?: { url?: string } | string | number | null
  backAsset?: { url?: string } | string | number | null
}

interface EmployeeDoc { id: string | number; displayName: string }
interface TemplateDoc { id: string | number; name: string; scope: string }

export default function GeneratedCards() {
  const [cards, setCards] = useState<CardDoc[]>([])
  const [employees, setEmployees] = useState<EmployeeDoc[]>([])
  const [templates, setTemplates] = useState<TemplateDoc[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<CardDoc | null>(null)
  const [employeeId, setEmployeeId] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [previewSide, setPreviewSide] = useState<'front' | 'back'>('front')

  const load = async () => {
    try {
      const [c, e, t] = await Promise.all([
        idstudioFetch<{ docs: CardDoc[] }>('/api/idstudio/v1/cards?limit=100'),
        idstudioFetch<{ docs: EmployeeDoc[] }>('/api/idstudio/v1/employees?limit=100'),
        idstudioFetch<{ docs: TemplateDoc[] }>('/api/idstudio/v1/templates'),
      ])
      setCards(c.docs || [])
      setEmployees(e.docs || [])
      const orgTemplates = (t.docs || []).filter((x) => x.scope !== 'SYSTEM')
      setTemplates(orgTemplates.length ? orgTemplates : t.docs || [])
      if (!employeeId && e.docs?.[0]) setEmployeeId(String(e.docs[0].id))
      if (!templateId && (orgTemplates[0] || t.docs?.[0])) setTemplateId(String((orgTemplates[0] || t.docs[0]).id))
    } catch (err) {
      setError(apiErrorMessage(err))
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const generate = async (ids: string[]) => {
    if (!templateId || !ids.length) {
      setError('Select a template and at least one employee')
      return
    }
    setBusy(true)
    setError('')
    try {
      await idstudioFetch('/api/idstudio/v1/cards', {
        method: 'POST',
        body: JSON.stringify({ templateId, employeeIds: ids }),
      })
      await load()
    } catch (e) {
      setError(apiErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const empName = (card: CardDoc) =>
    card.employee && typeof card.employee === 'object' ? card.employee.displayName || card.cardNumber : card.cardNumber

  const frontUrl = (card: CardDoc) =>
    card.frontAsset && typeof card.frontAsset === 'object' ? card.frontAsset.url : undefined
  const backUrl = (card: CardDoc) =>
    card.backAsset && typeof card.backAsset === 'object' ? card.backAsset.url : undefined
  const sideUrl = (card: CardDoc, side: 'front' | 'back') => (side === 'back' ? backUrl(card) : frontUrl(card))

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl">Generated Cards</h2>
          <p className="text-sm text-[#9CA3B0]">{cards.length} cards in this workspace</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className="px-3 py-2 border rounded-xl text-sm">
            {employees.map((e) => <option key={String(e.id)} value={String(e.id)}>{e.displayName}</option>)}
          </select>
          <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="px-3 py-2 border rounded-xl text-sm">
            {templates.map((t) => <option key={String(t.id)} value={String(t.id)}>{t.name}</option>)}
          </select>
          <button disabled={busy} onClick={() => void generate([employeeId])} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm font-semibold">Generate Card</button>
          <button disabled={busy} onClick={() => void generate(employees.map((e) => String(e.id)))} className="px-4 py-2 border rounded-xl text-sm">Bulk Generate</button>
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {busy ? <p className="text-sm text-[#1A2BC2]">Generating and rendering cards…</p> : null}
      <div className="flex gap-2">
        <button disabled={!selected.length} onClick={() => void idstudioDownload('/api/idstudio/v1/cards/export', 'id-cards.zip', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cardIds: selected, format: 'zip' }) })} className="px-3 py-2 border rounded-xl text-xs">Download ZIP</button>
        <button disabled={!selected.length} onClick={() => void idstudioDownload('/api/idstudio/v1/cards/export', 'id-cards-sheet.pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cardIds: selected, format: 'sheet' }) })} className="px-3 py-2 border rounded-xl text-xs">Print sheet</button>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div key={String(card.id)} className="bg-white border border-[#E2E6F0] rounded-2xl p-4 space-y-3">
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={selected.includes(String(card.id))} onChange={(e) => setSelected((prev) => e.target.checked ? [...prev, String(card.id)] : prev.filter((id) => id !== String(card.id)))} />
              Select
            </label>
            <div className="grid grid-cols-2 gap-2">
              {frontUrl(card) ? <img src={frontUrl(card)} alt="Front" className="w-full rounded-xl border" /> : <div className="h-40 bg-[#F8F9FC] rounded-xl" />}
              {backUrl(card) ? <img src={backUrl(card)} alt="Back" className="w-full rounded-xl border" /> : <div className="h-40 bg-[#F8F9FC] rounded-xl flex items-center justify-center text-[10px] text-[#9CA3B0]">No back yet</div>}
            </div>
            <div className="font-semibold text-sm">{empName(card)}</div>
            <div className="text-xs text-[#9CA3B0] font-mono">{card.cardNumber} · {card.status}</div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => { setPreview(card); setPreviewSide('front') }} className="text-xs text-[#1A2BC2]">Preview</button>
              <button onClick={() => void idstudioDownload(`/api/idstudio/v1/cards/${card.id}/download?format=png&side=front`, `${card.cardNumber}-front.png`)} className="text-xs">PNG front</button>
              <button onClick={() => void idstudioDownload(`/api/idstudio/v1/cards/${card.id}/download?format=png&side=back`, `${card.cardNumber}-back.png`)} className="text-xs">PNG back</button>
              <button onClick={() => void idstudioDownload(`/api/idstudio/v1/cards/${card.id}/download?format=pdf`, `${card.cardNumber}.pdf`)} className="text-xs">PDF</button>
              {card.verificationToken ? <a className="text-xs" href={`/idstudio/verify/${card.verificationToken}`} target="_blank">Verify</a> : null}
              <button onClick={async () => { await idstudioFetch(`/api/idstudio/v1/cards/${card.id}`, { method: 'POST', body: JSON.stringify({ action: 'revoke' }) }); await load() }} className="text-xs text-red-600">Revoke</button>
            </div>
          </div>
        ))}
      </div>
      {cards.length === 0 ? <p className="text-sm text-[#9CA3B0]">No cards yet. Add employees, save a template, then generate.</p> : null}
      {preview ? (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-6" onClick={() => setPreview(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-2 mb-3">
              <button onClick={() => setPreviewSide('front')} className={`px-3 py-1 rounded-lg text-xs ${previewSide === 'front' ? 'bg-[#1A2BC2] text-white' : 'border'}`}>Front</button>
              <button onClick={() => setPreviewSide('back')} className={`px-3 py-1 rounded-lg text-xs ${previewSide === 'back' ? 'bg-[#1A2BC2] text-white' : 'border'}`}>Back</button>
            </div>
            {sideUrl(preview, previewSide) ? <img src={sideUrl(preview, previewSide)} alt="" className="w-full rounded-xl" /> : <p className="text-sm text-[#9CA3B0]">This side has not been rendered yet. Generate the card again.</p>}
            <button onClick={() => setPreview(null)} className="mt-4 text-sm">Close</button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
