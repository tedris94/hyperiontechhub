import type { CollectionConfig } from 'payload'

const staffRoles = ['super_admin', 'admin']

export const LeaveRequests: CollectionConfig = {
  slug: 'leave-requests',
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['employee', 'leaveType', 'startDate', 'endDate', 'status'],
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
    },
    {
      name: 'leaveType',
      type: 'select',
      required: true,
      defaultValue: 'annual',
      options: [
        { label: 'Annual leave', value: 'annual' },
        { label: 'Sick leave', value: 'sick' },
        { label: 'Unpaid leave', value: 'unpaid' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      name: 'startDate',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'endDate',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    { name: 'reason', type: 'textarea' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
    { name: 'decisionNote', type: 'textarea' },
    { name: 'decidedBy', type: 'text' },
    {
      name: 'decidedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, readOnly: true },
    },
  ],
}
