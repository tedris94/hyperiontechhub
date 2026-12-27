import { requirePermission, jsonError } from '@/lib/idstudio/tenant/context'
import { getEmployee, updateEmployee } from '@/lib/idstudio/services/employees'
import { writeAuditLog } from '@/lib/idstudio/services/audit'
import { readSignatureUpload, storeSignature } from '@/lib/idstudio/services/signatures'
import { stripFileData } from '@/lib/idstudio/query'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(request: Request, routeCtx: Ctx) {
  try {
    const { id } = await routeCtx.params
    const ctx = await requirePermission('employee.update', { request })
    await getEmployee(ctx, id)
    const upload = await readSignatureUpload(request)
    const stored = await storeSignature(ctx, 'holder-signatures', upload)
    const doc = await updateEmployee(ctx, id, {
      holderSignature: stored.asset.id,
      holderSignatureUrl: stored.url,
    })
    await writeAuditLog(ctx, {
      action: 'EMPLOYEE_UPDATED',
      resource: 'employee',
      resourceId: id,
      metadata: { holderSignature: true },
    })
    return Response.json({ doc: stripFileData(doc), asset: stripFileData(stored.asset) })
  } catch (e) {
    return jsonError(e)
  }
}
