import type { CollectionConfig } from 'payload'
import { idstudioAccess, idstudioAdminAccess, organizationRelationField } from './shared'

export const IdstudioDomains: CollectionConfig = {
  slug: 'idstudio-domains',
  labels: { singular: 'Domain', plural: 'Domains' },
  admin: {
    useAsTitle: 'hostname',
    defaultColumns: ['hostname', 'verificationStatus', 'organization', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'hostname', type: 'text', required: true, unique: true, index: true },
    {
      name: 'verificationStatus',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Verified', value: 'verified' },
        { label: 'Failed', value: 'failed' },
      ],
    },
    { name: 'verificationToken', type: 'text', required: true },
    {
      name: 'sslStatus',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Active', value: 'active' },
        { label: 'Error', value: 'error' },
      ],
    },
    { name: 'isPrimary', type: 'checkbox', defaultValue: false },
  ],
}

export const IdstudioSubscriptionPlans: CollectionConfig = {
  slug: 'idstudio-subscription-plans',
  labels: { singular: 'Plan', plural: 'Plans' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'key', 'employeeLimit', 'updatedAt'],
    group: 'ID Studio',
  },
  access: {
    read: idstudioAccess,
    create: idstudioAdminAccess,
    update: idstudioAdminAccess,
    delete: idstudioAdminAccess,
  },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true },
    { name: 'name', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    { name: 'employeeLimit', type: 'number', required: true },
    { name: 'cardLimit', type: 'number' },
    { name: 'storageMbLimit', type: 'number' },
    { name: 'templateLimit', type: 'number' },
    { name: 'monthlyExportLimit', type: 'number' },
    { name: 'currency', type: 'text', defaultValue: 'NGN' },
    { name: 'priceMonthly', type: 'number', defaultValue: 0 },
    { name: 'priceYearly', type: 'number', defaultValue: 0 },
    { name: 'features', type: 'json' },
    { name: 'isActive', type: 'checkbox', defaultValue: true },
  ],
}

export const IdstudioSubscriptions: CollectionConfig = {
  slug: 'idstudio-subscriptions',
  labels: { singular: 'Subscription', plural: 'Subscriptions' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['organization', 'plan', 'status', 'updatedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAdminAccess, update: idstudioAccess, delete: idstudioAdminAccess },
  fields: [
    organizationRelationField(true),
    {
      name: 'plan',
      type: 'relationship',
      relationTo: 'idstudio-subscription-plans',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'trialing',
      options: [
        { label: 'Trialing', value: 'trialing' },
        { label: 'Active', value: 'active' },
        { label: 'Past Due', value: 'past_due' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
    { name: 'currentPeriodEnd', type: 'date' },
    { name: 'providerCustomerId', type: 'text' },
    { name: 'metadata', type: 'json' },
  ],
}

export const IdstudioUsageRecords: CollectionConfig = {
  slug: 'idstudio-usage-records',
  labels: { singular: 'Usage Record', plural: 'Usage Records' },
  admin: {
    useAsTitle: 'metric',
    defaultColumns: ['metric', 'value', 'organization', 'periodStart'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAdminAccess },
  fields: [
    organizationRelationField(true),
    {
      name: 'metric',
      type: 'select',
      required: true,
      options: [
        { label: 'Employees', value: 'employees' },
        { label: 'Generated Cards', value: 'generatedCards' },
        { label: 'Storage Bytes', value: 'storageBytes' },
        { label: 'Templates', value: 'templates' },
        { label: 'Monthly Exports', value: 'monthlyExports' },
        { label: 'API Requests', value: 'apiRequests' },
      ],
    },
    { name: 'value', type: 'number', required: true, defaultValue: 0 },
    { name: 'periodStart', type: 'date', required: true },
    { name: 'periodEnd', type: 'date' },
  ],
}

export const IdstudioAuditLogs: CollectionConfig = {
  slug: 'idstudio-audit-logs',
  labels: { singular: 'ID Studio Audit Log', plural: 'ID Studio Audit Logs' },
  admin: {
    useAsTitle: 'action',
    defaultColumns: ['action', 'organization', 'actor', 'createdAt'],
    group: 'ID Studio',
  },
  access: {
    read: idstudioAccess,
    create: idstudioAccess,
    update: () => false,
    delete: idstudioAdminAccess,
  },
  fields: [
    organizationRelationField(false),
    { name: 'actor', type: 'relationship', relationTo: 'users' },
    { name: 'action', type: 'text', required: true, index: true },
    { name: 'resource', type: 'text' },
    { name: 'resourceId', type: 'text' },
    { name: 'ip', type: 'text' },
    { name: 'metadata', type: 'json' },
  ],
}

export const IdstudioApiKeys: CollectionConfig = {
  slug: 'idstudio-api-keys',
  labels: { singular: 'API Key', plural: 'API Keys' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'organization', 'lastUsedAt', 'revokedAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'name', type: 'text', required: true },
    { name: 'keyHash', type: 'text', required: true },
    { name: 'keyPrefix', type: 'text', required: true },
    { name: 'scopes', type: 'json' },
    { name: 'lastUsedAt', type: 'date' },
    { name: 'revokedAt', type: 'date' },
    { name: 'createdBy', type: 'relationship', relationTo: 'users' },
  ],
}

export const IdstudioWebhookEndpoints: CollectionConfig = {
  slug: 'idstudio-webhook-endpoints',
  labels: { singular: 'Webhook Endpoint', plural: 'Webhook Endpoints' },
  admin: {
    useAsTitle: 'url',
    defaultColumns: ['url', 'organization', 'isActive'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'url', type: 'text', required: true },
    { name: 'secretHash', type: 'text', required: true },
    { name: 'events', type: 'json', required: true },
    { name: 'isActive', type: 'checkbox', defaultValue: true },
  ],
}

export const IdstudioNotifications: CollectionConfig = {
  slug: 'idstudio-notifications',
  labels: { singular: 'Notification', plural: 'Notifications' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'channel', 'organization', 'createdAt'],
    group: 'ID Studio',
  },
  access: { read: idstudioAccess, create: idstudioAccess, update: idstudioAccess, delete: idstudioAccess },
  fields: [
    organizationRelationField(true),
    { name: 'user', type: 'relationship', relationTo: 'users' },
    { name: 'title', type: 'text', required: true },
    { name: 'body', type: 'textarea' },
    {
      name: 'channel',
      type: 'select',
      defaultValue: 'in_app',
      options: [
        { label: 'In-App', value: 'in_app' },
        { label: 'Email', value: 'email' },
        { label: 'SMS', value: 'sms' },
        { label: 'WhatsApp', value: 'whatsapp' },
      ],
    },
    { name: 'readAt', type: 'date' },
    { name: 'metadata', type: 'json' },
  ],
}
