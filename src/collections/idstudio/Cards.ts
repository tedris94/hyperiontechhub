import type { CollectionConfig } from 'payload'
import { idstudioAccess, organizationRelationField } from './shared'

export const IdstudioIdCards: CollectionConfig = {
  slug: 'idstudio-id-cards',
  labels: { singular: 'ID Card', plural: 'ID Cards' },
  admin: {
    useAsTitle: 'cardNumber',
    defaultColumns: ['cardNumber', 'status', 'organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    {
      name: 'employee',
      type: 'relationship',
      relationTo: 'idstudio-employees',
      required: true,
      index: true,
    },
    {
      name: 'template',
      type: 'relationship',
      relationTo: 'idstudio-templates',
      required: true,
    },
    {
      name: 'templateVersion',
      type: 'relationship',
      relationTo: 'idstudio-template-versions',
      required: true,
    },
    { name: 'cardNumber', type: 'text', required: true, unique: true, index: true },
    {
      name: 'verificationToken',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'DRAFT',
      index: true,
      options: [
        { label: 'Draft', value: 'DRAFT' },
        { label: 'Pending Approval', value: 'PENDING_APPROVAL' },
        { label: 'Approved', value: 'APPROVED' },
        { label: 'Active', value: 'ACTIVE' },
        { label: 'Expiring', value: 'EXPIRING' },
        { label: 'Expired', value: 'EXPIRED' },
        { label: 'Suspended', value: 'SUSPENDED' },
        { label: 'Lost', value: 'LOST' },
        { label: 'Replaced', value: 'REPLACED' },
        { label: 'Revoked', value: 'REVOKED' },
        { label: 'Archived', value: 'ARCHIVED' },
      ],
    },
    { name: 'issueDate', type: 'date' },
    { name: 'expiryDate', type: 'date', index: true },
    { name: 'frontAsset', type: 'relationship', relationTo: 'idstudio-assets' },
    { name: 'backAsset', type: 'relationship', relationTo: 'idstudio-assets' },
    { name: 'pdfAsset', type: 'relationship', relationTo: 'idstudio-assets' },
    {
      name: 'snapshot',
      type: 'json',
      admin: { description: 'Frozen employee + brand + template data at generation time' },
    },
    { name: 'replacedBy', type: 'relationship', relationTo: 'idstudio-id-cards' },
    { name: 'revokedAt', type: 'date' },
    { name: 'revokeReason', type: 'text' },
  ],
}

export const IdstudioIdCardGenerations: CollectionConfig = {
  slug: 'idstudio-id-card-generations',
  labels: { singular: 'Card Generation', plural: 'Card Generations' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['status', 'organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'template', type: 'relationship', relationTo: 'idstudio-templates', required: true },
    { name: 'employeeIds', type: 'json', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'QUEUED',
      options: [
        { label: 'Queued', value: 'QUEUED' },
        { label: 'Processing', value: 'PROCESSING' },
        { label: 'Completed', value: 'COMPLETED' },
        { label: 'Failed', value: 'FAILED' },
        { label: 'Cancelled', value: 'CANCELLED' },
      ],
    },
    { name: 'total', type: 'number', defaultValue: 0 },
    { name: 'completed', type: 'number', defaultValue: 0 },
    { name: 'failed', type: 'number', defaultValue: 0 },
    { name: 'errorLog', type: 'json' },
    { name: 'cardIds', type: 'json' },
  ],
}

export const IdstudioVerificationRecords: CollectionConfig = {
  slug: 'idstudio-verification-records',
  labels: { singular: 'Verification Record', plural: 'Verification Records' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['card', 'result', 'createdAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    {
      name: 'card',
      type: 'relationship',
      relationTo: 'idstudio-id-cards',
      required: true,
      index: true,
    },
    { name: 'token', type: 'text', required: true, index: true },
    {
      name: 'result',
      type: 'select',
      required: true,
      options: [
        { label: 'Valid', value: 'VALID' },
        { label: 'Expired', value: 'EXPIRED' },
        { label: 'Revoked', value: 'REVOKED' },
        { label: 'Not Found', value: 'NOT_FOUND' },
        { label: 'Suspended', value: 'SUSPENDED' },
      ],
    },
    { name: 'ip', type: 'text' },
    { name: 'userAgent', type: 'text' },
    { name: 'metadata', type: 'json' },
  ],
}
