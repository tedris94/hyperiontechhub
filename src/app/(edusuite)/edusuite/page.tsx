import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { getPayloadSingleton, isPayloadEnabled } from '@/lib/payload'
import { getCurrentUser } from '@/lib/auth'
import { isPlatformAdmin } from '@/collections/edusuite/shared'
import { getUserMemberships, type SchoolDoc } from '@/lib/edusuite/tenant'

export const metadata = {
  title: 'EduSuite | Hyperion Tech Hub',
  description: 'Open your school workspace in Hyperion EduSuite.',
}

export default async function EduSuiteIndexPage() {
  const user = await getCurrentUser()
  let schools: SchoolDoc[] = []

  if (isPayloadEnabled() && user) {
    try {
      const payload = await getPayloadSingleton()
      if (isPlatformAdmin(user)) {
        const result = await payload.find({
          collection: 'schools',
          where: { status: { not_equals: 'suspended' } },
          limit: 50,
          sort: 'name',
          overrideAccess: true,
        })
        schools = result.docs as unknown as SchoolDoc[]
      } else {
        const memberships = await getUserMemberships(user.id)
        const ids = memberships
          .map((m) => (typeof m.school === 'object' && m.school ? m.school.id : m.school))
          .filter((id) => id != null)
        if (ids.length) {
          const result = await payload.find({
            collection: 'schools',
            where: {
              and: [{ id: { in: ids } }, { status: { not_equals: 'suspended' } }],
            },
            limit: 50,
            sort: 'name',
            overrideAccess: true,
          })
          schools = result.docs as unknown as SchoolDoc[]
        }
      }
    } catch {
      schools = []
    }
  }

  return (
    <main className="min-h-screen pt-20">
      <Header />
      <section className="py-16 bg-gradient-to-br from-[#1A2BC2]/5 via-white to-[#0D0D52]/5">
        <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
          <h1 className="text-4xl font-semibold text-[#1B1C1E] mb-3">Hyperion EduSuite</h1>
          <p className="text-lg text-gray-600 mb-8">
            Choose a school workspace. Bright Olivelight Schools and Haqqul Mubeen Islamic Schools live here
            alongside other tenants.
          </p>

          {!user ? (
            <div className="bg-white border border-gray-200 rounded-xl p-8">
              <p className="text-gray-600 mb-4">Sign in to open the schools you belong to.</p>
              <Link
                href="/login?returnTo=/edusuite"
                className="inline-flex bg-[#1A2BC2] text-white px-5 py-2 rounded-lg hover:bg-[#0D0D52]"
              >
                Sign in
              </Link>
            </div>
          ) : schools.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl p-8">
              <p className="text-gray-600 mb-4">
                No school memberships on this account yet. A platform admin can assign you to Bright Olivelight
                or Haqqul Mubeen, or run the EduSuite seed.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link href="/edusuite/admin" className="text-[#1A2BC2] font-medium hover:underline">
                  Platform admin
                </Link>
                <Link href="/products/edusuite" className="text-[#1A2BC2] font-medium hover:underline">
                  Back to product page
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4">
              {schools.map((s) => (
                <Link
                  key={String(s.id)}
                  href={`/edusuite/${s.slug}`}
                  className="block bg-white border border-gray-200 rounded-xl p-6 hover:border-[#1A2BC2] hover:shadow-md transition-all"
                >
                  <p className="font-semibold text-[#1B1C1E] text-lg">{s.name}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {(s.schoolType || 'private').replace(/^\w/, (c) => c.toUpperCase())}
                    {s.city ? ` · ${s.city}` : ''}
                    {s.state ? `, ${s.state}` : ''}
                    {s.locale === 'ar' ? ' · Arabic RTL' : ''}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
      <Footer />
    </main>
  )
}
