import { hasCapability, capabilitiesForRoleSlug } from '@/lib/capabilities'

export type EmployeeStatus = 'onboarding' | 'active' | 'on_leave' | 'terminated'
export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'intern'
export type LeaveType = 'annual' | 'sick' | 'unpaid' | 'other'
export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'

export type OnboardingTask = {
  id?: string | null
  title: string
  dueDate?: string | null
  completed?: boolean | null
  completedAt?: string | null
}

export const EMPLOYEE_STATUS_LABELS: Record<EmployeeStatus, string> = {
  onboarding: 'Onboarding',
  active: 'Active',
  on_leave: 'On leave',
  terminated: 'Terminated',
}

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  intern: 'Intern',
}

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  annual: 'Annual leave',
  sick: 'Sick leave',
  unpaid: 'Unpaid leave',
  other: 'Other',
}

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

export const DEFAULT_ONBOARDING_TASKS: Array<{ title: string }> = [
  { title: 'Sign employment contract' },
  { title: 'Submit ID and bank details' },
  { title: 'Receive laptop / equipment' },
  { title: 'Complete security & access setup' },
  { title: 'Meet manager and team introduction' },
  { title: 'Review company handbook' },
]

export function canManageHr(role: string | undefined, capabilities?: string[]): boolean {
  if (capabilities) return hasCapability(capabilities, 'hr.manage')
  return hasCapability(capabilitiesForRoleSlug(role), 'hr.manage')
}

export function toEmployeeResponse(doc: {
  id: number | string
  fullName: string
  email: string
  phone?: string | null
  employeeCode?: string | null
  jobTitle: string
  department: string
  employmentType?: EmploymentType | null
  status?: EmployeeStatus | null
  startDate: string
  endDate?: string | null
  application?: { id?: number | string } | number | null
  user?: { id?: number | string } | number | null
  manager?: { id?: number | string; fullName?: string } | number | null
  workLocation?: string | null
  baseSalary?: number | null
  currency?: string | null
  bankName?: string | null
  bankAccount?: string | null
  bankCode?: string | null
  hourlyRate?: number | null
  notes?: string | null
  onboardingTasks?: OnboardingTask[] | null
  createdAt: string
  updatedAt?: string
}) {
  const manager =
    doc.manager && typeof doc.manager === 'object'
      ? { id: doc.manager.id, fullName: doc.manager.fullName ?? '' }
      : doc.manager
        ? { id: doc.manager, fullName: '' }
        : null

  const applicationId =
    doc.application && typeof doc.application === 'object'
      ? doc.application.id
      : (doc.application ?? null)

  const userId =
    doc.user && typeof doc.user === 'object' ? doc.user.id : (doc.user ?? null)

  const tasks = Array.isArray(doc.onboardingTasks) ? doc.onboardingTasks : []
  const completedTasks = tasks.filter((t) => t.completed).length

  return {
    id: doc.id,
    fullName: doc.fullName,
    email: doc.email,
    phone: doc.phone ?? '',
    employeeCode: doc.employeeCode ?? '',
    jobTitle: doc.jobTitle,
    department: doc.department,
    employmentType: (doc.employmentType ?? 'full_time') as EmploymentType,
    status: (doc.status ?? 'onboarding') as EmployeeStatus,
    startDate: doc.startDate,
    endDate: doc.endDate ?? null,
    applicationId,
    userId,
    manager,
    workLocation: doc.workLocation ?? '',
    baseSalary: doc.baseSalary ?? 0,
    currency: doc.currency ?? 'NGN',
    bankName: doc.bankName ?? '',
    bankAccount: doc.bankAccount ?? '',
    bankCode: doc.bankCode ?? '',
    hourlyRate: doc.hourlyRate ?? null,
    notes: doc.notes ?? '',
    onboardingTasks: tasks,
    onboardingProgress: {
      completed: completedTasks,
      total: tasks.length,
    },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? doc.createdAt,
  }
}

export function toLeaveResponse(doc: {
  id: number | string
  employee?:
    | { id?: number | string; fullName?: string; email?: string; department?: string }
    | number
    | null
  leaveType?: LeaveType | null
  startDate: string
  endDate: string
  reason?: string | null
  status?: LeaveStatus | null
  decisionNote?: string | null
  decidedBy?: string | null
  decidedAt?: string | null
  createdAt: string
  updatedAt?: string
}) {
  const employee =
    doc.employee && typeof doc.employee === 'object'
      ? {
          id: doc.employee.id,
          fullName: doc.employee.fullName ?? '',
          email: doc.employee.email ?? '',
          department: doc.employee.department ?? '',
        }
      : doc.employee
        ? { id: doc.employee, fullName: '', email: '', department: '' }
        : null

  return {
    id: doc.id,
    employee,
    leaveType: (doc.leaveType ?? 'annual') as LeaveType,
    startDate: doc.startDate,
    endDate: doc.endDate,
    reason: doc.reason ?? '',
    status: (doc.status ?? 'pending') as LeaveStatus,
    decisionNote: doc.decisionNote ?? '',
    decidedBy: doc.decidedBy ?? '',
    decidedAt: doc.decidedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? doc.createdAt,
  }
}
