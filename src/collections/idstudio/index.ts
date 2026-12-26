import type { CollectionConfig } from 'payload'
import { withAudit } from '@/lib/audit'
import { IdstudioOrganizations, IdstudioMemberships } from './Organizations'
import {
  IdstudioDepartments,
  IdstudioBranches,
  IdstudioAssets,
  IdstudioEmployees,
} from './Employees'
import {
  IdstudioTemplates,
  IdstudioTemplateVersions,
  IdstudioBrandKits,
  IdstudioCardTypes,
} from './Templates'
import {
  IdstudioIdCards,
  IdstudioIdCardGenerations,
  IdstudioVerificationRecords,
} from './Cards'
import {
  IdstudioDomains,
  IdstudioSubscriptionPlans,
  IdstudioSubscriptions,
  IdstudioUsageRecords,
  IdstudioAuditLogs,
  IdstudioApiKeys,
  IdstudioWebhookEndpoints,
  IdstudioNotifications,
} from './SaaS'

export const idstudioCollections: CollectionConfig[] = [
  IdstudioOrganizations,
  IdstudioMemberships,
  IdstudioDepartments,
  IdstudioBranches,
  IdstudioAssets,
  IdstudioEmployees,
  IdstudioTemplates,
  IdstudioTemplateVersions,
  IdstudioBrandKits,
  IdstudioCardTypes,
  IdstudioIdCards,
  IdstudioIdCardGenerations,
  IdstudioVerificationRecords,
  IdstudioDomains,
  IdstudioSubscriptionPlans,
  IdstudioSubscriptions,
  IdstudioUsageRecords,
  IdstudioAuditLogs,
  IdstudioApiKeys,
  IdstudioWebhookEndpoints,
  IdstudioNotifications,
].map((c) => withAudit(c))
