import { requireAnyPermission, jsonError } from '@/lib/idstudio/tenant/context'
import { getUsageSummary, getActiveSubscription } from '@/lib/idstudio/services/usage'
import { getBillingProvider } from '@/lib/idstudio/billing'
import { isPaystackConfigured } from '@/lib/paystack'

export async function GET(request: Request) {
  try {
    const ctx = await requireAnyPermission(['billing.manage', 'organization.manage', 'employee.read'], {
      request,
    })
    const [usage, subscription] = await Promise.all([
      getUsageSummary(ctx),
      getActiveSubscription(ctx),
    ])
    const plans = await ctx.payload.find({
      collection: 'idstudio-subscription-plans',
      where: { isActive: { equals: true } },
      limit: 20,
      overrideAccess: true,
    })
    return Response.json({
      usage,
      subscription,
      plans: plans.docs,
      billingProvider: getBillingProvider().name,
      paystackConfigured: isPaystackConfigured(),
    })
  } catch (e) {
    return jsonError(e)
  }
}
