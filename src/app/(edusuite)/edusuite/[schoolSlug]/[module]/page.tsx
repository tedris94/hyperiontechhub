import { notFound } from 'next/navigation'
import EduModuleCrud from '@/components/edusuite/EduModuleCrud'
import { getSchoolBySlug, resolveTenantAccess } from '@/lib/edusuite/tenant'
import { MODULE_CONFIG } from '@/lib/edusuite/modules'
import { getCurrentUser } from '@/lib/auth'
import { roleCanAccessModule, type SchoolRole } from '@/lib/edusuite/nav'

type Props = { params: Promise<{ schoolSlug: string; module: string }> }

export default async function ModulePage({ params }: Props) {
  const { schoolSlug, module } = await params
  const school = await getSchoolBySlug(schoolSlug)
  if (!school) notFound()
  const config = MODULE_CONFIG[module]
  if (!config) notFound()

  const user = await getCurrentUser()
  if (user) {
    const access = await resolveTenantAccess(user, schoolSlug)
    if (!access) notFound()
    if (
      !access.isAdmin &&
      !roleCanAccessModule(
        access.membership?.schoolRole as SchoolRole,
        module,
        school.roleCapabilities,
      )
    ) {
      notFound()
    }
  }

  return (
    <EduModuleCrud
      schoolId={school.id}
      schoolSlug={school.slug}
      collection={config.collection}
      title={config.title}
      fields={config.fields}
    />
  )
}
