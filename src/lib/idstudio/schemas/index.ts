/** Lightweight validators without requiring zod at build time for Payload-only paths.
 * Prefer installing `zod` for richer validation; these helpers keep Phase 1 unblocked.
 */

export type DesignElementType = 'text' | 'image' | 'shape' | 'qr' | 'logo' | 'photo' | 'barcode' | 'line'

export interface DesignElement {
  id: string
  type: DesignElementType
  x: number
  y: number
  width: number
  height: number
  rotation?: number
  opacity?: number
  content?: string
  binding?: string
  placeholder?: string
  fontSize?: number
  fontWeight?: string | number
  fontFamily?: string
  color?: string
  bgColor?: string
  borderRadius?: number
  align?: string
  direction?: 'ltr' | 'rtl'
  locked?: boolean
  visible?: boolean
  zIndex?: number
}

export interface DesignDocument {
  version: number
  canvas: { width: number; height: number; unit?: 'mm' | 'px' }
  front: DesignElement[]
  back: DesignElement[]
}

const ELEMENT_TYPES = new Set(['text', 'image', 'shape', 'qr', 'logo', 'photo', 'barcode', 'line'])

export function isDesignElement(value: unknown): value is DesignElement {
  if (!value || typeof value !== 'object') return false
  const v = value as DesignElement
  return (
    typeof v.id === 'string' &&
    ELEMENT_TYPES.has(v.type) &&
    typeof v.x === 'number' &&
    typeof v.y === 'number' &&
    typeof v.width === 'number' &&
    typeof v.height === 'number'
  )
}

export function isDesignDocument(value: unknown): value is DesignDocument {
  if (!value || typeof value !== 'object') return false
  const v = value as DesignDocument
  return (
    typeof v.version === 'number' &&
    Array.isArray(v.front) &&
    Array.isArray(v.back) &&
    v.front.every(isDesignElement) &&
    v.back.every(isDesignElement) &&
    !!v.canvas &&
    typeof v.canvas.width === 'number' &&
    typeof v.canvas.height === 'number'
  )
}

export const DYNAMIC_FIELDS = [
  { binding: 'employee.name', label: 'Employee name' },
  { binding: 'employee.id', label: 'Employee ID' },
  { binding: 'employee.job_title', label: 'Job title' },
  { binding: 'employee.department', label: 'Department' },
  { binding: 'employee.email', label: 'Email' },
  { binding: 'employee.phone', label: 'Phone' },
  { binding: 'employee.address', label: 'Address' },
  { binding: 'employee.emergency_contact', label: 'Emergency / next of kin' },
  { binding: 'employee.photo', label: 'Photo' },
  { binding: 'employee.signature', label: 'Holder signature' },
  { binding: 'org.authorized_signature', label: 'Authorised signature' },
  { binding: 'org.authorized_officer', label: 'Authorised officer' },
  { binding: 'org.name', label: 'Organization name' },
  { binding: 'org.address', label: 'Organization address' },
  { binding: 'org.phone', label: 'Organization phone' },
  { binding: 'org.email', label: 'Organization email' },
  { binding: 'org.website', label: 'Organization website' },
  { binding: 'card.number', label: 'Card number' },
  { binding: 'card.issued', label: 'Issue date' },
  { binding: 'card.expiry', label: 'Expiry date' },
  { binding: 'card.verify_url', label: 'Verification URL' },
] as const

export function parseEmployeeCreate(body: unknown): {
  ok: true
  data: {
    employeeNumber: string
    firstName: string
    lastName: string
    middleName?: string
    email?: string
    phone?: string
    jobTitle?: string
    employmentType?: string
    dateJoined?: string
    address?: string
    emergencyContact?: string
    departmentId?: string
    branchId?: string
    customFields?: Record<string, unknown>
  }
} | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Invalid body' }
  const b = body as Record<string, unknown>
  if (typeof b.employeeNumber !== 'string' || !b.employeeNumber.trim()) {
    return { ok: false, error: 'employeeNumber is required' }
  }
  if (typeof b.firstName !== 'string' || !b.firstName.trim()) {
    return { ok: false, error: 'firstName is required' }
  }
  if (typeof b.lastName !== 'string' || !b.lastName.trim()) {
    return { ok: false, error: 'lastName is required' }
  }
  return {
    ok: true,
    data: {
      employeeNumber: b.employeeNumber.trim(),
      firstName: b.firstName.trim(),
      lastName: b.lastName.trim(),
      middleName: typeof b.middleName === 'string' ? b.middleName : undefined,
      email: typeof b.email === 'string' ? b.email : undefined,
      phone: typeof b.phone === 'string' ? b.phone : undefined,
      jobTitle: typeof b.jobTitle === 'string' ? b.jobTitle : undefined,
      employmentType: typeof b.employmentType === 'string' ? b.employmentType : undefined,
      dateJoined: typeof b.dateJoined === 'string' ? b.dateJoined : undefined,
      address: typeof b.address === 'string' ? b.address : undefined,
      emergencyContact: typeof b.emergencyContact === 'string' ? b.emergencyContact : undefined,
      departmentId: typeof b.departmentId === 'string' ? b.departmentId : undefined,
      branchId: typeof b.branchId === 'string' ? b.branchId : undefined,
      customFields:
        b.customFields && typeof b.customFields === 'object'
          ? (b.customFields as Record<string, unknown>)
          : undefined,
    },
  }
}

export function slugifyOrg(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
}
