import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { WordPressPlugin } from '@/lib/wordpress-plugins'

export default function WordPressPluginCards({
  plugins,
}: {
  plugins: WordPressPlugin[]
}) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {plugins.map((plugin) => (
        <article
          key={plugin.slug}
          className="group overflow-hidden border border-gray-200 rounded-2xl hover:border-[#1A2BC2] hover:shadow-lg transition-all bg-white flex flex-col"
        >
          <Link
            href={`/wordpress#${plugin.slug}`}
            className="relative aspect-[16/10] bg-gray-100 overflow-hidden block"
          >
            <Image
              src={plugin.previewImage}
              alt={`${plugin.name} plugin preview`}
              fill
              className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
              sizes="(max-width: 1024px) 50vw, 33vw"
            />
          </Link>
          <div className="p-5 flex flex-col flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#1A2BC2] mb-1">
              WordPress plugin
            </p>
            <p className="text-[11px] text-gray-400 mb-2">{plugin.role}</p>
            <Link href={`/wordpress#${plugin.slug}`}>
              <h3 className="text-base font-semibold text-[#1B1C1E] mb-2 group-hover:text-[#1A2BC2]">
                {plugin.name}
              </h3>
            </Link>
            <p className="text-gray-600 text-sm leading-relaxed flex-1">{plugin.summary}</p>
            <Link
              href={`/wordpress#${plugin.slug}`}
              className="mt-4 inline-flex items-center text-[#1A2BC2] font-medium text-sm"
            >
              View plugin details
              <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </article>
      ))}
    </div>
  )
}
