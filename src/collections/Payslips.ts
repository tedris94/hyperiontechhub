import type { CollectionConfig } from 'payload'

const staffRoles = ['super_admin', 'admin']

export const Payslips: CollectionConfig = {
  slug: 'payslips',
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['employee', 'payrollRun', 'grossPay', 'netPay', 'status'],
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
      name: 'payrollRun',
      type: 'relationship',
      relationTo: 'payroll-runs',
      required: true,
      index: true,
    },
    {
      name: 'employee',
      type: 'relationship',
      relationTo: 'employees',
      required: true,
      index: true,
    },
    { name: 'baseSalary', type: 'number', required: true },
    { name: 'allowances', type: 'number', defaultValue: 0 },
    { name: 'deductions', type: 'number', defaultValue: 0 },
    { name: 'overtimeHours', type: 'number', defaultValue: 0 },
    { name: 'overtimePay', type: 'number', defaultValue: 0 },
    { name: 'attendanceDays', type: 'number', defaultValue: 0 },
    { name: 'grossPay', type: 'number', required: true },
    { name: 'netPay', type: 'number', required: true },
    { name: 'currency', type: 'text', defaultValue: 'NGN' },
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
    { name: 'notes', type: 'textarea' },
  ],
}
