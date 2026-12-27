import type { CollectionConfig } from 'payload'

const staffRoles = ['super_admin', 'admin']

export const PayrollRuns: CollectionConfig = {
  slug: 'payroll-runs',
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'periodStart', 'periodEnd', 'status'],
    group: 'HR',
  },
  access: {
    read: ({ req }) => staffRoles.includes((req.user as { role?: string })?.role ?? ''),
    create: ({ req }) => staffRoles.includes((req.user as { role?: string })?.role ?? ''),
    update: ({ req }) => staffRoles.includes((req.user as { role?: string })?.role ?? ''),
    delete: ({ req }) => (req.user as { role?: string })?.role === 'super_admin',
  },
  timestamps: true,
  fields: [
    { name: 'label', type: 'text', required: true },
    {
      name: 'periodStart',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'periodEnd',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Finalized', value: 'finalized' },
        { label: 'Paid', value: 'paid' },
      ],
    },
    { name: 'currency', type: 'text', defaultValue: 'NGN' },
    { name: 'notes', type: 'textarea' },
    {
      name: 'finalizedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, readOnly: true },
    },
    {
      name: 'paidAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, readOnly: true },
    },
  ],
}
