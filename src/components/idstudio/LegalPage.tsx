import type { ReactNode } from 'react'
import Link from 'next/link'
import IdStudioLogo from '@/components/idstudio/IdStudioLogo'

export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string
  updated: string
  children: ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#F8F9FC]">
      <header className="border-b border-[#E2E6F0] bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-6">
          <Link href="/idstudio">
            <IdStudioLogo size={32} />
          </Link>
          <Link href="/idstudio" className="text-sm font-medium text-[#1A2BC2]">
            Back to ID Studio
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#1A2BC2]">Hyperion ID Studio</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#1B1C1E]">{title}</h1>
        <p className="mt-2 text-sm text-[#9CA3B0]">Last updated {updated}</p>
        <div className="prose mt-8 max-w-none space-y-4 text-sm leading-relaxed text-[#3A3C42]">{children}</div>
      </main>
      <footer className="border-t border-[#E2E6F0] bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap gap-4 px-6 py-6 text-xs text-[#6B7080]">
          <Link href="/idstudio/privacy">Privacy</Link>
          <Link href="/idstudio/terms">Terms</Link>
          <Link href="/idstudio/security">Security</Link>
          <Link href="/idstudio/support">Support</Link>
        </div>
      </footer>
    </div>
  )
}
