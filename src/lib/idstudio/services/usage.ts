import type { TenantContext } from '@/lib/idstudio/tenant/context'
import { IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { notDeletedWhere } from '@/lib/idstudio/query'

export async function getActiveSubscription(ctx: TenantContext) {
  const subs = await ctx.payload.find({
    collection: 'idstudio-subscriptions',
    where: {
      and: [
        { organization: { equals: ctx.organizationId } },
        { status: { in: ['active', 'trialing'] } },
      ],
    },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  return subs.docs[0] || null
}

export async function getEmployeeLimit(ctx: TenantContext): Promise<number> {
  const sub = await getActiveSubscription(ctx)
  if (!sub) return 50 // starter default
  const plan =
    typeof sub.plan === 'object' && sub.plan
      ? sub.plan
      : await ctx.payload.findByID({
          collection: 'idstudio-subscription-plans',
          id: String(sub.plan),
          overrideAccess: true,
        })
  const limit = (plan as { employeeLimit?: number } | null)?.employeeLimit
  if (limit == null || limit < 0) return Number.MAX_SAFE_INTEGER
  return limit
}

export async function countEmployees(ctx: TenantContext): Promise<number> {
  const res = await ctx.payload.find({
    collection: 'idstudio-employees',
    where: {
      and: [
        { organization: { equals: ctx.organizationId } },
        notDeletedWhere(),
      ],
    },
    limit: 1,
    overrideAccess: true,
  })
  return res.totalDocs
}

export async function enforceEmployeeLimit(ctx: TenantContext) {
  const [limit, count] = await Promise.all([getEmployeeLimit(ctx), countEmployees(ctx)])
  if (count >= limit) {
    throw new IdStudioAuthError(
      `Employee limit reached (${limit}). Upgrade your plan.`,
      402,
      'LIMIT_EMPLOYEES',
    )
  }
}

export async function getUsageSummary(ctx: TenantContext) {
  const [employees, cards, templates, limit] = await Promise.all([
    countEmployees(ctx),
    ctx.payload.find({
      collection: 'idstudio-id-cards',
      where: { organization: { equals: ctx.organizationId } },
      limit: 1,
      overrideAccess: true,
    }),
    ctx.payload.find({
      collection: 'idstudio-templates',
      where: {
        and: [
          { organization: { equals: ctx.organizationId } },
          notDeletedWhere(),
        ],
      },
      limit: 1,
      overrideAccess: true,
    }),
    getEmployeeLimit(ctx),
  ])
  return {
    employees: { used: employees, limit },
    generatedCards: { used: cards.totalDocs },
    templates: { used: templates.totalDocs },
  }
}
