import Link from 'next/link'
import { ProductPageShell, FeatureList } from '@/components/ProductPageShell'
import WordPressPluginCards from '@/components/WordPressPluginCards'
import {
  getWordPressLiveSites,
  getWordPressPluginPage,
  getWordPressPlugins,
} from '@/lib/wordpress-plugins'
import { ExternalLink } from 'lucide-react'

export const metadata = {
  title: 'WordPress and plugins | Hyperion Tech Hub',
  description:
    'Proprietary Educare, School Management Pro, and Hyperion WordPress plugins used on live school portals.',
}

export default function WordPressPluginsPage() {
  const page = getWordPressPluginPage()
  const plugins = getWordPressPlugins()
  const liveSites = getWordPressLiveSites()

  return (
    <ProductPageShell
      badge={page.badge}
      title={page.title}
      tagline={page.tagline}
      primaryCta={{ label: 'See plugin portfolio', href: '/portfolio#wordpress-plugins' }}
      secondaryCta={{ label: 'Talk to us', href: '/#contact' }}
    >
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <h2 className="text-3xl text-[#1B1C1E] mb-4">Lifetime licenses, then rebuilt for schools</h2>
          <p className="text-gray-600 leading-relaxed mb-8 max-w-3xl">{page.intro}</p>
          <FeatureList items={page.ownership} />
        </div>
      </section>

      <section className="py-20 bg-gray-50" id="plugins">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          <h2 className="text-3xl text-[#1B1C1E] mb-3">Plugin suite</h2>
          <p className="text-gray-600 mb-10 max-w-3xl">
            These are the WordPress plugins Hyperion Tech Hub owns, customizes, and still supports on
            live school portals.
          </p>
          <WordPressPluginCards plugins={plugins} />
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl space-y-12">
          {plugins.map((plugin) => (
            <article key={plugin.slug} id={plugin.slug} className="scroll-mt-28 border-t border-gray-100 pt-10">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#1A2BC2] mb-2">
                {plugin.role}
              </p>
              <h2 className="text-2xl text-[#1B1C1E] mb-3">{plugin.name}</h2>
              <p className="text-gray-600 leading-relaxed mb-6">{plugin.summary}</p>
              <FeatureList items={plugin.features} />
            </article>
          ))}
        </div>
      </section>

      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <h2 className="text-3xl text-[#1B1C1E] mb-4">Live WordPress school portals</h2>
          <p className="text-gray-600 mb-8 max-w-3xl">
            The plugins are not sample code. They run on named school sites we still host and support.
          </p>
          <div className="grid md:grid-cols-3 gap-6">
            {liveSites.map((site) => (
              <a
                key={site.href}
                href={site.href}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-gray-200 rounded-xl p-6 bg-white hover:border-[#1A2BC2] transition-colors"
              >
                <h3 className="text-lg font-semibold text-[#1B1C1E] mb-2">{site.name}</h3>
                <p className="text-sm text-gray-600 mb-4">{site.note}</p>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1A2BC2]">
                  Visit live site
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white text-center">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl text-[#1B1C1E] mb-4">Need a WordPress school portal?</h2>
          <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
            We can host, customize, train staff, and keep the plugin suite running through each term.
          </p>
          <Link
            href="/consultation"
            className="inline-flex bg-[#1A2BC2] text-white px-8 py-3 rounded-lg hover:bg-[#0D0D52]"
          >
            Schedule a consultation
          </Link>
        </div>
      </section>
    </ProductPageShell>
  )
}
