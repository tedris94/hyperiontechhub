import { requirePermission, jsonError } from '@/lib/idstudio/tenant/context'
import { parseCustomFieldDefs } from '@/lib/idstudio/customFields'

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission('employee.import', { request })
    const org = await ctx.payload.findByID({
      collection: 'idstudio-organizations',
      id: ctx.organizationId,
      overrideAccess: true,
    })
    const custom = parseCustomFieldDefs((org as { customFieldDefs?: unknown }).customFieldDefs)
    const headers = [
      'employeeNumber',
      'firstName',
      'middleName',
      'lastName',
      'email',
      'phone',
      'jobTitle',
      'department',
      'address',
      'emergencyContact',
      ...custom.map((field) => field.key),
    ]
    const sample = (extra: string[]) =>
      [
        'EMP-001',
        'Amina',
        'Yusuf',
        'Abdullahi',
        'amina@school.example',
        '08030000000',
        'Teacher',
        'Arabic Studies',
        'Kano Municipal LGA Kano',
        '08031112222',
        ...extra,
      ].join(',')
    const csv = [
      headers.join(','),
      sample(custom.map(() => '')),
      [
        'EMP-002',
        'Chioma',
        '',
        'Adeyemi',
        'chioma@company.example',
        '08020000000',
        'Officer',
        'Operations',
        'Ikeja Lagos',
        '08023334444',
        ...custom.map(() => ''),
      ].join(','),
    ].join('\n')
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="idstudio-employee-template.csv"',
      },
    })
  } catch (e) {
    return jsonError(e)
  }
}
