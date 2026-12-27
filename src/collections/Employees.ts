import type { CollectionConfig } from 'payload'

const staffRoles = ['super_admin', 'admin']

export const Employees: CollectionConfig = {
  slug: 'employees',
  admin: {
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'jobTitle', 'department', 'status', 'startDate'],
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
    { name: 'fullName', type: 'text', required: true },
    { name: 'email', type: 'email', required: true, unique: true },
    { name: 'phone', type: 'text' },
    { name: 'employeeCode', type: 'text', unique: true, admin: { readOnly: true } },
    { name: 'jobTitle', type: 'text', required: true },
    { name: 'department', type: 'text', required: true },
    {
      name: 'employmentType',
      type: 'select',
      defaultValue: 'full_time',
      options: [
        { label: 'Full-time', value: 'full_time' },
        { label: 'Part-time', value: 'part_time' },
        { label: 'Contract', value: 'contract' },
        { label: 'Intern', value: 'intern' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'onboarding',
      options: [
        { label: 'Onboarding', value: 'onboarding' },
        { label: 'Active', value: 'active' },
        { label: 'On leave', value: 'on_leave' },
        { label: 'Terminated', value: 'terminated' },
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
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'application',
      type: 'relationship',
      relationTo: 'applications',
      admin: { description: 'Source job application, if hired via careers' },
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      admin: { description: 'Optional linked dashboard user account' },
    },
    {
      name: 'manager',
      type: 'relationship',
      relationTo: 'employees',
    },
    { name: 'workLocation', type: 'text' },
    {
      name: 'baseSalary',
      type: 'number',
      admin: { description: 'Monthly base salary (used for payroll)' },
    },
    { name: 'currency', type: 'text', defaultValue: 'NGN' },
    { name: 'bankName', type: 'text' },
    { name: 'bankAccount', type: 'text' },
    { name: 'bankCode', type: 'text' },
    {
      name: 'hourlyRate',
      type: 'number',
      admin: { description: 'Optional overtime hourly rate' },
    },
    { name: 'notes', type: 'textarea' },
    {
      name: 'onboardingTasks',
      type: 'array',
      labels: { singular: 'Task', plural: 'Onboarding tasks' },
      fields: [
        { name: 'title', type: 'text', required: true },
        {
          name: 'dueDate',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayOnly' } },
        },
        { name: 'completed', type: 'checkbox', defaultValue: false },
        {
          name: 'completedAt',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
      ],
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation === 'create' && data && !data.employeeCode && req.payload) {
          // Collection registered at runtime; generated types lag until `payload generate:types`.
          const count = await req.payload.count({
            collection: 'employees' as 'applications',
            overrideAccess: true,
          })
          const year = new Date().getFullYear()
          const seq = String((count.totalDocs || 0) + 1).padStart(4, '0')
          return { ...data, employeeCode: `HY-EMP-${year}-${seq}` }
        }
        return data
      },
    ],
  },
}
