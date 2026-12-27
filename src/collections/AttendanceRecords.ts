import type { CollectionConfig } from 'payload'

const staffRoles = ['super_admin', 'admin']

export const AttendanceRecords: CollectionConfig = {
  slug: 'attendance-records',
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['employee', 'workDate', 'clockIn', 'clockOut', 'status'],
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
    {
      name: 'workDate',
      type: 'date',
      required: true,
      index: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'clockIn',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'clockOut',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'open',
      options: [
        { label: 'Open (clocked in)', value: 'open' },
        { label: 'Closed', value: 'closed' },
        { label: 'Missing clock-out', value: 'missing_clock_out' },
        { label: 'Manual entry', value: 'manual' },
      ],
    },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'clock',
      options: [
        { label: 'Clock', value: 'clock' },
        { label: 'Manual', value: 'manual' },
      ],
    },
    { name: 'notes', type: 'textarea' },
    {
      name: 'totalMinutes',
      type: 'number',
      admin: { readOnly: true, description: 'Computed minutes between clock in and out' },
    },
  ],
}
