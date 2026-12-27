import type { Payload } from 'payload'
import { generateVerificationToken } from '@/lib/idstudio/services/audit'
import { STARTER_DESIGN, SYSTEM_TEMPLATE_DESIGNS, designForSystemTemplate, designUsesLegacyBack } from '@/lib/idstudio/designs'

const DEFAULT_DESIGN = STARTER_DESIGN

async function upsertPlan(
  payload: Payload,
  data: {
    key: string
    name: string
    employeeLimit: number
    priceMonthly: number
    priceYearly: number
  },
) {
  const existing = await payload.find({
    collection: 'idstudio-subscription-plans',
    where: { key: { equals: data.key } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) {
    return payload.update({
      collection: 'idstudio-subscription-plans',
      id: existing.docs[0].id,
      data: { ...data, isActive: true, currency: 'NGN' },
      overrideAccess: true,
      overrideLock: true,
    })
  }
  return payload.create({
    collection: 'idstudio-subscription-plans',
    data: { ...data, isActive: true, currency: 'NGN' },
    overrideAccess: true,
  })
}

async function upsertOrg(
  payload: Payload,
  data: { name: string; slug: string; type?: string },
) {
  const existing = await payload.find({
    collection: 'idstudio-organizations',
    where: { slug: { equals: data.slug } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) {
    return payload.update({
      collection: 'idstudio-organizations',
      id: existing.docs[0].id,
      data: {
        name: data.name,
        type: data.type || 'company',
        status: 'active',
        deploymentType: 'SAAS',
      },
      overrideAccess: true,
      overrideLock: true,
    })
  }
  return payload.create({
    collection: 'idstudio-organizations',
    data: {
      name: data.name,
      slug: data.slug,
      type: data.type || 'company',
      status: 'active',
      deploymentType: 'SAAS',
      primaryColor: '#1A2BC2',
      secondaryColor: '#0D0D52',
      accentColor: '#4F6AFF',
      timezone: 'Africa/Lagos',
      country: 'NG',
    },
    overrideAccess: true,
  })
}

async function ensureUser(
  payload: Payload,
  email: string,
  password: string,
  fullName: string,
) {
  const found = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  if (found.docs[0]) return found.docs[0]
  return payload.create({
    collection: 'users',
    data: {
      email,
      password,
      fullName,
      role: 'tenant_member',
    },
    overrideAccess: true,
  })
}

async function ensureMembership(
  payload: Payload,
  userId: string | number,
  orgId: string | number,
  role: string,
) {
  const found = await payload.find({
    collection: 'idstudio-memberships',
    where: {
      and: [{ user: { equals: userId } }, { organization: { equals: orgId } }],
    },
    limit: 1,
    overrideAccess: true,
  })
  if (found.docs[0]) {
    return payload.update({
      collection: 'idstudio-memberships',
      id: found.docs[0].id,
      data: { role, status: 'active' },
      overrideAccess: true,
      overrideLock: true,
    })
  }
  return payload.create({
    collection: 'idstudio-memberships',
    data: { user: userId, organization: orgId, role, status: 'active' },
    overrideAccess: true,
  })
}

export async function seedIdStudio(payload: Payload) {
  const starter = await upsertPlan(payload, {
    key: 'starter',
    name: 'Starter',
    employeeLimit: 50,
    priceMonthly: 6500,
    priceYearly: 62400,
  })
  await upsertPlan(payload, {
    key: 'professional',
    name: 'Professional',
    employeeLimit: 500,
    priceMonthly: 12500,
    priceYearly: 120000,
  })
  await upsertPlan(payload, {
    key: 'business',
    name: 'Business',
    employeeLimit: -1,
    priceMonthly: 25000,
    priceYearly: 240000,
  })
  await upsertPlan(payload, {
    key: 'enterprise',
    name: 'Enterprise',
    employeeLimit: -1,
    priceMonthly: 0,
    priceYearly: 0,
  })

  let systemTmpl: { id: string | number } | null = null
  for (const spec of SYSTEM_TEMPLATE_DESIGNS) {
    const existing = await payload.find({
      collection: 'idstudio-templates',
      where: {
        and: [{ scope: { equals: 'SYSTEM' } }, { name: { equals: spec.name } }],
      },
      limit: 1,
      overrideAccess: true,
    })
    const design = designForSystemTemplate(spec)
    if (existing.docs[0]) {
      const versions = await payload.find({
        collection: 'idstudio-template-versions',
        where: { template: { equals: existing.docs[0].id } },
        sort: '-version',
        limit: 1,
        overrideAccess: true,
      })
      const current = versions.docs[0]?.design as { front?: unknown[]; back?: Array<{ id?: string }> } | undefined
      if (!current?.front || current.front.length < 5 || designUsesLegacyBack(current as never) || !(current.back || []).some((item) => item.id === 'back-holder-sign')) {
        await payload.create({
          collection: 'idstudio-template-versions',
          data: {
            template: existing.docs[0].id,
            version: ((existing.docs[0] as { currentVersion?: number }).currentVersion || 1) + 1,
            design,
          },
          overrideAccess: true,
        })
        await payload.update({
          collection: 'idstudio-templates',
          id: existing.docs[0].id,
          data: { currentVersion: ((existing.docs[0] as { currentVersion?: number }).currentVersion || 1) + 1 },
          overrideAccess: true,
        })
      }
      if (!systemTmpl) systemTmpl = existing.docs[0]
      continue
    }
    const tmpl = await payload.create({
      collection: 'idstudio-templates',
      data: {
        name: spec.name,
        scope: 'SYSTEM',
        cardType: spec.cardType,
        orientation: 'portrait',
        primaryColor: spec.primary,
        secondaryColor: spec.secondary,
        currentVersion: 1,
      },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'idstudio-template-versions',
      data: { template: tmpl.id, version: 1, design },
      overrideAccess: true,
    })
    if (!systemTmpl) systemTmpl = tmpl
  }
  if (!systemTmpl) throw new Error('Failed to seed system templates')

  const orgs = [
    { name: 'Hyperion Technologies', slug: 'hyperion-tech', type: 'company' },
    { name: 'Bright Olivelight Schools', slug: 'bright-olivelight', type: 'school' },
    { name: 'Demo Security Company', slug: 'demo-security', type: 'company' },
  ]

  const orgDocs = []
  for (const o of orgs) {
    const org = await upsertOrg(payload, o)
    orgDocs.push(org)
    const brandExisting = await payload.find({
      collection: 'idstudio-brand-kits',
      where: { organization: { equals: org.id } },
      limit: 1,
      overrideAccess: true,
    })
    if (!brandExisting.docs[0]) {
      await payload.create({
        collection: 'idstudio-brand-kits',
        data: { organization: org.id },
        overrideAccess: true,
      })
    }

    const subExisting = await payload.find({
      collection: 'idstudio-subscriptions',
      where: { organization: { equals: org.id } },
      limit: 1,
      overrideAccess: true,
    })
    if (!subExisting.docs[0]) {
      await payload.create({
        collection: 'idstudio-subscriptions',
        data: { organization: org.id, plan: starter.id, status: 'active' },
        overrideAccess: true,
      })
    }

    const deptExisting = await payload.find({
      collection: 'idstudio-departments',
      where: { and: [{ organization: { equals: org.id } }, { code: { equals: 'OPS' } }] },
      limit: 1,
      overrideAccess: true,
    })
    const dept =
      deptExisting.docs[0] ||
      (await payload.create({
        collection: 'idstudio-departments',
        data: { organization: org.id, name: 'Operations', code: 'OPS' },
        overrideAccess: true,
      }))
    const branchExisting = await payload.find({
      collection: 'idstudio-branches',
      where: { and: [{ organization: { equals: org.id } }, { code: { equals: 'HQ' } }] },
      limit: 1,
      overrideAccess: true,
    })
    const branch =
      branchExisting.docs[0] ||
      (await payload.create({
        collection: 'idstudio-branches',
        data: { organization: org.id, name: 'Head Office', code: 'HQ' },
        overrideAccess: true,
      }))

    const empNum = o.slug === 'hyperion-tech' ? 'EMP-A-001' : o.slug === 'bright-olivelight' ? 'EMP-B-001' : 'EMP-C-001'
    const empExisting = await payload.find({
      collection: 'idstudio-employees',
      where: {
        and: [{ organization: { equals: org.id } }, { employeeNumber: { equals: empNum } }],
      },
      limit: 1,
      overrideAccess: true,
    })
    let employee = empExisting.docs[0]
    if (!employee) {
      employee = await payload.create({
        collection: 'idstudio-employees',
        data: {
          organization: org.id,
          employeeNumber: empNum,
          firstName: 'Demo',
          lastName: 'Employee',
          displayName: 'Demo Employee',
          email: `demo@${o.slug}.example`,
          jobTitle: 'Staff',
          // Numeric PKs — string IDs fail relationship validation
          department: dept.id,
          branch: branch.id,
          status: 'ACTIVE',
          employmentType: 'FULL_TIME',
        },
        overrideAccess: true,
      })
    }

    const orgTmplExisting = await payload.find({
      collection: 'idstudio-templates',
      where: {
        and: [{ organization: { equals: org.id } }, { name: { equals: `${o.name} Card` } }],
      },
      limit: 1,
      overrideAccess: true,
    })
    let orgTmpl = orgTmplExisting.docs[0]
    if (!orgTmpl) {
      orgTmpl = await payload.create({
        collection: 'idstudio-templates',
        data: {
          organization: org.id,
          name: `${o.name} Card`,
          scope: 'ORGANIZATION',
          cardType: 'EMPLOYEE',
          duplicatedFrom: systemTmpl.id,
          currentVersion: 1,
        },
        overrideAccess: true,
      })
      await payload.create({
        collection: 'idstudio-template-versions',
        data: {
          organization: org.id,
          template: orgTmpl.id,
          version: 1,
          design: DEFAULT_DESIGN,
        },
        overrideAccess: true,
      })
    } else {
      const existingVersions = await payload.find({
        collection: 'idstudio-template-versions',
        where: { template: { equals: orgTmpl.id } },
        sort: '-version',
        limit: 1,
        overrideAccess: true,
      })
      const current = existingVersions.docs[0]?.design as { front?: unknown[]; back?: unknown[] } | undefined
      if (!current?.front || current.front.length < 5 || designUsesLegacyBack(current as never)) {
        const nextVersion = ((orgTmpl as { currentVersion?: number }).currentVersion || 1) + 1
        await payload.create({
          collection: 'idstudio-template-versions',
          data: {
            organization: org.id,
            template: orgTmpl.id,
            version: nextVersion,
            design: DEFAULT_DESIGN,
          },
          overrideAccess: true,
        })
        await payload.update({
          collection: 'idstudio-templates',
          id: orgTmpl.id,
          data: { currentVersion: nextVersion },
          overrideAccess: true,
        })
      }
    }

    const versions = await payload.find({
      collection: 'idstudio-template-versions',
      where: { template: { equals: orgTmpl.id } },
      limit: 1,
      overrideAccess: true,
    })
    const version = versions.docs[0]
    if (version && employee) {
      const cardExisting = await payload.find({
        collection: 'idstudio-id-cards',
        where: {
          and: [{ organization: { equals: org.id } }, { employee: { equals: employee.id } }],
        },
        limit: 1,
        overrideAccess: true,
      })
      if (!cardExisting.docs[0]) {
        await payload.create({
          collection: 'idstudio-id-cards',
          data: {
            organization: org.id,
            employee: employee.id,
            template: orgTmpl.id,
            templateVersion: version.id,
            cardNumber: `${o.slug.toUpperCase().slice(0, 6)}-SEED-001`,
            verificationToken: generateVerificationToken(),
            status: 'ACTIVE',
            issueDate: new Date().toISOString(),
            expiryDate: new Date(Date.now() + 365 * 86400000).toISOString(),
            snapshot: { seeded: true },
          },
          overrideAccess: true,
        })
      }
    }

    await payload.create({
      collection: 'idstudio-audit-logs',
      data: {
        organization: org.id,
        action: 'SEED',
        resource: 'organization',
        resourceId: String(org.id),
        metadata: { note: 'Fictional seed data' },
      },
      overrideAccess: true,
    })
  }

  const ownerA = await ensureUser(
    payload,
    'idstudio-owner-a@example.com',
    'demo1234',
    'Org A Owner',
  )
  const ownerB = await ensureUser(
    payload,
    'idstudio-owner-b@example.com',
    'demo1234',
    'Org B Owner',
  )
  await ensureMembership(payload, ownerA.id, orgDocs[0].id, 'ORGANIZATION_OWNER')
  await ensureMembership(payload, ownerB.id, orgDocs[1].id, 'ORGANIZATION_OWNER')

  // Platform admin: reuse seed super admin if present
  const adminEmail = process.env.SEED_SUPER_ADMIN_EMAIL || 'superadmin@hyperiontechhub.com'
  const admins = await payload.find({
    collection: 'users',
    where: { email: { equals: adminEmail } },
    limit: 1,
    overrideAccess: true,
  })
  if (admins.docs[0]) {
    await ensureMembership(payload, admins.docs[0].id, orgDocs[0].id, 'PLATFORM_ADMIN')
  }

  return { orgs: orgDocs.map((o) => ({ id: o.id, slug: (o as { slug: string }).slug })) }
}
