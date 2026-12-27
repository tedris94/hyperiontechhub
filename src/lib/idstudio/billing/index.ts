import { isPaystackConfigured } from '@/lib/paystack'

export interface BillingCustomer {
  organizationId: string
  providerCustomerId?: string
}

export interface BillingCheckoutInput {
  organizationId: string
  planKey: string
  successUrl: string
  cancelUrl: string
}

export interface BillingProvider {
  name: string
  createCheckoutSession(input: BillingCheckoutInput): Promise<{ url: string }>
  syncSubscription?(organizationId: string): Promise<void>
}

/** Used only when Paystack keys are absent. Checkout API refuses to start without Paystack. */
export class NullBillingProvider implements BillingProvider {
  name = 'null'
  async createCheckoutSession(input: BillingCheckoutInput): Promise<{ url: string }> {
    return { url: `${input.successUrl}?billing=unconfigured&plan=${encodeURIComponent(input.planKey)}` }
  }
}

export class PaystackBillingProvider implements BillingProvider {
  name = 'paystack'
  async createCheckoutSession(input: BillingCheckoutInput): Promise<{ url: string }> {
    return { url: `${input.successUrl}?plan=${encodeURIComponent(input.planKey)}` }
  }
}

let provider: BillingProvider | null = null

export function getBillingProvider(): BillingProvider {
  if (!provider) provider = isPaystackConfigured() ? new PaystackBillingProvider() : new NullBillingProvider()
  return provider
}

export function setBillingProvider(next: BillingProvider) {
  provider = next
}
