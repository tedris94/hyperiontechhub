import { requirePermission, jsonError } from '@/lib/idstudio/tenant/context'
import {
  getEmployee,
  updateEmployee,
  deleteEmployee,
} from '@/lib/idstudio/services/employees'
import { stripFileData } from '@/lib/idstudio/query'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params
    const tenant = await requirePermission('employee.read', { request })
    const doc = await getEmployee(tenant, id)
    return Response.json({ doc: stripFileData(doc) })
  } catch (e) {
    return jsonError(e)
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params
    const tenant = await requirePermission('employee.update', { request })
    const body = await request.json()
    const doc = await updateEmployee(tenant, id, body)
    return Response.json({ doc: stripFileData(doc) })
  } catch (e) {
    return jsonError(e)
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params
    const tenant = await requirePermission('employee.delete', { request })
    const doc = await deleteEmployee(tenant, id)
    return Response.json({ doc })
  } catch (e) {
    return jsonError(e)
  }
}
