import type { Payload, Where } from 'payload'
import type { IdStudioCollection } from '@/lib/idstudio/collections'

type AnyData = Record<string, unknown>

export async function idsFind(
  payload: Payload,
  collection: IdStudioCollection,
  args: {
    where?: Where
    limit?: number
    page?: number
    sort?: string
    depth?: number
    overrideAccess?: boolean
  },
) {
  return payload.find({
    collection: collection as 'users',
    ...args,
  } as never)
}

export async function idsFindByID(
  payload: Payload,
  collection: IdStudioCollection,
  id: string | number,
  args: { depth?: number; overrideAccess?: boolean } = {},
) {
  return payload.findByID({
    collection: collection as 'users',
    id,
    ...args,
  } as never)
}

export async function idsCreate(payload: Payload, collection: IdStudioCollection, data: AnyData) {
  return payload.create({
    collection: collection as 'users',
    data: data as never,
    overrideAccess: true,
  } as never)
}

export async function idsUpdate(
  payload: Payload,
  collection: IdStudioCollection,
  id: string | number,
  data: AnyData,
) {
  return payload.update({
    collection: collection as 'users',
    id,
    data: data as never,
    overrideAccess: true,
  } as never)
}
