export const IDSTUDIO_PLANS = [
  {
    key: 'starter',
    name: 'Starter',
    desc: 'Schools, churches, and small teams',
    employeeLimit: 50,
    priceMonthly: 6500,
    priceYearly: 62400,
    features: ['50 cardholders', 'Designer + Nigerian reverse', 'QR verification', 'PNG/PDF export', 'Email support'],
    highlight: false,
  },
  {
    key: 'professional',
    name: 'Professional',
    desc: 'Growing companies and campuses',
    employeeLimit: 500,
    priceMonthly: 12500,
    priceYearly: 120000,
    features: ['500 cardholders', 'All templates + Arabic fonts', 'Bulk CSV generation', 'Signatures + custom fields', 'Priority support'],
    highlight: true,
  },
  {
    key: 'business',
    name: 'Business',
    desc: 'Multi-branch organizations',
    employeeLimit: -1,
    priceMonthly: 25000,
    priceYearly: 240000,
    features: ['Unlimited cardholders', 'Multiple admins', 'Brand kit + print sheets', 'Yearly billing available', 'Phone support'],
    highlight: false,
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    desc: 'Government and dedicated rollout',
    employeeLimit: -1,
    priceMonthly: 0,
    priceYearly: 0,
    features: ['Dedicated onboarding', 'Custom card programme', 'Workspace provisioning', 'SLA options', 'Named support'],
    highlight: false,
  },
] as const

export function yearlyMonthlyEquivalent(priceYearly: number) {
  return Math.round(priceYearly / 12)
}

export function formatNgn(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`
}
