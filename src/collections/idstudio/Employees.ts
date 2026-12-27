import type { CollectionConfig } from 'payload'
import { idstudioAccess, organizationRelationField } from './shared'

export const IdstudioDepartments: CollectionConfig = {
  slug: 'idstudio-departments',
  labels: { singular: 'Department', plural: 'Departments' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'name', type: 'text', required: true },
    { name: 'code', type: 'text' },
    { name: 'deletedAt', type: 'date' },
  ],
}

export const IdstudioBranches: CollectionConfig = {
  slug: 'idstudio-branches',
  labels: { singular: 'Branch', plural: 'Branches' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'name', type: 'text', required: true },
    { name: 'code', type: 'text' },
    { name: 'address', type: 'textarea' },
    { name: 'deletedAt', type: 'date' },
  ],
}

export const IdstudioAssets: CollectionConfig = {
  slug: 'idstudio-assets',
  labels: { singular: 'Asset', plural: 'Assets' },
  admin: {
    useAsTitle: 'storageKey',
    defaultColumns: ['storageKey', 'mimeType', 'organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'storageKey', type: 'text', required: true, index: true },
    { name: 'mimeType', type: 'text', required: true },
    { name: 'size', type: 'number', required: true },
    { name: 'width', type: 'number' },
    { name: 'height', type: 'number' },
    { name: 'url', type: 'text' },
    {
      name: 'fileData',
      type: 'textarea',
      maxLength: 8_000_000,
      admin: { hidden: true },
      access: { read: () => false },
    },
    { name: 'metadata', type: 'json' },
  ],
}

export const IdstudioEmployees: CollectionConfig = {
  slug: 'idstudio-employees',
  labels: { singular: 'Employee', plural: 'Employees' },
  admin: {
    useAsTitle: 'displayName',
    defaultColumns: ['employeeNumber', 'displayName', 'status', 'organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'employeeNumber', type: 'text', required: true, index: true },
    { name: 'firstName', type: 'text', required: true },
    { name: 'middleName', type: 'text' },
    { name: 'lastName', type: 'text', required: true },
    { name: 'displayName', type: 'text', required: true },
    { name: 'email', type: 'email', index: true },
    { name: 'phone', type: 'text' },
    {
      name: 'photo',
      type: 'relationship',
      relationTo: 'idstudio-assets',
    },
    { name: 'photoUrl', type: 'text' },
    {
      name: 'holderSignature',
      type: 'relationship',
      relationTo: 'idstudio-assets',
    },
    { name: 'holderSignatureUrl', type: 'text' },
    {
      name: 'department',
      type: 'relationship',
      relationTo: 'idstudio-departments',
      index: true,
    },
    {
      name: 'branch',
      type: 'relationship',
      relationTo: 'idstudio-branches',
      index: true,
    },
    { name: 'jobTitle', type: 'text' },
    {
      name: 'employmentType',
      type: 'select',
      defaultValue: 'FULL_TIME',
      options: [
        { label: 'Full-Time', value: 'FULL_TIME' },
        { label: 'Part-Time', value: 'PART_TIME' },
        { label: 'Contract', value: 'CONTRACT' },
        { label: 'Intern', value: 'INTERN' },
        { label: 'Consultant', value: 'CONSULTANT' },
      ],
    },
    { name: 'dateJoined', type: 'date' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'ACTIVE',
      index: true,
      options: [
        { label: 'Active', value: 'ACTIVE' },
        { label: 'Inactive', value: 'INACTIVE' },
        { label: 'Suspended', value: 'SUSPENDED' },
        { label: 'Terminated', value: 'TERMINATED' },
        { label: 'On Leave', value: 'ON_LEAVE' },
        { label: 'Archived', value: 'ARCHIVED' },
      ],
    },
    { name: 'address', type: 'textarea' },
    { name: 'emergencyContact', type: 'text' },
    { name: 'customFields', type: 'json' },
    { name: 'deletedAt', type: 'date' },
  ],
}
