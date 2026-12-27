import type { Payload } from 'payload'

export type HrCollection =
  | 'employees'
  | 'leave-requests'
  | 'attendance-records'
  | 'performance-reviews'
  | 'payroll-runs'
  | 'payslips'

/** Narrow helper until `payload generate:types` includes HR collections. */
export type HrPayload = Payload

export function hrPayload(payload: Payload): HrPayload {
  return payload
}

export async function hrFind(
  payload: Payload,
  args: {
    collection: HrCollection
    where?: Record<string, unknown>
    limit?: number
    sort?: string
    depth?: number
  },
) {
  return (payload as Payload).find({
    ...(args as object),
    overrideAccess: true,
  } as Parameters<Payload['find']>[0])
}

export async function hrFindByID(
  payload: Payload,
  args: {
    collection: HrCollection
    id: number | string
    depth?: number
  },
) {
  return (payload as Payload).findByID({
    ...(args as object),
    overrideAccess: true,
  } as Parameters<Payload['findByID']>[0])
}

export async function hrCreate(
  payload: Payload,
  args: {
    collection: HrCollection
    data: Record<string, unknown>
    depth?: number
  },
) {
  return (payload as Payload).create({
    ...(args as object),
    overrideAccess: true,
  } as Parameters<Payload['create']>[0])
}

export async function hrUpdate(
  payload: Payload,
  args: {
    collection: HrCollection
    id: number | string
    data: Record<string, unknown>
    depth?: number
  },
) {
  return (payload as Payload).update({
    ...(args as object),
    overrideAccess: true,
  } as Parameters<Payload['update']>[0])
}

export async function hrDelete(
  payload: Payload,
  args: { collection: HrCollection; id: number | string },
) {
  return (payload as Payload).delete({
    ...(args as object),
    overrideAccess: true,
  } as Parameters<Payload['delete']>[0])
}
