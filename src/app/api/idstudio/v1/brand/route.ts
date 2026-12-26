import { requirePermission, requireAnyPermission, jsonError } from '@/lib/idstudio/tenant/context'
import { updateBrandKit } from '@/lib/idstudio/services/templates'

export async function GET(request: Request) {
  try {
    const ctx = await requireAnyPermission(['brand.manage', 'template.read', 'employee.read'], { request })
    const kits = await ctx.payload.find({
      collection: 'idstudio-brand-kits',
      where: { organization: { equals: ctx.organizationId } },
      limit: 1,
      overrideAccess: true,
    })
    return Response.json({ doc: kits.docs[0] || null })
  } catch (e) {
    return jsonError(e)
  }
}

export async function PUT(request: Request) {
  try {
    const ctx = await requirePermission('brand.manage', { request })
    const body = await request.json()
    const doc = await updateBrandKit(ctx, body)
    return Response.json({ doc })
  } catch (e) {
    return jsonError(e)
  }
}
