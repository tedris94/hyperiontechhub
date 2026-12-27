import type { TenantContext } from '@/lib/idstudio/tenant/context'
import { IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { writeAuditLog, findOrgOwnedById, toId, asRelId } from '@/lib/idstudio/services/audit'
import { isDesignDocument, type DesignDocument } from '@/lib/idstudio/schemas'
import { STARTER_DESIGN, designUsesLegacyBack, ensureCompleteDesign } from '@/lib/idstudio/designs'
import { notDeletedWhere } from '@/lib/idstudio/query'

const DEFAULT_DESIGN: DesignDocument = STARTER_DESIGN

export async function listTemplates(ctx: TenantContext) {
  return ctx.payload.find({
    collection: 'idstudio-templates',
    where: {
      and: [
        notDeletedWhere(),
        {
          or: [
            { scope: { equals: 'SYSTEM' } },
            { organization: { equals: ctx.organizationId } },
          ],
        },
      ],
    },
    limit: 100,
    sort: 'name',
    overrideAccess: true,
  })
}

export async function createOrganizationTemplate(
  ctx: TenantContext,
  input: { name: string; design?: DesignDocument; cardType?: string; duplicatedFromId?: string },
) {
  if (!input.name?.trim()) throw new IdStudioAuthError('Name required', 400, 'VALIDATION')
  let design = input.design || DEFAULT_DESIGN
  let duplicatedFrom: string | undefined
  if (input.duplicatedFromId) {
    const source = await ctx.payload.findByID({
      collection: 'idstudio-templates',
      id: input.duplicatedFromId,
      overrideAccess: true,
    })
    if (!source) throw new IdStudioAuthError('Source template not found', 404, 'NOT_FOUND')
    const scope = (source as { scope?: string }).scope
    const orgId = toId((source as { organization?: unknown }).organization)
    if (scope !== 'SYSTEM' && orgId !== ctx.organizationId) {
      throw new IdStudioAuthError('Source template not found', 404, 'TENANT_ISOLATION')
    }
    duplicatedFrom = String(source.id)
    const versions = await ctx.payload.find({
      collection: 'idstudio-template-versions',
      where: { template: { equals: source.id } },
      sort: '-version',
      limit: 1,
      overrideAccess: true,
    })
    if (versions.docs[0]?.design && isDesignDocument(versions.docs[0].design)) {
      design = versions.docs[0].design
    }
  }
  if (!isDesignDocument(design)) throw new IdStudioAuthError('Invalid design JSON', 400, 'VALIDATION')

  const tmpl = await ctx.payload.create({
    collection: 'idstudio-templates',
    data: {
      organization: asRelId(ctx.organizationId),
      name: input.name.trim(),
      scope: 'ORGANIZATION',
      cardType: input.cardType || 'EMPLOYEE',
      currentVersion: 1,
      duplicatedFrom: asRelId(duplicatedFrom),
    },
    overrideAccess: true,
  })
  await ctx.payload.create({
    collection: 'idstudio-template-versions',
    data: {
      organization: asRelId(ctx.organizationId),
      template: asRelId(tmpl.id),
      version: 1,
      design,
    },
    overrideAccess: true,
  })
  await writeAuditLog(ctx, {
    action: 'TEMPLATE_CREATED',
    resource: 'template',
    resourceId: String(tmpl.id),
  })
  return tmpl
}

export async function saveTemplateVersion(
  ctx: TenantContext,
  templateId: string,
  design: unknown,
  notes?: string,
) {
  if (!isDesignDocument(design)) throw new IdStudioAuthError('Invalid design JSON', 400, 'VALIDATION')
  const tmpl = await ctx.payload.findByID({
    collection: 'idstudio-templates',
    id: templateId,
    overrideAccess: true,
  })
  if (!tmpl) throw new IdStudioAuthError('Template not found', 404, 'NOT_FOUND')
  if ((tmpl as { scope?: string }).scope === 'SYSTEM') {
    throw new IdStudioAuthError('System templates cannot be edited', 403, 'SYSTEM_IMMUTABLE')
  }
  const orgId = toId((tmpl as { organization?: unknown }).organization)
  if (orgId !== ctx.organizationId) {
    throw new IdStudioAuthError('Template not found', 404, 'TENANT_ISOLATION')
  }
  const nextVersion = ((tmpl as { currentVersion?: number }).currentVersion || 1) + 1
  const version = await ctx.payload.create({
    collection: 'idstudio-template-versions',
    data: {
      organization: asRelId(ctx.organizationId),
      template: asRelId(templateId),
      version: nextVersion,
      design,
      notes,
    },
    overrideAccess: true,
  })
  await ctx.payload.update({
    collection: 'idstudio-templates',
    id: templateId,
    data: { currentVersion: nextVersion },
    overrideAccess: true,
  })
  await writeAuditLog(ctx, {
    action: 'TEMPLATE_UPDATED',
    resource: 'template',
    resourceId: templateId,
    metadata: { version: nextVersion },
  })
  return version
}

export async function getTemplateWithVersion(ctx: TenantContext, templateId: string) {
  const tmpl = await ctx.payload.findByID({
    collection: 'idstudio-templates',
    id: templateId,
    overrideAccess: true,
  })
  if (!tmpl) throw new IdStudioAuthError('Template not found', 404, 'NOT_FOUND')
  const scope = (tmpl as { scope?: string }).scope
  const orgId = toId((tmpl as { organization?: unknown }).organization)
  if (scope !== 'SYSTEM' && orgId !== ctx.organizationId) {
    throw new IdStudioAuthError('Template not found', 404, 'TENANT_ISOLATION')
  }
  const versions = await ctx.payload.find({
    collection: 'idstudio-template-versions',
    where: { template: { equals: templateId } },
    sort: '-version',
    limit: 1,
    overrideAccess: true,
  })
  const version = versions.docs[0] || null
  if (version?.design) {
    const complete = ensureCompleteDesign(version.design as never)
    version.design = designUsesLegacyBack(complete) ? { ...complete, back: STARTER_DESIGN.back } : complete
  }
  return { template: tmpl, version }
}

export async function updateBrandKit(ctx: TenantContext, data: Record<string, unknown>) {
  const existing = await ctx.payload.find({
    collection: 'idstudio-brand-kits',
    where: { organization: { equals: ctx.organizationId } },
    limit: 1,
    overrideAccess: true,
  })
  const payloadData = {
    primaryColor: data.primaryColor as string | undefined,
    secondaryColor: data.secondaryColor as string | undefined,
    accentColor: data.accentColor as string | undefined,
    backgroundColor: data.backgroundColor as string | undefined,
    textColor: data.textColor as string | undefined,
    fontDisplay: data.fontDisplay as string | undefined,
    fontBody: data.fontBody as string | undefined,
    logoUrl: data.logoUrl as string | undefined,
    logoWhiteUrl: data.logoWhiteUrl as string | undefined,
    faviconUrl: data.faviconUrl as string | undefined,
    watermarkUrl: data.watermarkUrl as string | undefined,
    themes: data.themes,
  }
  let kit: { id: string | number }
  if (existing.docs[0]) {
    kit = await ctx.payload.update({
      collection: 'idstudio-brand-kits',
      id: existing.docs[0].id,
      data: payloadData as never,
      overrideAccess: true,
    })
  } else {
    kit = await ctx.payload.create({
      collection: 'idstudio-brand-kits',
      data: { organization: asRelId(ctx.organizationId), ...payloadData } as never,
      overrideAccess: true,
    })
  }
  await writeAuditLog(ctx, { action: 'BRAND_UPDATED', resource: 'brand', resourceId: String(kit.id) })
  return kit
}
