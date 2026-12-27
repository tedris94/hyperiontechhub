import type { CollectionConfig } from 'payload'
import { makeSchoolScopedCollection } from './shared'

export const EduPaymentBlacklist: CollectionConfig = makeSchoolScopedCollection(
  'edu-payment-blacklist',
  'Payment blacklist',
  [
    { name: 'title', type: 'text', required: true },
    { name: 'student', type: 'relationship', relationTo: 'edu-students', index: true },
    { name: 'studentName', type: 'text' },
    { name: 'regiNo', type: 'text', index: true },
    { name: 'className', type: 'text' },
    { name: 'year', type: 'text' },
    { name: 'reason', type: 'textarea' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'active',
      options: ['active', 'cleared'],
    },
  ],
  { defaultColumns: ['title', 'regiNo', 'className', 'year', 'status'] },
)

export const EduDeliveryLogs: CollectionConfig = makeSchoolScopedCollection(
  'edu-delivery-logs',
  'Result delivery',
  [
    { name: 'title', type: 'text', required: true },
    { name: 'result', type: 'relationship', relationTo: 'edu-results' },
    { name: 'student', type: 'relationship', relationTo: 'edu-students' },
    { name: 'studentName', type: 'text' },
    {
      name: 'channel',
      type: 'select',
      required: true,
      options: ['email', 'whatsapp', 'pdf'],
    },
    { name: 'recipient', type: 'text' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'queued',
      options: ['queued', 'sent', 'skipped', 'failed'],
    },
    { name: 'detail', type: 'textarea' },
  ],
  { defaultColumns: ['title', 'channel', 'status', 'recipient'] },
)
