import { requirePermission, requireAnyPermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { startCardGeneration, revokeCard } from '@/lib/idstudio/services/cards'
import { stripFileData } from '@/lib/idstudio/query'

export async function GET(request: Request) {
  try {
    const ctx = await requireAnyPermission(['card.export', 'card.print', 'employee.read', 'card.generate'], {
      request,
    })
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') || '1')
    const result = await ctx.payload.find({
      collection: 'idstudio-id-cards',
      where: { organization: { equals: ctx.organizationId } },
      page,
      limit: Number(url.searchParams.get('limit') || '50'),
      depth: 1,
      sort: '-createdAt',
      overrideAccess: true,
    })
    return Response.json(stripFileData(result))
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('card.generate', { request })
    const body = (await request.json()) as { templateId?: string; employeeIds?: string[] }
    if (!body.templateId || !body.employeeIds?.length) {
      throw new IdStudioAuthError('templateId and employeeIds required', 400, 'VALIDATION')
    }
    const result = await startCardGeneration(ctx, {
      templateId: body.templateId,
      employeeIds: body.employeeIds,
    })
    return Response.json(result, { status: 202 })
  } catch (e) {
    return jsonError(e)
  }
}

void revokeCard
