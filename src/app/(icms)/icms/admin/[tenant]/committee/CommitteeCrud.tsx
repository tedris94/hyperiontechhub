'use client'

import { useMemo, useState } from 'react'
import CrudResourcePanel from '@/components/icms/CrudResourcePanel'
import type { RecordFieldDef } from '@/components/icms/RecordForm'

type Row = {
  id: string
  name: string
  roleTitle: string
  committeeType: string
  status: string
  phone: string
  email: string
  termStart: string
  termEnd: string
  bio: string
  photoUrl: string
  notes: string
  sortOrder: string
  showOnPublic: boolean
}

function transformCommittee(raw: Record<string, string | boolean | number>) {
  const data: Record<string, unknown> = { ...raw }
  for (const key of ['termStart', 'termEnd', 'phone', 'email', 'bio', 'notes', 'photoUrl']) {
    if (data[key] === '') data[key] = null
  }
  data.showOnPublic = raw.showOnPublic !== false && raw.showOnPublic !== ''
  return data
}

export default function CommitteeCrud({
  tenantSlug,
  rows,
  fields,
}: {
  tenantSlug: string
  rows: Row[]
  fields: RecordFieldDef[]
}) {
  const [committeeType, setCommitteeType] = useState('all')
  const committeeField = fields.find((field) => field.name === 'committeeType')
  const options = committeeField && committeeField.type === 'select' ? committeeField.options : []
  const visibleRows = useMemo(
    () => (committeeType === 'all' ? rows : rows.filter((row) => row.committeeType === committeeType)),
    [committeeType, rows],
  )

  return (
    <div className="space-y-4">
      <label className="block max-w-sm text-sm text-[color:var(--icms-charcoal)]">
        Show committee
        <select
          className="icms-input mt-1.5"
          value={committeeType}
          onChange={(event) => setCommitteeType(event.target.value)}
        >
          <option value="all">All committees</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    <CrudResourcePanel
      tenantSlug={tenantSlug}
      collection="icms-committee-members"
      addTitle="Add committee member"
      editTitle="Edit committee member"
      fields={fields}
      rows={visibleRows}
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'roleTitle', label: 'Role' },
        { key: 'committeeType', label: 'Committee', className: 'capitalize' },
        { key: 'status', label: 'Status', className: 'capitalize' },
        { key: 'termStart', label: 'Term start' },
        { key: 'termEnd', label: 'Term end' },
      ]}
      deleteIdPrefix="cm"
      transform={transformCommittee}
    />
    </div>
  )
}
