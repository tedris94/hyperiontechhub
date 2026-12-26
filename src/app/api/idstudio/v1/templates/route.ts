import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import {
  listTemplates,
  createOrganizationTemplate,
} from '@/lib/idstudio/services/templates'
import { isDesignDocument } from '@/lib/idstudio/schemas'

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission('template.read', { request })
    const result = await listTemplates(ctx)
    return Response.json(result)
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('template.create', { request })
    const body = (await request.json()) as {
      name?: string
      design?: unknown
      cardType?: string
      duplicatedFromId?: string
    }
    if (!body.name) throw new IdStudioAuthError('name required', 400, 'VALIDATION')
    if (body.design && !isDesignDocument(body.design)) {
      throw new IdStudioAuthError('Invalid design', 400, 'VALIDATION')
    }
    const doc = await createOrganizationTemplate(ctx, {
      name: body.name,
      design: body.design && isDesignDocument(body.design) ? body.design : undefined,
      cardType: body.cardType,
      duplicatedFromId: body.duplicatedFromId,
    })
    return Response.json({ doc }, { status: 201 })
  } catch (e) {
    return jsonError(e)
  }
}
