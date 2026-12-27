import type { CollectionConfig } from 'payload'
import { edusuiteAdminAccess, isPlatformAdmin, membershipAccess, SCHOOL_ROLES } from './shared'

export const Schools: CollectionConfig = {
  slug: 'schools',
  labels: { singular: 'School', plural: 'Schools' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'schoolType', 'status', 'updatedAt'],
    group: 'EduSuite',
  },
  access: {
    read: edusuiteAdminAccess,
    create: edusuiteAdminAccess,
    update: edusuiteAdminAccess,
    delete: ({ req }) => (req.user as { role?: string } | null)?.role === 'super_admin',
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'URL slug e.g. demo-academy' },
    },
    {
      name: 'schoolType',
      type: 'select',
      required: true,
      defaultValue: 'private',
      options: [
        { label: 'Private', value: 'private' },
        { label: 'Islamic', value: 'islamic' },
        { label: 'Public', value: 'public' },
      ],
    },
    { name: 'city', type: 'text' },
    { name: 'state', type: 'text', defaultValue: 'FCT' },
    { name: 'address', type: 'textarea' },
    { name: 'phone', type: 'text' },
    { name: 'email', type: 'email' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Trial', value: 'trial' },
        { label: 'Suspended', value: 'suspended' },
      ],
    },
    { name: 'currentTerm', type: 'text', defaultValue: 'First Term' },
    { name: 'currentSession', type: 'text', defaultValue: '2025/2026' },
    { name: 'primaryColor', type: 'text', defaultValue: '#1A2BC2' },
    { name: 'paystackSubaccount', type: 'text' },
    {
      name: 'gradingScale',
      type: 'array',
      fields: [
        { name: 'grade', type: 'text', required: true },
        { name: 'minScore', type: 'number', required: true },
        { name: 'maxScore', type: 'number', required: true },
        { name: 'points', type: 'number' },
      ],
    },
    {
      name: 'examTerms',
      type: 'array',
      admin: { description: 'Exam / term labels (Educare Exam list)' },
      fields: [{ name: 'name', type: 'text', required: true }],
    },
    {
      name: 'academicYears',
      type: 'array',
      fields: [{ name: 'name', type: 'text', required: true }],
    },
    {
      name: 'extraFields',
      type: 'array',
      fields: [
        { name: 'name', type: 'text', required: true },
        {
          name: 'fieldType',
          type: 'select',
          defaultValue: 'text',
          options: ['text', 'number', 'date', 'email', 'textarea'],
        },
        { name: 'forRole', type: 'select', options: ['students', 'teachers', 'both'], defaultValue: 'students' },
      ],
    },
    {
      name: 'ratingScales',
      type: 'array',
      admin: { description: 'Affective / psychomotor rating items' },
      fields: [
        { name: 'category', type: 'text', required: true },
        { name: 'item', type: 'text', required: true },
      ],
    },
    { name: 'principalName', type: 'text' },
    { name: 'principalSignatureUrl', type: 'text' },
    { name: 'principalAutoRemark', type: 'textarea' },
    { name: 'passMark', type: 'number', defaultValue: 40 },
    { name: 'settingsNotes', type: 'textarea' },
    { name: 'logoUrl', type: 'text' },
    { name: 'secondaryColor', type: 'text' },
    { name: 'registrationPrefix', type: 'text' },
    {
      name: 'locale',
      type: 'select',
      defaultValue: 'en',
      options: [
        { label: 'English', value: 'en' },
        { label: 'Arabic', value: 'ar' },
      ],
    },
    {
      name: 'textDirection',
      type: 'select',
      defaultValue: 'ltr',
      options: [
        { label: 'Left to right', value: 'ltr' },
        { label: 'Right to left', value: 'rtl' },
      ],
    },
    {
      name: 'reportCardTemplate',
      type: 'select',
      defaultValue: 'generic',
      options: [
        { label: 'Generic EduSuite card', value: 'generic' },
        { label: 'BOS English legacy', value: 'bos-legacy' },
        { label: 'HMIS Arabic RTL legacy', value: 'hmis-arabic-rtl' },
      ],
    },
    {
      name: 'caScheme',
      type: 'group',
      fields: [
        { name: 'term1Max', type: 'number', defaultValue: 20 },
        { name: 'term2Max', type: 'number', defaultValue: 20 },
        { name: 'term3Max', type: 'number', defaultValue: 20 },
        { name: 'examMax', type: 'number', defaultValue: 40 },
      ],
    },
    { name: 'blacklistEnabled', type: 'checkbox', defaultValue: false },
    {
      name: 'emailer',
      type: 'group',
      fields: [
        { name: 'fromName', type: 'text' },
        { name: 'fromEmail', type: 'email' },
        { name: 'subject', type: 'text', defaultValue: 'Your term result' },
        { name: 'bodyTemplate', type: 'textarea' },
        { name: 'brevoApiKey', type: 'text' },
        { name: 'useSmtp', type: 'checkbox', defaultValue: true },
      ],
    },
    {
      name: 'whatsapp',
      type: 'group',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: false },
        { name: 'accessToken', type: 'text' },
        { name: 'phoneNumberId', type: 'text' },
        { name: 'messageTemplate', type: 'textarea' },
      ],
    },
    {
      name: 'ocr',
      type: 'group',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: false },
        { name: 'model', type: 'text', defaultValue: 'gemini-3.5-flash-lite' },
      ],
    },
    {
      name: 'roleCapabilities',
      type: 'json',
      admin: { description: 'Optional per-role module overrides for this school.' },
    },
  ],
}

export const SchoolMemberships: CollectionConfig = {
  slug: 'school-memberships',
  labels: { singular: 'School membership', plural: 'School memberships' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['user', 'school', 'schoolRole', 'status'],
    group: 'EduSuite',
  },
  access: {
    read: membershipAccess,
    create: ({ req }) => isPlatformAdmin(req.user),
    update: membershipAccess,
    delete: ({ req }) => isPlatformAdmin(req.user),
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'school', type: 'relationship', relationTo: 'schools', required: true, index: true },
    {
      name: 'schoolRole',
      type: 'select',
      required: true,
      options: SCHOOL_ROLES.map((r) => ({
        label: `EduSuite · ${r.replace(/_/g, ' ')}`,
        value: r,
      })),
      admin: {
        description: 'School-scoped EduSuite role (not a Hyperion dashboard role).',
      },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Invited', value: 'invited' },
        { label: 'Disabled', value: 'disabled' },
      ],
    },
  ],
}
