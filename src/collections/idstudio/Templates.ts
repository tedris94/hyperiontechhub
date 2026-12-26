import type { CollectionConfig } from 'payload'
import { idstudioAccess, idstudioAdminAccess, organizationRelationField } from './shared'

export const IdstudioTemplates: CollectionConfig = {
  slug: 'idstudio-templates',
  labels: { singular: 'Template', plural: 'Templates' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'scope', 'cardType', 'organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(false),
    { name: 'name', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    {
      name: 'scope',
      type: 'select',
      required: true,
      defaultValue: 'ORGANIZATION',
      options: [
        { label: 'System', value: 'SYSTEM' },
        { label: 'Organization', value: 'ORGANIZATION' },
      ],
    },
    {
      name: 'cardType',
      type: 'select',
      defaultValue: 'EMPLOYEE',
      options: [
        { label: 'Employee', value: 'EMPLOYEE' },
        { label: 'Staff', value: 'STAFF' },
        { label: 'Student', value: 'STUDENT' },
        { label: 'Membership', value: 'MEMBERSHIP' },
        { label: 'Visitor', value: 'VISITOR' },
        { label: 'Contractor', value: 'CONTRACTOR' },
        { label: 'Event', value: 'EVENT' },
        { label: 'Volunteer', value: 'VOLUNTEER' },
        { label: 'Custom', value: 'CUSTOM' },
      ],
    },
    {
      name: 'orientation',
      type: 'select',
      defaultValue: 'portrait',
      options: [
        { label: 'Portrait', value: 'portrait' },
        { label: 'Landscape', value: 'landscape' },
      ],
    },
    { name: 'primaryColor', type: 'text' },
    { name: 'secondaryColor', type: 'text' },
    { name: 'accentColor', type: 'text' },
    { name: 'previewUrl', type: 'text' },
    { name: 'currentVersion', type: 'number', defaultValue: 1 },
    { name: 'duplicatedFrom', type: 'relationship', relationTo: 'idstudio-templates' },
    { name: 'deletedAt', type: 'date' },
  ],
}

export const IdstudioTemplateVersions: CollectionConfig = {
  slug: 'idstudio-template-versions',
  labels: { singular: 'Template Version', plural: 'Template Versions' },
  admin: {
    useAsTitle: 'version',
    defaultColumns: ['template', 'version', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(false),
    {
      name: 'template',
      type: 'relationship',
      relationTo: 'idstudio-templates',
      required: true,
      index: true,
    },
    { name: 'version', type: 'number', required: true },
    {
      name: 'design',
      type: 'json',
      required: true,
      admin: { description: 'Validated DesignDocument JSON (front/back elements)' },
    },
    { name: 'notes', type: 'text' },
  ],
}

export const IdstudioBrandKits: CollectionConfig = {
  slug: 'idstudio-brand-kits',
  labels: { singular: 'Brand Kit', plural: 'Brand Kits' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'primaryColor', type: 'text', defaultValue: '#1A2BC2' },
    { name: 'secondaryColor', type: 'text', defaultValue: '#0D0D52' },
    { name: 'accentColor', type: 'text', defaultValue: '#4F6AFF' },
    { name: 'backgroundColor', type: 'text', defaultValue: '#FFFFFF' },
    { name: 'textColor', type: 'text', defaultValue: '#1B1C1E' },
    { name: 'fontDisplay', type: 'text', defaultValue: 'Outfit' },
    { name: 'fontBody', type: 'text', defaultValue: 'Inter' },
    { name: 'logoUrl', type: 'text' },
    { name: 'logoWhiteUrl', type: 'text' },
    { name: 'faviconUrl', type: 'text' },
    { name: 'watermarkUrl', type: 'text' },
    { name: 'themes', type: 'json' },
  ],
}

export const IdstudioCardTypes: CollectionConfig = {
  slug: 'idstudio-card-types',
  labels: { singular: 'Card Type', plural: 'Card Types' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'key', 'organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(false),
    { name: 'key', type: 'text', required: true, index: true },
    { name: 'name', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    { name: 'defaultTemplate', type: 'relationship', relationTo: 'idstudio-templates' },
    { name: 'fields', type: 'json' },
    { name: 'approvalRequired', type: 'checkbox', defaultValue: false },
    { name: 'expiryRequired', type: 'checkbox', defaultValue: true },
    { name: 'verificationEnabled', type: 'checkbox', defaultValue: true },
  ],
}

/** System templates: only platform admins mutate. */
export const systemTemplateWriteAccess = idstudioAdminAccess
