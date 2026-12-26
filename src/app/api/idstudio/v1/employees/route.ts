import {
  requirePermission,
  jsonError,
  IdStudioAuthError,
} from '@/lib/idstudio/tenant/context'
import {
  listEmployees,
  createEmployee,
  importEmployeesCsv,
} from '@/lib/idstudio/services/employees'
import { stripFileData } from '@/lib/idstudio/query'

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission('employee.read', { request })
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') || '1')
    const limit = Number(url.searchParams.get('limit') || '100')
    const q = url.searchParams.get('q') || undefined
    const status = url.searchParams.get('status') || undefined
    const result = await listEmployees(ctx, { page, limit, q, status })
    return Response.json(stripFileData(result))
  } catch (e) {
    return jsonError(e)
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('employee.create', { request })
    const contentType = request.headers.get('content-type') || ''
    if (contentType.includes('multipart/form-data') || contentType.includes('text/csv')) {
      throw new IdStudioAuthError('Use /employees/import for CSV', 400, 'USE_IMPORT')
    }
    const body = await request.json()
    const created = await createEmployee(ctx, body)
    return Response.json({ doc: stripFileData(created) }, { status: 201 })
  } catch (e) {
    return jsonError(e)
  }
}

void importEmployeesCsv
