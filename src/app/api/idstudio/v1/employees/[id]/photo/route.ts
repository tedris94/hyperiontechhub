import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { validateImageUpload } from '@/lib/idstudio/storage'
import { updateEmployee } from '@/lib/idstudio/services/employees'
import { writeAuditLog } from '@/lib/idstudio/services/audit'
import { storeAsset } from '@/lib/idstudio/services/assets'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(request: Request, routeCtx: Ctx) {
  try {
    const { id } = await routeCtx.params
    const ctx = await requirePermission('employee.update', { request })
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) throw new IdStudioAuthError('file required', 400, 'VALIDATION')
    const buffer = Buffer.from(await file.arrayBuffer())
    const check = validateImageUpload({
      mimeType: file.type || 'application/octet-stream',
      size: buffer.length,
      filename: file.name,
    })
    if (!check.ok) throw new IdStudioAuthError(check.error, 400, 'VALIDATION')
    const stored = await storeAsset(ctx.payload, {
      organizationId: ctx.organizationId,
      kind: 'employee-photos',
      buffer,
      mimeType: file.type,
      extension: check.extension,
    })
    const doc = await updateEmployee(ctx, id, {
      photo: stored.asset.id,
      photoUrl: stored.url,
    })
    await writeAuditLog(ctx, {
      action: 'EMPLOYEE_UPDATED',
      resource: 'employee',
      resourceId: id,
      metadata: { photo: true },
    })
    return Response.json({ doc, asset: stored.asset })
  } catch (e) {
    return jsonError(e)
  }
}
