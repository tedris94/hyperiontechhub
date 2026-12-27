import type { TenantContext } from '@/lib/idstudio/tenant/context'
import { IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import {
  writeAuditLog,
  generateVerificationToken,
  generateCardNumber,
  findOrgOwnedById,
  toId,
  asRelId,
} from '@/lib/idstudio/services/audit'
import { getJobQueue, registerJobHandler } from '@/lib/idstudio/queue'
import { getVerifyBaseUrl, getAppUrl } from '@/lib/idstudio/config/env'
import { isDesignDocument, type DesignDocument } from '@/lib/idstudio/schemas'
import { STARTER_DESIGN, designUsesLegacyBack, ensureCompleteDesign } from '@/lib/idstudio/designs'
import { formatCardDate, type CardBindContext } from '@/lib/idstudio/bindings'
import { flattenCustomFields } from '@/lib/idstudio/customFields'
import { renderCardPdf, renderSidePng } from '@/lib/idstudio/render'
import { storeAsset, readAssetBytes } from '@/lib/idstudio/services/assets'

function absUrl(url: string | undefined | null): string {
  if (!url) return ''
  if (/^https?:\/\//.test(url) || url.startsWith('data:')) return url
  const base = getAppUrl().replace(/\/idstudio$/, '')
  return `${base}${url.startsWith('/') ? url : `/${url}`}`
}

async function assetOrUrl(
  payload: TenantContext['payload'],
  asset: unknown,
  url: unknown,
  organizationId: string,
): Promise<string> {
  const assetId = toId(asset)
  if (assetId) {
    const bytes = await readAssetBytes(payload, assetId, organizationId)
    if (bytes) return `data:${bytes.mimeType};base64,${bytes.buffer.toString('base64')}`
  }
  return absUrl((url as string) || '')
}

async function buildBindContext(
  payload: TenantContext['payload'],
  organizationId: string,
  employee: Record<string, unknown>,
  card: { cardNumber: string; issueDate?: string; expiryDate?: string; token: string },
): Promise<CardBindContext> {
  const org = await payload.findByID({
    collection: 'idstudio-organizations',
    id: organizationId,
    overrideAccess: true,
  })
  const kits = await payload.find({
    collection: 'idstudio-brand-kits',
    where: { organization: { equals: organizationId } },
    limit: 1,
    overrideAccess: true,
  })
  const brand = (kits.docs[0] || {}) as unknown as Record<string, unknown>
  const deptRaw = employee.department
  let department = ''
  if (deptRaw && typeof deptRaw === 'object' && 'name' in (deptRaw as object)) {
    department = String((deptRaw as { name?: string }).name || '')
  } else if (deptRaw) {
    try {
      const dept = await payload.findByID({
        collection: 'idstudio-departments',
        id: String(toId(deptRaw)),
        overrideAccess: true,
      })
      department = String((dept as { name?: string })?.name || '')
    } catch {
      department = ''
    }
  }
  return {
    employee: {
      name: String(employee.displayName || `${employee.firstName || ''} ${employee.lastName || ''}`.trim()),
      id: String(employee.employeeNumber || ''),
      jobTitle: String(employee.jobTitle || ''),
      department,
      email: String(employee.email || ''),
      phone: String(employee.phone || ''),
      address: String(employee.address || ''),
      emergencyContact: String(employee.emergencyContact || ''),
      photoUrl: await assetOrUrl(payload, employee.photo, employee.photoUrl, organizationId),
      signatureUrl: await assetOrUrl(payload, employee.holderSignature, employee.holderSignatureUrl, organizationId),
      custom: flattenCustomFields(employee.customFields),
    },
    org: {
      name: String((org as { name?: string })?.name || ''),
      address: String((org as { address?: string })?.address || ''),
      phone: String((org as { phone?: string })?.phone || ''),
      email: String((org as { email?: string })?.email || ''),
      website: String((org as { website?: string })?.website || ''),
      logoUrl: absUrl(String((brand.logoUrl as string) || (org as { logoUrl?: string })?.logoUrl || '')),
      authorizedSignatureUrl: await assetOrUrl(
        payload,
        (org as { authorizedSignature?: unknown }).authorizedSignature,
        (org as { authorizedSignatureUrl?: string }).authorizedSignatureUrl,
        organizationId,
      ),
      authorizedOfficerName: String((org as { authorizedOfficerName?: string })?.authorizedOfficerName || ''),
    },
    card: {
      number: card.cardNumber,
      issued: formatCardDate(card.issueDate),
      expiry: formatCardDate(card.expiryDate),
      verifyUrl: `${getVerifyBaseUrl()}/${card.token}`,
    },
  }
}

async function renderAndStoreCard(
  payload: TenantContext['payload'],
  organizationId: string,
  cardId: string,
  design: DesignDocument,
  bind: CardBindContext,
) {
  const front = await renderSidePng(design, 'front', bind)
  const back = await renderSidePng(design, 'back', bind)
  const pdf = await renderCardPdf(front, back)
  const frontAsset = await storeAsset(payload, {
    organizationId,
    kind: 'card-front',
    buffer: front,
    mimeType: 'image/png',
    extension: 'png',
  })
  const backAsset = await storeAsset(payload, {
    organizationId,
    kind: 'card-back',
    buffer: back,
    mimeType: 'image/png',
    extension: 'png',
  })
  const pdfAsset = await storeAsset(payload, {
    organizationId,
    kind: 'card-pdf',
    buffer: pdf,
    mimeType: 'application/pdf',
    extension: 'pdf',
  })
  await payload.update({
    collection: 'idstudio-id-cards',
    id: cardId,
    data: {
      frontAsset: asRelId(frontAsset.asset.id),
      backAsset: asRelId(backAsset.asset.id),
      pdfAsset: asRelId(pdfAsset.asset.id),
    },
    overrideAccess: true,
  })
}

async function processGeneration(generationId: string, organizationId: string) {
  const { getPayload } = await import('payload')
  const config = (await import('@payload-config')).default
  const payload = await getPayload({ config })
  const generation = await payload.findByID({
    collection: 'idstudio-id-card-generations',
    id: generationId,
    overrideAccess: true,
  })
  if (!generation) return
  await payload.update({
    collection: 'idstudio-id-card-generations',
    id: generationId,
    data: { status: 'PROCESSING' },
    overrideAccess: true,
  })
  const employeeIds = (generation.employeeIds as string[]) || []
  const cardIds: string[] = []
  const errors: { employeeId: string; error: string }[] = []
  let failed = 0
  const org = await payload.findByID({
    collection: 'idstudio-organizations',
    id: organizationId,
    overrideAccess: true,
  })
  const slug = (org as { slug?: string })?.slug || 'ORG'
  const templateId = toId(generation.template)
  const versions = await payload.find({
    collection: 'idstudio-template-versions',
    where: { template: { equals: templateId } },
    sort: '-version',
    limit: 1,
    overrideAccess: true,
  })
  const version = versions.docs[0]
  const loaded = version?.design && isDesignDocument(version.design) ? version.design : STARTER_DESIGN
  const complete = ensureCompleteDesign(loaded)
  const design = designUsesLegacyBack(complete) ? { ...complete, back: STARTER_DESIGN.back } : complete

  for (const employeeId of employeeIds) {
    try {
      const employee = await payload.findByID({
        collection: 'idstudio-employees',
        id: employeeId,
        depth: 1,
        overrideAccess: true,
      })
      if (!employee || toId((employee as { organization?: unknown }).organization) !== organizationId) {
        failed++
        errors.push({ employeeId, error: 'Employee not found' })
        continue
      }
      if (!version) {
        failed++
        errors.push({ employeeId, error: 'Template version missing' })
        continue
      }
      const token = generateVerificationToken()
      const cardNumber = generateCardNumber(slug)
      const issueDate = new Date().toISOString()
      const expiryDate = new Date(Date.now() + 365 * 86400000).toISOString()
      const bind = await buildBindContext(payload, organizationId, employee as unknown as Record<string, unknown>, {
        cardNumber,
        issueDate,
        expiryDate,
        token,
      })
      const card = await payload.create({
        collection: 'idstudio-id-cards',
        data: {
          organization: asRelId(organizationId),
          employee: asRelId(employeeId),
          template: asRelId(templateId),
          templateVersion: asRelId(version.id),
          cardNumber,
          verificationToken: token,
          status: 'ACTIVE',
          issueDate,
          expiryDate,
          snapshot: {
            employee: bind.employee,
            organization: bind.org,
            design,
            verificationUrl: bind.card.verifyUrl,
            cardNumber,
          },
        } as never,
        overrideAccess: true,
      })
      await renderAndStoreCard(payload, organizationId, String(card.id), design, bind)
      cardIds.push(String(card.id))
    } catch (e) {
      failed++
      errors.push({ employeeId, error: e instanceof Error ? e.message : 'Render failed' })
    }
  }
  await payload.update({
    collection: 'idstudio-id-card-generations',
    id: generationId,
    data: {
      status: failed && !cardIds.length ? 'FAILED' : 'COMPLETED',
      completed: cardIds.length,
      failed,
      cardIds,
      errorLog: errors,
    },
    overrideAccess: true,
  })
}

registerJobHandler('card.generate.bulk', async (job) => {
  await processGeneration(String(job.data.generationId), job.organizationId)
})

export async function startCardGeneration(
  ctx: TenantContext,
  input: { templateId: string; employeeIds: string[] },
) {
  if (!input.employeeIds?.length) {
    throw new IdStudioAuthError('Select at least one employee', 400, 'VALIDATION')
  }
  const template = await ctx.payload.findByID({
    collection: 'idstudio-templates',
    id: input.templateId,
    overrideAccess: true,
  })
  if (!template) throw new IdStudioAuthError('Template not found', 404, 'NOT_FOUND')
  const scope = (template as { scope?: string }).scope
  const tmplOrg = toId((template as { organization?: unknown }).organization)
  if (scope !== 'SYSTEM' && tmplOrg !== ctx.organizationId) {
    throw new IdStudioAuthError('Template not found', 404, 'TENANT_ISOLATION')
  }
  for (const id of input.employeeIds) {
    const emp = await findOrgOwnedById(ctx.payload, 'idstudio-employees', id, ctx.organizationId)
    if (!emp) throw new IdStudioAuthError('Employee not found', 404, 'TENANT_ISOLATION')
  }
  const generation = await ctx.payload.create({
    collection: 'idstudio-id-card-generations',
    data: {
      organization: asRelId(ctx.organizationId),
      template: asRelId(input.templateId),
      employeeIds: input.employeeIds,
      status: 'QUEUED',
      total: input.employeeIds.length,
      completed: 0,
      failed: 0,
    },
    overrideAccess: true,
  })
  const job = await getJobQueue().enqueue({
    name: 'card.generate.bulk',
    organizationId: ctx.organizationId,
    data: { generationId: String(generation.id) },
  })
  // Process immediately so cPanel/dev hosts do not depend on a later worker tick.
  await processGeneration(String(generation.id), ctx.organizationId)
  const fresh = await ctx.payload.findByID({
    collection: 'idstudio-id-card-generations',
    id: generation.id,
    overrideAccess: true,
  })
  await writeAuditLog(ctx, {
    action: 'CARD_GENERATED',
    resource: 'generation',
    resourceId: String(generation.id),
    metadata: { jobId: job.id, count: input.employeeIds.length },
  })
  return { generation: fresh, jobId: job.id }
}

export async function revokeCard(ctx: TenantContext, cardId: string, reason?: string) {
  const card = await findOrgOwnedById(ctx.payload, 'idstudio-id-cards', cardId, ctx.organizationId)
  if (!card) throw new IdStudioAuthError('Card not found', 404, 'NOT_FOUND')
  const updated = await ctx.payload.update({
    collection: 'idstudio-id-cards',
    id: cardId,
    data: {
      status: 'REVOKED',
      revokedAt: new Date().toISOString(),
      revokeReason: reason || 'Revoked by administrator',
    },
    overrideAccess: true,
  })
  await writeAuditLog(ctx, { action: 'CARD_REVOKED', resource: 'card', resourceId: cardId })
  return updated
}

export async function verifyCardToken(
  payload: TenantContext['payload'],
  token: string,
  meta?: { ip?: string; userAgent?: string },
) {
  const found = await payload.find({
    collection: 'idstudio-id-cards',
    where: { verificationToken: { equals: token } },
    limit: 1,
    depth: 2,
    overrideAccess: true,
  })
  const card = found.docs[0]
  if (!card) {
    return { result: 'NOT_FOUND' as const, public: null }
  }
  const status = (card as { status?: string }).status
  let result: 'VALID' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED' = 'VALID'
  if (status === 'REVOKED') result = 'REVOKED'
  else if (status === 'SUSPENDED' || status === 'LOST') result = 'SUSPENDED'
  else if (status === 'EXPIRED') result = 'EXPIRED'
  else {
    const expiry = (card as { expiryDate?: string }).expiryDate
    if (expiry && new Date(expiry).getTime() < Date.now()) result = 'EXPIRED'
  }

  const orgRaw = (card as { organization?: unknown }).organization
  const empRaw = (card as { employee?: unknown }).employee
  const org =
    orgRaw && typeof orgRaw === 'object'
      ? (orgRaw as Record<string, unknown>)
      : null
  const employee =
    empRaw && typeof empRaw === 'object'
      ? (empRaw as Record<string, unknown>)
      : null
  const snapshot = ((card as { snapshot?: Record<string, unknown> }).snapshot ||
    {}) as Record<string, unknown>

  const publicInfo =
    result === 'VALID'
      ? {
          organization: (org?.name as string) || (snapshot.organization as { name?: string })?.name,
          employeeName:
            (employee?.displayName as string) || (snapshot.employee as { name?: string })?.name,
          employeeId:
            (employee?.employeeNumber as string) ||
            (snapshot.employee as { employeeNumber?: string })?.employeeNumber ||
            (snapshot.employee as { id?: string })?.id,
          jobTitle:
            (employee?.jobTitle as string) || (snapshot.employee as { jobTitle?: string })?.jobTitle,
          cardStatus: status,
          issueDate: (card as { issueDate?: string }).issueDate,
          expiryDate: (card as { expiryDate?: string }).expiryDate,
          cardNumber: (card as { cardNumber?: string }).cardNumber,
          verifiedAt: new Date().toISOString(),
        }
      : {
          cardStatus: status,
          result,
          verifiedAt: new Date().toISOString(),
        }

  await payload.create({
    collection: 'idstudio-verification-records',
    data: {
      organization: asRelId((card as { organization?: unknown }).organization),
      card: asRelId(card.id),
      token,
      result: result === 'VALID' ? 'VALID' : result,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
    },
    overrideAccess: true,
  })

  return { result, public: publicInfo }
}
