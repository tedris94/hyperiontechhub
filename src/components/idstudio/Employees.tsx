'use client'

import { useEffect, useMemo, useState } from 'react'
import { apiErrorMessage, idstudioDownload, idstudioFetch } from '@/lib/idstudio/client'
import SignaturePad from '@/components/idstudio/SignaturePad'
import { parseCustomFieldDefs, type CustomFieldDef } from '@/lib/idstudio/customFields'

type Page = 'dashboard' | 'employees' | 'designer' | 'templates' | 'brandkit' | 'generated' | 'settings' | 'reports'

interface EmployeeDoc {
  id: string | number
  employeeNumber: string
  firstName: string
  lastName: string
  displayName: string
  email?: string
  phone?: string
  jobTitle?: string
  status?: string
  photoUrl?: string
  address?: string
  emergencyContact?: string
  middleName?: string
  holderSignatureUrl?: string
  customFields?: Record<string, string>
  department?: { id: string | number; name: string } | string | number | null
}

interface Dept {
  id: string | number
  name: string
}

const EMPTY_FORM = {
  employeeNumber: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  jobTitle: '',
  middleName: '',
  address: '',
  emergencyContact: '',
  departmentId: '',
}

export default function Employees({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const [docs, setDocs] = useState<EmployeeDoc[]>([])
  const [departments, setDepartments] = useState<Dept[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<EmployeeDoc | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [selected, setSelected] = useState<EmployeeDoc | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [customDefs, setCustomDefs] = useState<CustomFieldDef[]>([])
  const [customValues, setCustomValues] = useState<Record<string, string>>({})
  const [signatureTarget, setSignatureTarget] = useState<EmployeeDoc | null>(null)

  const load = async (query = q) => {
    setLoading(true)
    try {
      const [emps, depts, me] = await Promise.all([
        idstudioFetch<{ docs: EmployeeDoc[] }>(`/api/idstudio/v1/employees?limit=100&q=${encodeURIComponent(query)}`),
        idstudioFetch<{ departments: Dept[] }>('/api/idstudio/v1/departments'),
        idstudioFetch<{ organization: { customFieldDefs?: unknown } | null }>('/api/idstudio/v1/me'),
      ])
      setDocs(emps.docs || [])
      setDepartments(depts.departments || [])
      setCustomDefs(parseCustomFieldDefs(me.organization?.customFieldDefs))
      setError('')
    } catch (e) {
      setError(apiErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load('')
  }, [])

  const deptName = (emp: EmployeeDoc) => {
    if (emp.department && typeof emp.department === 'object') return emp.department.name
    const found = departments.find((d) => String(d.id) === String(emp.department))
    return found?.name || '—'
  }

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setCustomValues({})
    setPhotoFile(null)
    setShowAdd(true)
  }

  const openEdit = (emp: EmployeeDoc) => {
    setEditing(emp)
    setForm({
      employeeNumber: emp.employeeNumber,
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email || '',
      phone: emp.phone || '',
      jobTitle: emp.jobTitle || '',
      middleName: emp.middleName || '',
      address: emp.address || '',
      emergencyContact: emp.emergencyContact || '',
      departmentId: typeof emp.department === 'object' && emp.department ? String(emp.department.id) : String(emp.department || ''),
    })
    setCustomValues(emp.customFields || {})
    setPhotoFile(null)
    setShowAdd(true)
  }

  const save = async () => {
    try {
      const payload = {
        employeeNumber: form.employeeNumber,
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        jobTitle: form.jobTitle,
        middleName: form.middleName,
        address: form.address,
        emergencyContact: form.emergencyContact,
        departmentId: form.departmentId || undefined,
        customFields: customValues,
      }
      const saved = editing
        ? await idstudioFetch<{ doc: EmployeeDoc }>(`/api/idstudio/v1/employees/${editing.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await idstudioFetch<{ doc: EmployeeDoc }>('/api/idstudio/v1/employees', {
            method: 'POST',
            body: JSON.stringify(payload),
          })
      if (photoFile) {
        const fd = new FormData()
        fd.append('file', photoFile)
        await idstudioFetch(`/api/idstudio/v1/employees/${saved.doc.id}/photo`, { method: 'POST', body: fd })
      }
      setShowAdd(false)
      setSignatureTarget(saved.doc)
      await load()
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }

  const archive = async (emp: EmployeeDoc) => {
    if (!confirm(`Archive ${emp.displayName}?`)) return
    await idstudioFetch(`/api/idstudio/v1/employees/${emp.id}`, { method: 'DELETE' })
    setSelected(null)
    await load()
  }

  const importCsv = async () => {
    if (!csvFile) return
    const fd = new FormData()
    fd.append('file', csvFile)
    fd.append(
      'mapping',
      JSON.stringify({
        employeeNumber: 'employeenumber',
        firstName: 'firstname',
        lastName: 'lastname',
        email: 'email',
        phone: 'phone',
        jobTitle: 'jobtitle',
        middleName: 'middlename',
        address: 'address',
        emergencyContact: 'emergencycontact',
      }),
    )
    try {
      await idstudioFetch('/api/idstudio/v1/employees/import', { method: 'POST', body: fd })
      setImportOpen(false)
      setCsvFile(null)
      await load()
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }

  const filtered = useMemo(() => docs, [docs])

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-[#1B1C1E] text-xl">Employees</h2>
          <p className="text-sm text-[#9CA3B0]">{docs.length} people in this workspace</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => void idstudioDownload('/api/idstudio/v1/employees/template', 'idstudio-employee-template.csv')} className="px-4 py-2 border border-[#E2E6F0] rounded-xl text-sm">Export template</button>
          <button onClick={() => setImportOpen(true)} className="px-4 py-2 border border-[#E2E6F0] rounded-xl text-sm">Import CSV</button>
          <button onClick={openCreate} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm font-semibold">Add Employee</button>
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && void load(q)}
        placeholder="Search name, ID, email…"
        className="w-full max-w-md px-3 py-2 border border-[#E2E6F0] rounded-xl text-sm"
      />
      <div className="bg-white border border-[#E2E6F0] rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F8F9FC] text-left text-xs text-[#9CA3B0]">
            <tr>
              {['Employee', 'ID', 'Department', 'Title', 'Status', ''].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="px-4 py-8 text-[#9CA3B0]" colSpan={6}>Loading employees…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td className="px-4 py-8 text-[#9CA3B0]" colSpan={6}>No employees yet. Add staff or import a CSV.</td></tr>
            ) : filtered.map((emp) => (
              <tr key={String(emp.id)} className="border-t border-[#F1F3F9] hover:bg-[#F8F9FC] cursor-pointer" onClick={() => setSelected(emp)}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {emp.photoUrl ? <img src={emp.photoUrl} alt="" className="w-8 h-8 rounded-lg object-cover" /> : <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] text-[#1A2BC2] text-xs font-bold flex items-center justify-center">{emp.displayName.slice(0, 2)}</div>}
                    <div>
                      <div className="font-medium text-[#1B1C1E]">{emp.displayName}</div>
                      <div className="text-xs text-[#9CA3B0]">{emp.email || '—'}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{emp.employeeNumber}</td>
                <td className="px-4 py-3">{deptName(emp)}</td>
                <td className="px-4 py-3">{emp.jobTitle || '—'}</td>
                <td className="px-4 py-3">{emp.status || 'ACTIVE'}</td>
                <td className="px-4 py-3 text-right">
                  <button className="text-xs text-[#1A2BC2]" onClick={(e) => { e.stopPropagation(); openEdit(emp) }}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg space-y-3 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-bold text-lg">{editing ? 'Edit employee' : 'Add employee'}</h3>
            <button type="button" onClick={() => void idstudioDownload('/api/idstudio/v1/employees/template', 'idstudio-employee-template.csv')} className="text-xs text-[#1A2BC2]">Download employee CSV template</button>
            {(['employeeNumber', 'firstName', 'middleName', 'lastName', 'email', 'phone', 'jobTitle', 'address', 'emergencyContact'] as const).map((key) => (
              <input key={key} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={key} dir={/[\u0600-\u06FF]/.test(form[key]) ? 'rtl' : 'ltr'} className="w-full px-3 py-2 border border-[#E2E6F0] rounded-xl text-sm" style={{ fontFamily: /[\u0600-\u06FF]/.test(form[key]) ? "'Noto Naskh Arabic', sans-serif" : undefined }} />
            ))}
            <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="w-full px-3 py-2 border border-[#E2E6F0] rounded-xl text-sm">
              <option value="">No department</option>
              {departments.map((d) => <option key={String(d.id)} value={String(d.id)}>{d.name}</option>)}
            </select>
            {customDefs.map((field) => (
              <input key={field.key} value={customValues[field.key] || ''} onChange={(e) => setCustomValues({ ...customValues, [field.key]: e.target.value })} placeholder={field.label} className="w-full px-3 py-2 border border-[#E2E6F0] rounded-xl text-sm" />
            ))}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} className="text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowAdd(false)} className="px-4 py-2 text-sm">Cancel</button>
              <button onClick={() => void save()} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm font-semibold">Save Employee</button>
            </div>
          </div>
        </div>
      ) : null}

      {importOpen ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setImportOpen(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md space-y-3" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-bold">Import CSV</h3>
            <p className="text-xs text-[#6B7080]">Download the template, fill it, then import. Arabic names are supported.</p>
            <button type="button" onClick={() => void idstudioDownload('/api/idstudio/v1/employees/template', 'idstudio-employee-template.csv')} className="text-xs text-[#1A2BC2]">Export template</button>
            <input type="file" accept=".csv,text/csv" onChange={(e) => setCsvFile(e.target.files?.[0] || null)} />
            <button onClick={() => void importCsv()} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm">Import</button>
          </div>
        </div>
      ) : null}

      {signatureTarget ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setSignatureTarget(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg space-y-3" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-bold text-lg">Holder signature · {signatureTarget.displayName}</h3>
            <SignaturePad
              label="Upload or sign on the canvas"
              valueUrl={signatureTarget.holderSignatureUrl}
              onSave={async ({ file, dataUrl }) => {
                if (file) {
                  const fd = new FormData()
                  fd.append('file', file)
                  const res = await idstudioFetch<{ doc: EmployeeDoc }>(`/api/idstudio/v1/employees/${signatureTarget.id}/signature`, { method: 'POST', body: fd })
                  setSignatureTarget(res.doc)
                } else if (dataUrl) {
                  const res = await idstudioFetch<{ doc: EmployeeDoc }>(`/api/idstudio/v1/employees/${signatureTarget.id}/signature`, { method: 'POST', body: JSON.stringify({ dataUrl }) })
                  setSignatureTarget(res.doc)
                }
                await load()
              }}
            />
            <button onClick={() => setSignatureTarget(null)} className="px-4 py-2 text-sm">Done</button>
          </div>
        </div>
      ) : null}

      {selected ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md bg-white h-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-bold text-xl">{selected.displayName}</h3>
            <p className="text-sm text-[#6B7080]">{selected.jobTitle} · {selected.employeeNumber}</p>
            <p className="text-sm">{selected.email}</p>
            <div className="flex gap-2">
              <button onClick={() => { setSignatureTarget(selected); setSelected(null) }} className="px-4 py-2 border rounded-xl text-sm">Signature</button>
              <button onClick={() => onNavigate('designer')} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm">Design card</button>
              <button onClick={() => { setSelected(null); onNavigate('generated') }} className="px-4 py-2 border rounded-xl text-sm">Generate card</button>
              <button onClick={() => void archive(selected)} className="px-4 py-2 text-red-600 text-sm">Archive</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
