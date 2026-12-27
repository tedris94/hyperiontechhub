import { notFound } from 'next/navigation'
import { getTenantBySlug, mapTenantDoc } from '@/lib/icms/tenants'
import { getPageContent } from '@/lib/icms/content'
import PageHero from '@/components/icms/PageHero'
import LegalDocument from '@/components/icms/LegalDocument'

type Props = { params: Promise<{ tenant: string }> }

export default async function PrivacyPage({ params }: Props) {
  const { tenant: slug } = await params
  const doc = await getTenantBySlug(slug)
  if (!doc) notFound()
  const tenant = mapTenantDoc(doc)
  const page = await getPageContent(doc.id, 'privacy')

  return (
    <>
      <PageHero
        tenant={tenant}
        patterned
        title={page.heroTitle || 'Privacy Policy'}
        subtitle={
          page.heroSubtitle ||
          `How ${tenant.shortName} collects, uses, and protects your information.`
        }
      />
      <LegalDocument
        introHeading={page.introHeading}
        introBody={page.introBody}
        blocks={page.blocks || []}
        contactEmail={tenant.email}
      />
    </>
  )
}
