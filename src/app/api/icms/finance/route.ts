import { NextRequest, NextResponse } from 'next/server'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { getCurrentUser } from '@/lib/auth'
import {
  accessHasCapability,
  resolveIcmsAccess,
  type IcmsAccess,
  type IcmsCapability,
} from '@/lib/icms/access'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Waqf + donations management actions (capability 'waqf' / 'finance').
 * Everything is scoped to the tenant resolved from `tenantSlug`.
 */

const WAQF_STATUSES = ['Active', 'Paused', 'Completed', 'Archived'] as const
const DONATION_STATUSES = ['Completed', 'Pending', 'Failed'] as const

type Payload = Awaited<ReturnType<typeof getPayloadSingleton>>

function can(access: IcmsAccess, cap: IcmsCapability): boolean {
  return access.isAdmin || accessHasCapability(access, cap)
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function progressFor(raised: number, goal: number, previous = 0): number {
  if (goal > 0) return Math.max(0, Math.min(100, Math.round((raised / goal) * 100)))
  return previous
}

function parseUpdates(text: unknown): { date?: string; note: string }[] {
  if (typeof text !== 'string') return []
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      // Optional "YYYY-MM-DD | note" prefix
      const m = line.match(/^(\d{4}-\d{2}-\d{2})\s*\|\s*(.+)$/)
      return m ? { date: new Date(`${m[1]}T12:00:00Z`).toISOString(), note: m[2] } : { note: line }
    })
}

async function loadWaqf(payload: Payload, tenantId: number | string, id: unknown) {
  const doc = await payload.findByID({ collection: 'icms-waqf-projects', id: id as number, overrideAccess: true })
  const t = (doc as { tenant?: unknown }).tenant
  const tid = typeof t === 'object' && t ? (t as { id?: unknown }).id : t
  if (!doc || String(tid) !== String(tenantId)) return null
  return doc as unknown as Record<string, unknown>
}

async function creditWaqf(payload: Payload, tenantId: number | string, id: unknown, delta: number) {
  const doc = await loadWaqf(payload, tenantId, id)
  if (!doc) throw new Error('Waqf project not found')
  const goal = num(doc.goalAmount)
  const raised = Math.max(0, num(doc.raisedAmount) + delta)
  return payload.update({
    collection: 'icms-waqf-projects',
    id: id as number,
    data: { raisedAmount: raised, progress: progressFor(raised, goal, num(doc.progress)) },
    overrideAccess: true,
  })
}

export async function POST(req: NextRequest) {
  try {
    if (!isPayloadEnabled()) {
      return NextResponse.json({ error: 'Payload disabled' }, { status: 503 })
    }
    const user = await getCurrentUser(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = (await req.json()) as Record<string, unknown>
    const action = String(body.action || '')
    const tenantSlug = String(body.tenantSlug || '')
    if (!tenantSlug || !action) {
      return NextResponse.json({ error: 'tenantSlug and action are required' }, { status: 400 })
    }
    const access = await resolveIcmsAccess(user, tenantSlug)
    if (!access) return NextResponse.json({ error: 'Forbidden for this tenant' }, { status: 403 })
    const tenantId = access.tenant.id
    const payload = await getPayloadSingleton()
    const data = (body.data as Record<string, unknown>) || {}

    // ───────────────────────── Waqf ─────────────────────────
    if (action.startsWith('waqf-')) {
      if (!can(access, 'waqf')) {
        return NextResponse.json({ error: 'Your role cannot manage Waqf' }, { status: 403 })
      }

      if (action === 'waqf-save') {
        const goal = Math.max(0, num(data.goalAmount))
        const raisedRaw = data.raisedAmount === '' || data.raisedAmount == null ? null : Math.max(0, num(data.raisedAmount))
        const status = WAQF_STATUSES.includes(String(data.status) as never) ? String(data.status) : 'Active'
        const prev = body.id ? await loadWaqf(payload, tenantId, body.id) : null
        if (body.id && !prev) return NextResponse.json({ error: 'Not found' }, { status: 404 })
        const raised = raisedRaw ?? (prev ? num(prev.raisedAmount) : 0)
        const manualProgress = Math.max(0, Math.min(100, num(data.progress, prev ? num(prev.progress) : 0)))
        const doc = {
          tenant: tenantId,
          title: String(data.title || '').trim(),
          summary: String(data.summary || ''),
          description: String(data.description || ''),
          status,
          goalAmount: goal > 0 ? goal : null,
          raisedAmount: raised,
          progress: goal > 0 ? progressFor(raised, goal) : manualProgress,
          updates: parseUpdates(data.updatesText),
        }
        if (!doc.title) return NextResponse.json({ error: 'Title is required' }, { status: 400 })
        const saved = body.id
          ? await payload.update({ collection: 'icms-waqf-projects', id: body.id as number, data: doc as never, overrideAccess: true })
          : await payload.create({ collection: 'icms-waqf-projects', data: doc as never, overrideAccess: true })
        return NextResponse.json({ ok: true, doc: saved })
      }

      if (action === 'waqf-contribute') {
        const amount = num(body.amount)
        if (!amount) return NextResponse.json({ error: 'Enter an amount' }, { status: 400 })
        const doc = await creditWaqf(payload, tenantId, body.id, amount)
        return NextResponse.json({ ok: true, doc })
      }

      if (action === 'waqf-reset') {
        // One project when id given, otherwise every project in this tenant.
        const where = body.id
          ? { and: [{ tenant: { equals: tenantId } }, { id: { equals: body.id } }] }
          : { tenant: { equals: tenantId } }
        const res = await payload.update({
          collection: 'icms-waqf-projects',
          where: where as never,
          data: { raisedAmount: 0, progress: 0 },
          overrideAccess: true,
        })
        return NextResponse.json({ ok: true, count: res.docs.length })
      }

      if (action === 'waqf-status') {
        const status = String(body.status || '')
        if (!WAQF_STATUSES.includes(status as never)) {
          return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
        }
        const prev = await loadWaqf(payload, tenantId, body.id)
        if (!prev) return NextResponse.json({ error: 'Not found' }, { status: 404 })
        const doc = await payload.update({
          collection: 'icms-waqf-projects',
          id: body.id as number,
          data: { status },
          overrideAccess: true,
        })
        return NextResponse.json({ ok: true, doc })
      }

      return NextResponse.json({ error: 'Unknown waqf action' }, { status: 400 })
    }

    // ─────────────────────── Donations ───────────────────────
    if (action.startsWith('donation')) {
      if (!can(access, 'finance')) {
        return NextResponse.json({ error: 'Your role cannot manage donations' }, { status: 403 })
      }

      if (action === 'donation-save') {
        const status = DONATION_STATUSES.includes(String(data.status) as never) ? String(data.status) : 'Completed'
        const amount = num(data.amount)
        const donor = String(data.donor || '').trim()
        const fund = String(data.fund || '').trim()
        if (!donor || !fund || amount <= 0) {
          return NextResponse.json({ error: 'Donor, fund and a positive amount are required' }, { status: 400 })
        }
        const donatedAt = data.donatedAt
          ? new Date(`${String(data.donatedAt).slice(0, 10)}T12:00:00Z`).toISOString()
          : new Date().toISOString()
        const record = {
          tenant: tenantId,
          donor,
          amount,
          fund,
          status,
          donatedAt,
          reference: String(data.reference || '').trim() || undefined,
        }

        let saved
        if (body.id) {
          const existing = await payload.findByID({ collection: 'icms-donations', id: body.id as number, overrideAccess: true })
          const t = (existing as { tenant?: unknown }).tenant
          const tid = typeof t === 'object' && t ? (t as { id?: unknown }).id : t
          if (!existing || String(tid) !== String(tenantId)) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 })
          }
          saved = await payload.update({ collection: 'icms-donations', id: body.id as number, data: record as never, overrideAccess: true })
        } else {
          saved = await payload.create({
            collection: 'icms-donations',
            data: { ...record, reference: record.reference || `manual_${Date.now()}` } as never,
            overrideAccess: true,
          })
          // Optionally credit a Waqf project (needs the waqf capability too).
          if (body.waqfProjectId && status === 'Completed') {
            if (!can(access, 'waqf')) {
              return NextResponse.json(
                { error: 'Donation saved, but your role cannot credit Waqf projects.', doc: saved },
                { status: 403 },
              )
            }
            await creditWaqf(payload, tenantId, body.waqfProjectId, amount)
          }
        }
        return NextResponse.json({ ok: true, doc: saved })
      }

      const ids = Array.isArray(body.ids) ? (body.ids as unknown[]).filter((x) => x != null && x !== '') : []

      if (action === 'donation-set-status') {
        const status = String(body.status || '')
        if (!DONATION_STATUSES.includes(status as never) || !ids.length) {
          return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
        }
        const res = await payload.update({
          collection: 'icms-donations',
          where: { and: [{ tenant: { equals: tenantId } }, { id: { in: ids } }] } as never,
          data: { status: status as (typeof DONATION_STATUSES)[number] },
          overrideAccess: true,
        })
        return NextResponse.json({ ok: true, count: res.docs.length })
      }

      if (action === 'donation-delete') {
        if (!ids.length) return NextResponse.json({ error: 'Nothing selected' }, { status: 400 })
        const res = await payload.delete({
          collection: 'icms-donations',
          where: { and: [{ tenant: { equals: tenantId } }, { id: { in: ids } }] } as never,
          overrideAccess: true,
        })
        return NextResponse.json({ ok: true, count: res.docs.length })
      }

      if (action === 'donations-clear') {
        const scope = String(body.scope || '')
        if (!['all', 'pending', 'failed'].includes(scope)) {
          return NextResponse.json({ error: 'Invalid scope' }, { status: 400 })
        }
        const where =
          scope === 'all'
            ? { tenant: { equals: tenantId } }
            : { and: [{ tenant: { equals: tenantId } }, { status: { equals: scope === 'pending' ? 'Pending' : 'Failed' } }] }
        const res = await payload.delete({ collection: 'icms-donations', where: where as never, overrideAccess: true })
        let waqfReset = 0
        if (scope === 'all' && body.resetWaqf) {
          if (!can(access, 'waqf')) {
            return NextResponse.json(
              { error: 'Donations cleared, but your role cannot reset Waqf totals.', count: res.docs.length },
              { status: 403 },
            )
          }
          const r = await payload.update({
            collection: 'icms-waqf-projects',
            where: { tenant: { equals: tenantId } } as never,
            data: { raisedAmount: 0, progress: 0 },
            overrideAccess: true,
          })
          waqfReset = r.docs.length
        }
        return NextResponse.json({ ok: true, count: res.docs.length, waqfReset })
      }

      return NextResponse.json({ error: 'Unknown donation action' }, { status: 400 })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (e) {
    console.error('[icms/finance POST]', e)
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Request failed' }, { status: 500 })
  }
}
