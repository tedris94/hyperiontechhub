'use client'

import { useEffect, useState } from 'react'
import { ChevronUp } from 'lucide-react'

/** Floating control for ICMS public pages — uses tenant CSS variables. */
export default function IcmsBackToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!visible) return null

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-6 right-6 z-[60] flex h-11 w-11 items-center justify-center rounded-full border border-[color:var(--icms-gold)]/40 bg-[color:var(--icms-forest)] text-white shadow-lg transition hover:scale-105 hover:bg-[color:var(--icms-emerald)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--icms-gold)] md:bottom-8 md:right-8"
      aria-label="Back to top"
    >
      <ChevronUp className="h-5 w-5" strokeWidth={2.25} />
    </button>
  )
}
