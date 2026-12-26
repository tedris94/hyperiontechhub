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

/** No-op provider until Paystack/Stripe is wired. */
export class NullBillingProvider implements BillingProvider {
  name = 'null'
  async createCheckoutSession(input: BillingCheckoutInput): Promise<{ url: string }> {
    return { url: `${input.successUrl}?billing=noop&plan=${encodeURIComponent(input.planKey)}` }
  }
}

let provider: BillingProvider | null = null

export function getBillingProvider(): BillingProvider {
  if (!provider) provider = new NullBillingProvider()
  return provider
}

export function setBillingProvider(next: BillingProvider) {
  provider = next
}
