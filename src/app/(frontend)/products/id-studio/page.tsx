import Link from 'next/link'
import { ProductPageShell, FeatureList, PriceBand } from '@/components/ProductPageShell'
import pricing from '@/content/products-pricing.json'
import { idStudioHref } from '@/lib/productOrigins'

export const metadata = {
  title: 'Hyperion ID Studio | ID & Badge Management — Hyperion Tech Hub',
  description:
    'Design, manage, verify, and print organizational ID cards. Multi-tenant SaaS with QR verification and brand kits.',
}

export default function IdStudioProductPage() {
  const product = pricing.idstudio

  return (
    <ProductPageShell
      badge="New product · ID & badges"
      title={product.name}
      tagline={product.tagline}
      primaryCta={{ label: 'Open ID Studio', href: idStudioHref() }}
      secondaryCta={{ label: 'View pricing', href: '#pricing' }}
    >
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <h2 className="text-3xl text-[#1B1C1E] mb-4">Platform capabilities</h2>
          <p className="text-gray-600 mb-10 max-w-2xl">{product.audience}</p>
          <div className="space-y-12">
            {product.moduleGroups.map((group) => (
              <div key={group.id}>
                <h3 className="text-xl font-semibold text-[#1A2BC2] mb-4">{group.title}</h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {group.modules.map((mod) => (
                    <div key={mod.id} className="border border-gray-200 rounded-xl p-6 bg-gray-50">
                      <h4 className="font-semibold text-[#1B1C1E] mb-2">{mod.title}</h4>
                      <p className="text-sm text-gray-600">{mod.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="py-20 bg-[#F8F9FC]">
        <div className="container mx-auto px-4 lg:px-8 max-w-4xl text-center">
          <h2 className="text-3xl text-[#1B1C1E] mb-4">Pricing bands (NGN)</h2>
          <p className="text-gray-600 mb-8">{product.subscription.note}</p>
          <PriceBand
            label="Monthly subscription"
            band={product.subscription.perMonthNgn}
          />
          <div className="mt-10">
            <Link
              href={idStudioHref()}
              className="inline-flex items-center justify-center rounded-xl bg-[#1A2BC2] px-6 py-3 text-white font-medium hover:bg-[#0D0D52]"
            >
              Launch Hyperion ID Studio
            </Link>
          </div>
          <div className="mt-12 text-left max-w-xl mx-auto">
            <FeatureList
              items={[
                'Multi-tenant SaaS with optional dedicated enterprise mode',
                'Server-side RBAC and tenant isolation',
                'Print-ready CR80 exports with QR verification',
              ]}
            />
          </div>
        </div>
      </section>
    </ProductPageShell>
  )
}
