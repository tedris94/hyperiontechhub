import type { CollectionConfig } from 'payload'

const staffRoles = ['super_admin', 'admin']

export const PerformanceReviews: CollectionConfig = {
  slug: 'performance-reviews',
  admin: {
    useAsTitle: 'periodLabel',
    defaultColumns: ['employee', 'periodLabel', 'overallRating', 'status'],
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
    {
      name: 'employee',
      type: 'relationship',
      relationTo: 'employees',
      required: true,
      index: true,
    },
    { name: 'reviewerName', type: 'text', required: true },
    { name: 'periodLabel', type: 'text', required: true },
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
      name: 'overallRating',
      type: 'number',
      min: 1,
      max: 5,
      required: true,
      admin: { step: 1 },
    },
    { name: 'strengths', type: 'textarea' },
    { name: 'improvements', type: 'textarea' },
    { name: 'goals', type: 'textarea' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Submitted', value: 'submitted' },
        { label: 'Acknowledged', value: 'acknowledged' },
      ],
    },
    {
      name: 'submittedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, readOnly: true },
    },
    {
      name: 'acknowledgedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, readOnly: true },
    },
  ],
}
