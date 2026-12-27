import type { CollectionConfig } from 'payload'
import { idstudioAccess, idstudioAdminAccess } from './shared'
import { IDSTUDIO_ROLES } from '@/lib/idstudio/permissions/rbac'

export const IdstudioOrganizations: CollectionConfig = {
  slug: 'idstudio-organizations',
  labels: { singular: 'ID Studio Organization', plural: 'ID Studio Organizations' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'status', 'deploymentType', 'updatedAt'],
    group: 'ID Studio',
  },
  access: {
    read: idstudioAccess,
    create: idstudioAccess,
    update: idstudioAccess,
    delete: idstudioAdminAccess,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Workspace slug e.g. bright-olivelight' },
    },
    {
      name: 'type',
      type: 'select',
      defaultValue: 'company',
      options: [
        { label: 'Company', value: 'company' },
        { label: 'School', value: 'school' },
        { label: 'NGO', value: 'ngo' },
        { label: 'Government', value: 'government' },
        { label: 'Other', value: 'other' },
      ],
    },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'logoUrl', type: 'text' },
    { name: 'primaryColor', type: 'text', defaultValue: '#1A2BC2' },
    { name: 'secondaryColor', type: 'text', defaultValue: '#0D0D52' },
    { name: 'accentColor', type: 'text', defaultValue: '#4F6AFF' },
    { name: 'website', type: 'text' },
    { name: 'email', type: 'email' },
    { name: 'phone', type: 'text' },
    { name: 'address', type: 'textarea' },
    { name: 'customFieldDefs', type: 'json' },
    {
      name: 'authorizedSignature',
      type: 'relationship',
      relationTo: 'idstudio-assets',
    },
    { name: 'authorizedSignatureUrl', type: 'text' },
    { name: 'authorizedOfficerName', type: 'text' },
    { name: 'country', type: 'text', defaultValue: 'NG' },
    { name: 'timezone', type: 'text', defaultValue: 'Africa/Lagos' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      index: true,
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Suspended', value: 'suspended' },
        { label: 'Trial', value: 'trial' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
    {
      name: 'deploymentType',
      type: 'select',
      required: true,
      defaultValue: 'SAAS',
      options: [
        { label: 'SaaS', value: 'SAAS' },
        { label: 'Dedicated', value: 'DEDICATED' },
      ],
    },
    { name: 'deletedAt', type: 'date', admin: { position: 'sidebar' } },
  ],
}

export const IdstudioMemberships: CollectionConfig = {
  slug: 'idstudio-memberships',
  labels: { singular: 'ID Studio Membership', plural: 'ID Studio Memberships' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['user', 'organization', 'role', 'status', 'updatedAt'],
    group: 'ID Studio',
  },
  access: {
    read: idstudioAccess,
    create: idstudioAccess,
    update: idstudioAccess,
    delete: idstudioAccess,
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
    },
    {
      name: 'organization',
      type: 'relationship',
      relationTo: 'idstudio-organizations',
      required: true,
      index: true,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'VIEWER',
      options: IDSTUDIO_ROLES.map((r) => ({ label: r, value: r })),
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Invited', value: 'invited' },
        { label: 'Suspended', value: 'suspended' },
      ],
    },
  ],
}
