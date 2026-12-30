'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Bars3Icon, ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useAuth } from '@/contexts/AuthContext';
import { useSiteContent } from '@/contexts/SiteContentContext';

const MORE_HREFS = ['/courses', '/training', '/industries/mosques', '/industries/smes'];

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const { isAuthenticated } = useAuth();
  const siteContent = useSiteContent();
  const { header, site } = siteContent;
  const moreNavigation = MORE_HREFS.map((href) =>
    header.navigation.find((item) => item.href === href),
  ).filter((item): item is (typeof header.navigation)[number] => Boolean(item));
  const primaryNavigation = header.navigation.filter((item) => !MORE_HREFS.includes(item.href));

  useEffect(() => {
    if (!moreOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreOpen]);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <Image
              src={site.logo.src}
              alt={site.logo.alt}
              width={140}
              height={40}
              className="h-10 w-auto"
              priority
            />
          </Link>
          
          {/* Navigation */}
          <nav className="hidden lg:flex items-center space-x-6 xl:space-x-8">
            {primaryNavigation.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="transition-colors text-base text-[#1B1C1E] hover:text-[#1A2BC2] whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
            {moreNavigation.length > 0 && (
              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 transition-colors text-base text-[#1B1C1E] hover:text-[#1A2BC2] whitespace-nowrap"
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  onClick={() => setMoreOpen((open) => !open)}
                >
                  More
                  <ChevronDownIcon className={`h-4 w-4 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
                </button>
                {moreOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-3 min-w-44 rounded-lg border border-gray-200 bg-white py-2 shadow-lg"
                  >
                    {moreNavigation.map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        role="menuitem"
                        className="block px-4 py-2 text-sm text-[#1B1C1E] hover:bg-gray-50 hover:text-[#1A2BC2] whitespace-nowrap"
                        onClick={() => setMoreOpen(false)}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>
          
          {/* CTA Buttons */}
          <div className="hidden lg:flex items-center space-x-4">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 text-[#1B1C1E] border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {header.cta.dashboardLabel}
              </Link>
            ) : (
              <Link
                href="/login"
                className="px-4 py-2 text-[#1B1C1E] border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {header.cta.loginLabel}
              </Link>
            )}
            <Link
              href={header.cta.primary.href}
              className="px-4 py-2 bg-[#1A2BC2] hover:bg-[#0D0D52] text-white rounded-lg transition-colors"
            >
              {header.cta.primary.label}
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            className="lg:hidden p-2 text-gray-700"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? (
              <XMarkIcon className="h-6 w-6" />
            ) : (
              <Bars3Icon className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-4 pb-4 border-t border-gray-200">
            <nav className="flex flex-col space-y-2 pt-4">
              {primaryNavigation.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="text-[#1B1C1E] hover:text-[#1A2BC2] font-medium py-2 transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              {moreNavigation.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 pb-1">More</p>
                  {moreNavigation.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="block text-[#1B1C1E] hover:text-[#1A2BC2] font-medium py-2 transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
              <div className="flex flex-col gap-2 pt-2">
                {isAuthenticated ? (
                  <Link
                    href="/dashboard"
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 text-center"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {header.cta.dashboardLabel}
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 text-center"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {header.cta.loginLabel}
                  </Link>
                )}
                <Link
                  href={header.cta.primary.href}
                  className="px-4 py-2 bg-[#1A2BC2] hover:bg-[#0D0D52] text-white rounded-lg text-center transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {header.cta.primary.label}
                </Link>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
