import type { Payload } from 'payload'
import { verifyTransaction } from '@/lib/paystack'
import { sendPaymentReceiptEmail } from '@/lib/idstudio/emails'
import { formatNgn } from '@/lib/idstudio/pricing'

export type BillingInterval = 'monthly' | 'yearly'

type PlanDoc = {
  id: string | number
  key?: string
  name?: string
  priceMonthly?: number
  priceYearly?: number
}

type SubMeta = {
  lastReference?: string
  pendingReference?: string
  pendingPlanKey?: string
  pendingInterval?: BillingInterval
  pendingAmountKobo?: number
  interval?: BillingInterval
  payments?: Array<{ reference: string; planKey: string; interval: BillingInterval; amountNgn: number; paidAt: string }>
}

function relId(value: unknown): string | null {
  if (!value) return null
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (typeof value === 'object' && value !== null && 'id' in value) return String((value as { id: string | number }).id)
  return null
}

export function readPaystackMetadata(metadata: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (!metadata || typeof metadata !== 'object') return out
  const raw = metadata as Record<string, unknown>
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string' || typeof value === 'number') out[key] = String(value)
  }
  const fields = raw.custom_fields
  if (Array.isArray(fields)) {
    for (const field of fields) {
      if (!field || typeof field !== 'object') continue
      const item = field as { variable_name?: string; value?: unknown }
      if (item.variable_name && (typeof item.value === 'string' || typeof item.value === 'number')) {
        out[item.variable_name] = String(item.value)
      }
    }
  }
  return out
}

export function planAmountNgn(plan: PlanDoc, interval: BillingInterval) {
  return interval === 'yearly' ? Number(plan.priceYearly || 0) : Number(plan.priceMonthly || 0)
}

function addPeriod(interval: BillingInterval) {
  const end = new Date()
  if (interval === 'yearly') end.setFullYear(end.getFullYear() + 1)
  else end.setMonth(end.getMonth() + 1)
  return end
}

async function ownerContact(payload: Payload, organizationId: string) {
  const memberships = await payload.find({
    collection: 'idstudio-memberships',
    where: {
      and: [
        { organization: { equals: organizationId } },
        { role: { equals: 'ORGANIZATION_OWNER' } },
        { status: { equals: 'active' } },
      ],
    },
    depth: 1,
    limit: 1,
    overrideAccess: true,
  })
  const user = memberships.docs[0]?.user
  if (user && typeof user === 'object') {
    return {
      email: String((user as { email?: string }).email || ''),
      name: String((user as { fullName?: string }).fullName || 'there'),
    }
  }
  const userId = relId(user)
  if (!userId) return { email: '', name: 'there' }
  const found = await payload.findByID({ collection: 'users', id: userId, overrideAccess: true })
  return {
    email: String(found.email || ''),
    name: String((found as { fullName?: string }).fullName || 'there'),
  }
}

export async function fulfillIdStudioPayment(payload: Payload, reference: string) {
  const verified = await verifyTransaction(reference)
  if (verified.data.status !== 'success') {
    return { ok: false as const, status: verified.data.status, reference }
  }
  if ((verified.data.currency || 'NGN').toUpperCase() !== 'NGN') {
    throw new Error('Unexpected payment currency')
  }

  const meta = readPaystackMetadata(verified.data.metadata)
  const organizationId = meta.organizationId
  const planKey = meta.planKey
  const interval = (meta.interval === 'yearly' ? 'yearly' : 'monthly') as BillingInterval
  if (!organizationId || !planKey) {
    throw new Error('Payment metadata is missing the workspace or plan')
  }

  const plans = await payload.find({
    collection: 'idstudio-subscription-plans',
    where: { key: { equals: planKey } },
    limit: 1,
    overrideAccess: true,
  })
  const plan = plans.docs[0] as PlanDoc | undefined
  if (!plan) throw new Error('Plan not found')

  const expectedKobo = Math.round(planAmountNgn(plan, interval) * 100)
  if (verified.data.amount !== expectedKobo) {
    throw new Error('Paid amount does not match the selected plan')
  }

  const subs = await payload.find({
    collection: 'idstudio-subscriptions',
    where: { organization: { equals: organizationId } },
    sort: '-updatedAt',
    limit: 1,
    overrideAccess: true,
  })
  const sub = subs.docs[0]
  if (!sub) throw new Error('Subscription not found')

  const previous = ((sub as { metadata?: SubMeta }).metadata || {}) as SubMeta
  if (previous.lastReference === reference) {
    return { ok: true as const, alreadyFulfilled: true, reference, planKey, interval }
  }

  const periodEnd = addPeriod(interval)
  const amountNgn = expectedKobo / 100
  const payments = [...(previous.payments || []), {
    reference,
    planKey,
    interval,
    amountNgn,
    paidAt: verified.data.paid_at || new Date().toISOString(),
  }].slice(-20)

  await payload.update({
    collection: 'idstudio-subscriptions',
    id: sub.id,
    data: {
      plan: plan.id,
      status: 'active',
      currentPeriodEnd: periodEnd.toISOString(),
      providerCustomerId: reference,
      metadata: {
        ...previous,
        lastReference: reference,
        pendingReference: null,
        pendingPlanKey: null,
        pendingInterval: null,
        pendingAmountKobo: null,
        interval,
        payments,
      },
    },
    overrideAccess: true,
  })

  await payload.update({
    collection: 'idstudio-organizations',
    id: organizationId,
    data: { status: 'active' },
    overrideAccess: true,
  })

  const org = await payload.findByID({
    collection: 'idstudio-organizations',
    id: organizationId,
    overrideAccess: true,
  })
  const owner = await ownerContact(payload, organizationId)
  if (owner.email) {
    await sendPaymentReceiptEmail({
      to: owner.email,
      name: owner.name,
      organizationName: String((org as { name?: string }).name || 'your organization'),
      planName: String(plan.name || planKey),
      interval,
      amountNgn,
      reference,
      periodEnd: periodEnd.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }),
    })
  }

  return {
    ok: true as const,
    alreadyFulfilled: false,
    reference,
    planKey,
    interval,
    amountLabel: formatNgn(amountNgn),
  }
}
