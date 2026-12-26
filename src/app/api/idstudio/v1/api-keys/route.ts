import { randomBytes } from 'crypto'
import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { generateApiKey, writeAuditLog, asRelId } from '@/lib/idstudio/services/audit'

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission('organization.manage', { request })
    const keys = await ctx.payload.find({
      collection: 'idstudio-api-keys',
      where: {
        and: [
          { organization: { equals: ctx.organizationId } },
          { revokedAt: { exists: false } },
        ],
      },
      limit: 50,
      overrideAccess: true,
    })
    return Response.json({
      docs: keys.docs.map((k) => ({
        id: k.id,
        name: (k as { name: string }).name,
        keyPrefix: (k as { keyPrefix: string }).keyPrefix,
        scopes: (k as { scopes?: unknown }).scopes,
        lastUsedAt: (k as { lastUsedAt?: string }).lastUsedAt,
        createdAt: (k as { createdAt?: string }).createdAt,
      })),
    })
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('organization.manage', { request })
    const body = (await request.json()) as { name?: string; scopes?: string[] }
    if (!body.name?.trim()) throw new IdStudioAuthError('name required', 400, 'VALIDATION')
    const { raw, hash, prefix } = generateApiKey()
    const doc = await ctx.payload.create({
      collection: 'idstudio-api-keys',
      data: {
        organization: asRelId(ctx.organizationId),
        name: body.name.trim(),
        keyHash: hash,
        keyPrefix: prefix,
        scopes: body.scopes || ['employee.read', 'card.generate'],
        createdBy: asRelId(ctx.userId),
      },
      overrideAccess: true,
    })
    await writeAuditLog(ctx, {
      action: 'API_KEY_CREATED',
      resource: 'api_key',
      resourceId: String(doc.id),
    })
    // Raw secret returned once only
    return Response.json({ id: doc.id, keyPrefix: prefix, secret: raw }, { status: 201 })
  } catch (e) {
    return jsonError(e)
  }
}

void randomBytes
