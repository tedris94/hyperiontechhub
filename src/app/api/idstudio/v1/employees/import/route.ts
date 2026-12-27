import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { importEmployeesCsv } from '@/lib/idstudio/services/employees'

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('employee.import', { request })
    const contentType = request.headers.get('content-type') || ''
    let csvText = ''
    let mapping: Record<string, string> = {
      employeeNumber: 'employeenumber',
      firstName: 'firstname',
      lastName: 'lastname',
      email: 'email',
      phone: 'phone',
      jobTitle: 'jobtitle',
      middleName: 'middlename',
      address: 'address',
      emergencyContact: 'emergencycontact',
    }
    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData()
      const file = form.get('file')
      if (!(file instanceof File)) throw new IdStudioAuthError('file required', 400, 'VALIDATION')
      csvText = await file.text()
      const mapRaw = form.get('mapping')
      if (typeof mapRaw === 'string') mapping = { ...mapping, ...JSON.parse(mapRaw) }
    } else {
      const body = (await request.json()) as { csv?: string; mapping?: Record<string, string> }
      if (!body.csv) throw new IdStudioAuthError('csv required', 400, 'VALIDATION')
      csvText = body.csv
      if (body.mapping) mapping = { ...mapping, ...body.mapping }
    }
    const result = await importEmployeesCsv(ctx, csvText, mapping)
    if (!result.ok) {
      return Response.json({ ok: false, errors: result.errors, preview: result.preview }, { status: 400 })
    }
    return Response.json(result)
  } catch (e) {
    return jsonError(e)
  }
}
