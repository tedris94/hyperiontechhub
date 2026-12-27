import { notFound } from 'next/navigation'
import { getTenantBySlug, mapTenantDoc } from '@/lib/icms/tenants'
import { getPageContent } from '@/lib/icms/content'
import PageHero from '@/components/icms/PageHero'
import LegalDocument from '@/components/icms/LegalDocument'

type Props = { params: Promise<{ tenant: string }> }

export default async function TermsPage({ params }: Props) {
  const { tenant: slug } = await params
  const doc = await getTenantBySlug(slug)
  if (!doc) notFound()
  const tenant = mapTenantDoc(doc)
  const page = await getPageContent(doc.id, 'terms')

  return (
    <>
      <PageHero
        tenant={tenant}
        patterned
        title={page.heroTitle || 'Terms of Service'}
        subtitle={
          page.heroSubtitle ||
          `Please read these terms carefully before using the ${tenant.shortName} website and services.`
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
