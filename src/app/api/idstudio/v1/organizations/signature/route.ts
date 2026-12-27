import { requirePermission, jsonError } from '@/lib/idstudio/tenant/context'
import { writeAuditLog } from '@/lib/idstudio/services/audit'
import { readSignatureUpload, storeSignature } from '@/lib/idstudio/services/signatures'
import { asRelId } from '@/lib/idstudio/services/audit'
import { stripFileData } from '@/lib/idstudio/query'

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('organization.manage', { request })
    const upload = await readSignatureUpload(request)
    const stored = await storeSignature(ctx, 'authorized-signatures', upload)
    const organization = await ctx.payload.update({
      collection: 'idstudio-organizations',
      id: ctx.organizationId,
      data: {
        authorizedSignature: asRelId(stored.asset.id),
        authorizedSignatureUrl: stored.url,
      } as never,
      overrideAccess: true,
    })
    await writeAuditLog(ctx, {
      action: 'ORGANIZATION_UPDATED',
      resource: 'organization',
      resourceId: ctx.organizationId,
      metadata: { authorizedSignature: true },
    })
    return Response.json({ organization: stripFileData(organization), url: stored.url })
  } catch (e) {
    return jsonError(e)
  }
}
