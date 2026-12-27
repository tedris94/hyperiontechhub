import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { emailSiteUrl } from '@/lib/email/layout'
import { generateOrderReference, initializeTransaction, isPaystackConfigured } from '@/lib/paystack'
import { planAmountNgn, type BillingInterval } from '@/lib/idstudio/billing/fulfill'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('billing.manage', { request })
    if (!isPaystackConfigured()) {
      throw new IdStudioAuthError('Paystack is not configured', 503, 'PAYSTACK_UNCONFIGURED')
    }
    const body = (await request.json()) as { planKey?: string; interval?: BillingInterval }
    const planKey = body.planKey?.trim().toLowerCase()
    const interval: BillingInterval = body.interval === 'yearly' ? 'yearly' : 'monthly'
    if (!planKey || planKey === 'enterprise') {
      throw new IdStudioAuthError('Choose a paid plan to continue', 400, 'VALIDATION')
    }
    const plans = await ctx.payload.find({
      collection: 'idstudio-subscription-plans',
      where: { and: [{ key: { equals: planKey } }, { isActive: { equals: true } }] },
      limit: 1,
      overrideAccess: true,
    })
    const plan = plans.docs[0] as { id: string | number; key?: string; name?: string; priceMonthly?: number; priceYearly?: number } | undefined
    if (!plan) throw new IdStudioAuthError('Plan not found', 404, 'NOT_FOUND')
    const amountNgn = planAmountNgn(plan, interval)
    if (amountNgn <= 0) throw new IdStudioAuthError('This plan is not billed online', 400, 'VALIDATION')

    const email = ctx.user.email
    if (!email) throw new IdStudioAuthError('Account email is required for checkout', 400, 'VALIDATION')

    const reference = `IDS-${generateOrderReference()}`
    const amountKobo = Math.round(amountNgn * 100)
    const subs = await ctx.payload.find({
      collection: 'idstudio-subscriptions',
      where: { organization: { equals: ctx.organizationId } },
      sort: '-updatedAt',
      limit: 1,
      overrideAccess: true,
    })
    const sub = subs.docs[0]
    if (!sub) throw new IdStudioAuthError('Subscription not found', 404, 'NOT_FOUND')
    const previous = ((sub as { metadata?: Record<string, unknown> }).metadata || {}) as Record<string, unknown>
    await ctx.payload.update({
      collection: 'idstudio-subscriptions',
      id: sub.id,
      data: {
        metadata: {
          ...previous,
          pendingReference: reference,
          pendingPlanKey: planKey,
          pendingInterval: interval,
          pendingAmountKobo: amountKobo,
        },
      },
      overrideAccess: true,
    })

    const paystack = await initializeTransaction({
      email,
      amount: amountKobo,
      reference,
      callbackUrl: `${emailSiteUrl()}/idstudio/app/billing/callback?reference=${encodeURIComponent(reference)}`,
      metadata: {
        product: 'idstudio',
        organizationId: ctx.organizationId,
        planKey,
        interval,
        subscriptionId: String(sub.id),
        custom_fields: [
          { display_name: 'Workspace', variable_name: 'organizationId', value: ctx.organizationId },
          { display_name: 'Plan', variable_name: 'planKey', value: planKey },
          { display_name: 'Interval', variable_name: 'interval', value: interval },
        ],
      },
    })

    return Response.json({
      authorizationUrl: paystack.data.authorization_url,
      reference,
      amountNgn,
      interval,
      planName: plan.name,
    })
  } catch (e) {
    return jsonError(e)
  }
}
