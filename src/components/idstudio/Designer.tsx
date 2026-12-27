'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { DesignDocument, DesignElement } from '@/lib/idstudio/schemas'
import { DYNAMIC_FIELDS } from '@/lib/idstudio/schemas'
import { CARD_FONTS, CARD_H, CARD_W, STARTER_BACK, STARTER_DESIGN, ensureCompleteDesign, isRtlFont } from '@/lib/idstudio/designs'
import { resolveImageSource, resolveText, type CardBindContext } from '@/lib/idstudio/bindings'
import { flattenCustomFields, parseCustomFieldDefs, type CustomFieldDef } from '@/lib/idstudio/customFields'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'

interface TemplateDoc { id: string | number; name: string; scope: string }
interface EmployeeDoc {
  id: string | number
  displayName: string
  employeeNumber: string
  jobTitle?: string
  email?: string
  phone?: string
  photoUrl?: string
  address?: string
  emergencyContact?: string
  holderSignatureUrl?: string
  customFields?: Record<string, string>
  department?: { name?: string } | string | number | null
}

function cloneDesign(design: DesignDocument): DesignDocument {
  return JSON.parse(JSON.stringify(design)) as DesignDocument
}

export default function Designer({ onExit }: { onExit?: () => void }) {
  const router = useRouter()
  const params = useSearchParams()
  const templateParam = params.get('template')
  const [templateId, setTemplateId] = useState<string | null>(templateParam)
  const [templateName, setTemplateName] = useState('Untitled template')
  const [templates, setTemplates] = useState<TemplateDoc[]>([])
  const [employees, setEmployees] = useState<EmployeeDoc[]>([])
  const [employeeId, setEmployeeId] = useState('')
  const [orgName, setOrgName] = useState('Organization')
  const [logoUrl, setLogoUrl] = useState('')
  const [officerSignatureUrl, setOfficerSignatureUrl] = useState('')
  const [officerName, setOfficerName] = useState('')
  const [customDefs, setCustomDefs] = useState<CustomFieldDef[]>([])
  const [side, setSide] = useState<'front' | 'back'>('front')
  const [frontElements, setFrontElements] = useState<DesignElement[]>(STARTER_DESIGN.front)
  const [backElements, setBackElements] = useState<DesignElement[]>(STARTER_DESIGN.back)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [zoom, setZoom] = useState(100)
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [systemLocked, setSystemLocked] = useState(false)
  const [inspirePrompt, setInspirePrompt] = useState('')
  const [inspireFile, setInspireFile] = useState<File | null>(null)
  const [inspiring, setInspiring] = useState(false)
  const canvasRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ id: string; dx: number; dy: number; resize?: boolean } | null>(null)

  const elements = side === 'front' ? frontElements : backElements
  const setElements = side === 'front' ? setFrontElements : setBackElements
  const selected = elements.find((e) => e.id === selectedId) || null
  const employee = employees.find((e) => String(e.id) === employeeId) || employees[0]

  const bind: CardBindContext = useMemo(() => ({
    employee: {
      name: employee?.displayName || 'Employee Name',
      id: employee?.employeeNumber || 'EMP-000',
      jobTitle: employee?.jobTitle || 'Job title',
      department: employee?.department && typeof employee.department === 'object' ? employee.department.name || '' : '',
      email: employee?.email || '',
      phone: employee?.phone || '',
      address: employee?.address || '',
      emergencyContact: employee?.emergencyContact || '',
      photoUrl: employee?.photoUrl || '',
      signatureUrl: employee?.holderSignatureUrl || '',
      custom: flattenCustomFields(employee?.customFields),
    },
    org: { name: orgName, address: '', phone: '', email: '', website: '', logoUrl, authorizedSignatureUrl: officerSignatureUrl, authorizedOfficerName: officerName },
    card: { number: 'PREVIEW', issued: 'Issued', expiry: 'Expiry', verifyUrl: typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname.startsWith('/idstudio') ? '/idstudio' : ''}/verify/preview` : '/verify/preview' },
  }), [employee, orgName, logoUrl, officerSignatureUrl, officerName])

  const loadTemplate = useCallback(async (id: string) => {
    const res = await idstudioFetch<{ template: TemplateDoc & { scope: string }; version: { design?: DesignDocument } | null }>(`/api/idstudio/v1/templates/${id}`)
    const design = ensureCompleteDesign(res.version?.design && Array.isArray(res.version.design.front) ? res.version.design : STARTER_DESIGN)
    setTemplateId(String(res.template.id))
    setTemplateName(res.template.name)
    setSystemLocked(res.template.scope === 'SYSTEM')
    setFrontElements(cloneDesign(design).front)
    setBackElements(cloneDesign(design).back)
  }, [])

  useEffect(() => {
    Promise.all([
      idstudioFetch<{ docs: TemplateDoc[] }>('/api/idstudio/v1/templates'),
      idstudioFetch<{ docs: EmployeeDoc[] }>('/api/idstudio/v1/employees?limit=100'),
      idstudioFetch<{ organization: { name?: string; authorizedSignatureUrl?: string; authorizedOfficerName?: string; customFieldDefs?: unknown } | null }>('/api/idstudio/v1/me'),
      idstudioFetch<{ doc: { logoUrl?: string } | null }>('/api/idstudio/v1/brand'),
    ]).then(async ([t, e, me, brand]) => {
      setTemplates(t.docs || [])
      setEmployees(e.docs || [])
      if (e.docs?.[0]) setEmployeeId(String(e.docs[0].id))
      if (me.organization?.name) setOrgName(me.organization.name)
      if (me.organization?.authorizedSignatureUrl) setOfficerSignatureUrl(me.organization.authorizedSignatureUrl)
      if (me.organization?.authorizedOfficerName) setOfficerName(me.organization.authorizedOfficerName)
      setCustomDefs(parseCustomFieldDefs(me.organization?.customFieldDefs))
      if (brand.doc?.logoUrl) setLogoUrl(brand.doc.logoUrl)
      const startId = templateParam || t.docs?.find((x) => x.scope !== 'SYSTEM')?.id || t.docs?.[0]?.id
      if (startId) await loadTemplate(String(startId))
    }).catch((err) => setStatus(apiErrorMessage(err)))
  }, [loadTemplate, templateParam])

  const updateSelected = (updates: Partial<DesignElement>) => {
    if (!selectedId) return
    setElements((prev) => prev.map((el) => (el.id === selectedId ? { ...el, ...updates } : el)))
  }

  const addElement = (partial: Partial<DesignElement> & { type: DesignElement['type'] }) => {
    const el: DesignElement = {
      id: `el-${Date.now()}`,
      x: 40,
      y: 80,
      width: 120,
      height: 24,
      rotation: 0,
      opacity: 1,
      visible: true,
      zIndex: elements.length + 1,
      ...partial,
    }
    setElements((prev) => [...prev, el])
    setSelectedId(el.id)
  }

  const onPointerDown = (e: React.PointerEvent, id: string, resize = false) => {
    e.stopPropagation()
    const el = elements.find((x) => x.id === id)
    if (!el || el.locked) return
    setSelectedId(id)
    const rect = canvasRef.current!.getBoundingClientRect()
    const scale = zoom / 100
    dragRef.current = {
      id,
      resize,
      dx: (e.clientX - rect.left) / scale - (resize ? el.width : el.x),
      dy: (e.clientY - rect.top) / scale - (resize ? el.height : el.y),
    }
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const scale = zoom / 100
    const x = (e.clientX - rect.left) / scale
    const y = (e.clientY - rect.top) / scale
    setElements((prev) => prev.map((el) => {
      if (el.id !== drag.id) return el
      if (drag.resize) return { ...el, width: Math.max(12, Math.round(x - drag.dx)), height: Math.max(12, Math.round(y - drag.dy)) }
      return { ...el, x: Math.max(0, Math.round(x - drag.dx)), y: Math.max(0, Math.round(y - drag.dy)) }
    }))
  }

  const inspire = async () => {
    setInspiring(true)
    setStatus('')
    try {
      const fd = new FormData()
      if (inspirePrompt.trim()) fd.append('prompt', inspirePrompt.trim())
      if (inspireFile) fd.append('image', inspireFile)
      const res = await fetch('/api/idstudio/v1/designs/inspire', { method: 'POST', credentials: 'include', body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error?.message || 'Could not generate a design from that inspiration')
      const design = ensureCompleteDesign(data.design)
      setFrontElements(cloneDesign(design).front)
      setBackElements(cloneDesign(design).back)
      setSelectedId(null)
      setStatus('Inspiration applied to the canvas. Review both sides, then save.')
    } catch (e) {
      setStatus(apiErrorMessage(e))
    } finally {
      setInspiring(false)
    }
  }

  const save = async () => {
    setSaving(true)
    setStatus('')
    try {
      let id = templateId
      if (!id || systemLocked) {
        const created = await idstudioFetch<{ doc: TemplateDoc }>('/api/idstudio/v1/templates', {
          method: 'POST',
          body: JSON.stringify({
            name: systemLocked ? `${templateName} copy` : templateName,
            duplicatedFromId: systemLocked ? templateId : undefined,
            design: { version: 1, canvas: { width: CARD_W, height: CARD_H, unit: 'px' }, front: frontElements, back: backElements },
          }),
        })
        id = String(created.doc.id)
        setTemplateId(id)
        setSystemLocked(false)
        router.replace(`/idstudio/app/designer?template=${id}`)
      } else {
        await idstudioFetch(`/api/idstudio/v1/templates/${id}`, {
          method: 'POST',
          body: JSON.stringify({
            design: { version: 1, canvas: { width: CARD_W, height: CARD_H, unit: 'px' }, front: frontElements, back: backElements },
          }),
        })
      }
      setStatus('Saved')
    } catch (e) {
      setStatus(apiErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const scale = zoom / 100

  return (
    <div className="h-full flex flex-col bg-[#F1F3F9]">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-white border-b border-[#E2E6F0] shrink-0">
        <button onClick={() => (onExit ? onExit() : router.push('/idstudio/app/templates'))} className="text-xs text-[#6B7080]">← Templates</button>
        <select value={templateId || ''} onChange={(e) => void loadTemplate(e.target.value)} className="text-xs px-2 py-1.5 border rounded-lg max-w-44">
          {templates.map((t) => <option key={String(t.id)} value={String(t.id)}>{t.name}</option>)}
        </select>
        <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className="text-xs px-2 py-1.5 border rounded-lg max-w-44">
          {employees.map((emp) => <option key={String(emp.id)} value={String(emp.id)}>{emp.displayName}</option>)}
        </select>
        <div className="flex bg-[#F1F3F9] rounded-lg p-0.5 ml-2">
          {(['front', 'back'] as const).map((s) => (
            <button key={s} onClick={() => { setSide(s); setSelectedId(null) }} className={`px-3 py-1 rounded-md text-xs capitalize ${side === s ? 'bg-white text-[#1A2BC2] shadow-sm' : 'text-[#9CA3B0]'}`}>{s}</button>
          ))}
        </div>
        <div className="flex-1" />
        {status ? <span className="text-xs text-[#6B7080]">{status}</span> : null}
        {systemLocked ? <span className="text-xs text-amber-600">System template — save creates a copy</span> : null}
        <button disabled={saving} onClick={() => void save()} className="px-3 py-1.5 bg-[#1A2BC2] text-white rounded-lg text-xs font-semibold">{saving ? 'Saving…' : 'Save'}</button>
        <button onClick={() => router.push('/idstudio/app/cards')} className="px-3 py-1.5 bg-[#10B981] text-white rounded-lg text-xs font-semibold">Generate cards</button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-60 bg-white border-r overflow-y-auto p-3 space-y-3">
          <p className="text-[10px] font-semibold text-[#9CA3B0] uppercase">Add</p>
          <button onClick={() => addElement({ type: 'text', content: 'Text', color: '#fff', fontSize: 12 })} className="w-full text-left px-2 py-2 bg-[#F8F9FC] rounded-lg text-xs">Text</button>
          <button onClick={() => addElement({ type: 'shape', width: 80, height: 40, bgColor: '#4F6AFF' })} className="w-full text-left px-2 py-2 bg-[#F8F9FC] rounded-lg text-xs">Shape</button>
          <button onClick={() => addElement({ type: 'photo', width: 80, height: 80, binding: 'employee.photo' })} className="w-full text-left px-2 py-2 bg-[#F8F9FC] rounded-lg text-xs">Photo</button>
          <button onClick={() => addElement({ type: 'logo', width: 40, height: 40 })} className="w-full text-left px-2 py-2 bg-[#F8F9FC] rounded-lg text-xs">Logo</button>
          <button onClick={() => addElement({ type: 'qr', width: 56, height: 56, binding: 'card.verify_url' })} className="w-full text-left px-2 py-2 bg-[#F8F9FC] rounded-lg text-xs">QR code</button>
          <button onClick={() => addElement({ type: 'barcode', width: 160, height: 36, binding: 'employee.id', content: '{{employee.id}}' })} className="w-full text-left px-2 py-2 bg-[#F8F9FC] rounded-lg text-xs">Barcode</button>
          <button onClick={() => addElement({ type: 'text', content: 'بطاقة الهوية', fontFamily: 'Noto Naskh Arabic', direction: 'rtl', align: 'right', color: side === 'front' ? '#fff' : '#0D0D52', fontSize: 12, width: 180 })} className="w-full text-left px-2 py-2 bg-[#F8F9FC] rounded-lg text-xs">Arabic text</button>
          <button onClick={() => { setSide('back'); setBackElements(JSON.parse(JSON.stringify(STARTER_BACK))); setSelectedId(null); setStatus('Nigerian government reverse applied') }} className="w-full text-left px-2 py-2 bg-[#EEF8F1] rounded-lg text-xs text-[#047857]">Apply Nigerian back</button>
          <p className="text-[10px] font-semibold text-[#9CA3B0] uppercase pt-2">Inspire with Gemini</p>
          <textarea value={inspirePrompt} onChange={(e) => setInspirePrompt(e.target.value)} placeholder="Describe the card, or upload a reference image" className="w-full border rounded-lg p-2 text-xs h-16" />
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setInspireFile(e.target.files?.[0] || null)} className="text-[10px]" />
          <button disabled={inspiring} onClick={() => void inspire()} className="w-full px-2 py-2 bg-[#1A2BC2] text-white rounded-lg text-xs font-semibold">{inspiring ? 'Generating…' : 'Generate on canvas'}</button>
          <p className="text-[10px] font-semibold text-[#9CA3B0] uppercase pt-2">Dynamic fields</p>
          {DYNAMIC_FIELDS.map((field) => (
            <button key={field.binding} onClick={() => addElement(field.binding.includes('signature') ? { type: 'image', binding: field.binding, width: 110, height: 28 } : { type: 'text', content: `{{${field.binding}}}`, binding: field.binding, color: '#fff', fontSize: 11, width: 180 })} className="w-full text-left px-2 py-1.5 bg-[#F8F9FC] rounded-lg text-[10px] font-mono text-[#6366F1]">
              {field.label}
            </button>
          ))}
          {customDefs.map((field) => (
            <button key={field.key} onClick={() => addElement({ type: 'text', content: `{{employee.custom.${field.key}}}`, binding: `employee.custom.${field.key}`, color: '#fff', fontSize: 11, width: 180 })} className="w-full text-left px-2 py-1.5 bg-[#F8F9FC] rounded-lg text-[10px] font-mono text-[#6366F1]">
              {field.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-auto flex items-center justify-center p-8 bg-[#E8EBF2]" onPointerMove={onPointerMove} onPointerUp={() => { dragRef.current = null }} onClick={() => setSelectedId(null)}>
          <div style={{ transform: `scale(${scale})`, transformOrigin: 'center center' }}>
            <div
              ref={canvasRef}
              style={{ width: CARD_W, height: CARD_H, position: 'relative', overflow: 'hidden', borderRadius: 12, boxShadow: '0 20px 60px rgba(0,0,0,0.3)', background: '#fff' }}
              onClick={(e) => e.stopPropagation()}
            >
              {[...elements].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)).map((el) => {
                if (el.visible === false) return null
                const selectedEl = selectedId === el.id
                const style: React.CSSProperties = {
                  position: 'absolute', left: el.x, top: el.y, width: el.width, height: el.height,
                  transform: `rotate(${el.rotation || 0}deg)`, opacity: el.opacity ?? 1, zIndex: el.zIndex,
                  outline: selectedEl ? '2px solid #1A2BC2' : 'none', cursor: el.locked ? 'default' : 'move',
                }
                return (
                  <div key={el.id} style={style} onPointerDown={(e) => onPointerDown(e, el.id)}>
                    {el.type === 'shape' ? <div style={{ width: '100%', height: '100%', background: el.bgColor, borderRadius: el.borderRadius }} /> : null}
                    {el.type === 'text' ? <div style={{ width: '100%', height: '100%', color: el.color, fontSize: el.fontSize, fontWeight: el.fontWeight as number, fontFamily: `'${el.fontFamily || 'Inter'}', 'Noto Naskh Arabic', sans-serif`, direction: el.direction === 'rtl' || isRtlFont(el.fontFamily) ? 'rtl' : 'ltr', textAlign: (el.align as 'left') || 'left', display: 'flex', alignItems: 'center', justifyContent: el.align === 'center' ? 'center' : el.align === 'right' || el.direction === 'rtl' ? 'flex-end' : 'flex-start' }}>{resolveText(el.content, el.binding, bind, el.placeholder)}</div> : null}
                    {el.type === 'barcode' ? <div style={{ width: '100%', height: '100%', background: 'repeating-linear-gradient(90deg,#111 0 2px,#fff 2px 4px,#111 4px 5px,#fff 5px 8px)', border: '1px solid #E2E6F0' }} /> : null}
                    {el.type === 'photo' ? (bind.employee.photoUrl ? <img src={bind.employee.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: el.borderRadius }} /> : <div style={{ width: '100%', height: '100%', background: '#E2E6F0', borderRadius: el.borderRadius }} />) : null}
                    {el.type === 'image' ? (resolveImageSource(el.binding, el.content, bind) ? <img src={resolveImageSource(el.binding, el.content, bind)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <div style={{ width: '100%', height: '100%', borderBottom: '1px solid #C8CEDF' }} />) : null}
                    {el.type === 'logo' ? (logoUrl ? <img src={logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <div style={{ width: '100%', height: '100%', background: '#fff', borderRadius: 8 }} />) : null}
                    {el.type === 'qr' ? <img src={`/api/idstudio/v1/qr?value=${encodeURIComponent(bind.card.verifyUrl)}`} alt="QR" style={{ width: '100%', height: '100%' }} /> : null}
                    {selectedEl && !el.locked ? <div onPointerDown={(e) => onPointerDown(e, el.id, true)} style={{ position: 'absolute', right: -5, bottom: -5, width: 10, height: 10, background: '#1A2BC2', borderRadius: 99, cursor: 'nwse-resize' }} /> : null}
                  </div>
                )
              })}
            </div>
          </div>
          <div className="absolute bottom-4 flex gap-1 bg-white rounded-xl border px-2 py-1">
            {[75, 100, 125].map((z) => <button key={z} onClick={() => setZoom(z)} className={`px-2 text-xs ${zoom === z ? 'text-[#1A2BC2] font-semibold' : 'text-[#9CA3B0]'}`}>{z}%</button>)}
          </div>
        </div>

        <div className="w-64 bg-white border-l overflow-y-auto p-3 space-y-3">
          {selected ? (
            <>
              <p className="text-xs font-semibold capitalize">{selected.type}</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(['x', 'y', 'width', 'height'] as const).map((k) => (
                  <label key={k}>{k}<input type="number" value={Math.round(selected[k])} onChange={(e) => updateSelected({ [k]: Number(e.target.value) })} className="w-full border rounded px-1 py-1" /></label>
                ))}
              </div>
              {selected.type === 'text' ? <textarea value={selected.content || ''} onChange={(e) => updateSelected({ content: e.target.value })} className="w-full border rounded p-2 text-xs h-20" dir={selected.direction === 'rtl' || isRtlFont(selected.fontFamily) ? 'rtl' : 'ltr'} /> : null}
              {selected.type === 'text' ? (
                <select value={selected.fontFamily || 'Inter'} onChange={(e) => updateSelected({ fontFamily: e.target.value, direction: isRtlFont(e.target.value) ? 'rtl' : 'ltr', align: isRtlFont(e.target.value) ? 'right' : selected.align })} className="w-full border rounded px-2 py-1 text-xs">
                  {CARD_FONTS.map((font) => <option key={font.id} value={font.id}>{font.label}</option>)}
                </select>
              ) : null}
              {selected.type === 'text' ? (
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={selected.direction === 'rtl' || isRtlFont(selected.fontFamily)} onChange={(e) => updateSelected({ direction: e.target.checked ? 'rtl' : 'ltr', align: e.target.checked ? 'right' : 'left' })} />
                  Right to left
                </label>
              ) : null}
              {selected.type === 'text' ? <input type="color" value={selected.color?.startsWith('#') ? selected.color : '#ffffff'} onChange={(e) => updateSelected({ color: e.target.value })} /> : null}
              {selected.type === 'shape' ? <input type="color" value={selected.bgColor?.startsWith('#') ? selected.bgColor : '#1A2BC2'} onChange={(e) => updateSelected({ bgColor: e.target.value })} /> : null}
              <button onClick={() => { setElements((prev) => prev.filter((el) => el.id !== selected.id)); setSelectedId(null) }} className="text-xs text-red-600">Delete</button>
            </>
          ) : (
            <p className="text-xs text-[#9CA3B0]">Select an element to edit. Preview uses the selected employee.</p>
          )}
        </div>
      </div>
    </div>
  )
}
