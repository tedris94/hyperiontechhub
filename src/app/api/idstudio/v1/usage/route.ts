import { requirePermission, jsonError } from '@/lib/idstudio/tenant/context'
import { getUsageSummary } from '@/lib/idstudio/services/usage'

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission('employee.read', { request })
    const usage = await getUsageSummary(ctx)
    return Response.json({ usage })
  } catch (e) {
    return jsonError(e)
  }
}
