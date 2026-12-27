export interface CardBindContext {
  employee: {
    name: string
    id: string
    jobTitle: string
    department: string
    email: string
    phone: string
    address: string
    emergencyContact: string
    photoUrl: string
    signatureUrl: string
    custom: Record<string, string>
  }
  org: {
    name: string
    address: string
    phone: string
    email: string
    website: string
    logoUrl: string
    authorizedSignatureUrl: string
    authorizedOfficerName: string
  }
  card: {
    number: string
    issued: string
    expiry: string
    verifyUrl: string
  }
}

const TOKEN = /\{\{\s*([a-z0-9_.]+)\s*\}\}/gi

export function resolveBinding(binding: string | undefined, ctx: CardBindContext): string {
  if (!binding) return ''
  switch (binding) {
    case 'employee.name':
      return ctx.employee.name
    case 'employee.id':
      return ctx.employee.id
    case 'employee.job_title':
      return ctx.employee.jobTitle
    case 'employee.department':
      return ctx.employee.department
    case 'employee.email':
      return ctx.employee.email
    case 'employee.phone':
      return ctx.employee.phone
    case 'employee.address':
      return ctx.employee.address
    case 'employee.emergency_contact':
      return ctx.employee.emergencyContact
    case 'employee.photo':
      return ctx.employee.photoUrl
    case 'employee.signature':
      return ctx.employee.signatureUrl
    case 'org.name':
      return ctx.org.name
    case 'org.authorized_signature':
      return ctx.org.authorizedSignatureUrl
    case 'org.authorized_officer':
      return ctx.org.authorizedOfficerName
    case 'org.address':
      return ctx.org.address
    case 'org.phone':
      return ctx.org.phone
    case 'org.email':
      return ctx.org.email
    case 'org.website':
      return ctx.org.website
    case 'org.logo':
      return ctx.org.logoUrl
    case 'card.number':
      return ctx.card.number
    case 'card.issued':
      return ctx.card.issued
    case 'card.expiry':
      return ctx.card.expiry
    case 'card.verify_url':
      return ctx.card.verifyUrl
    default:
      if (binding.startsWith('employee.custom.')) {
        return ctx.employee.custom?.[binding.slice('employee.custom.'.length)] || ''
      }
      return ''
  }
}

export function resolveImageSource(binding: string | undefined, content: string | undefined, ctx: CardBindContext): string {
  if (binding === 'employee.signature') return ctx.employee.signatureUrl
  if (binding === 'org.authorized_signature') return ctx.org.authorizedSignatureUrl
  if (binding === 'employee.photo') return ctx.employee.photoUrl
  if (binding === 'org.logo') return ctx.org.logoUrl
  return content || ''
}

export function resolveText(
  content: string | undefined,
  binding: string | undefined,
  ctx: CardBindContext,
  placeholder?: string,
): string {
  if (binding) {
    const bound = resolveBinding(binding, ctx)
    if (bound) return bound
  }
  const fill = (raw: string) => raw.replace(TOKEN, (_, key: string) => resolveBinding(key, ctx) || '')
  const fromContent = fill(content || '').trim()
  if (fromContent) return fromContent
  return fill(placeholder || '').trim()
}

export function formatCardDate(value?: string | null): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${d.getFullYear()}`
}
