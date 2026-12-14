'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, ExternalLink, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { buttonClasses } from '@/components/ui/Button';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { cn } from '@/lib/utils';

const publicNavLinks = [
  { href: '/learn', label: 'Learning Paths' },
  { href: '/concepts', label: 'Explore Concepts' },
  { href: '/practice', label: 'Practice' },
  { href: '/labs', label: 'Guided Labs' },
  { href: '/#how-it-works', label: 'How It Works', matchPath: '/about' },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = React.useState<string | null>(null);
  const [scrolled, setScrolled] = React.useState(false);
  const { status, signingOut, signOut } = useSessionStatus();
  const mobileMenuOpen = openPath === pathname;

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isLinkActive = (link: (typeof publicNavLinks)[number]) => {
    if (link.matchPath && pathname === link.matchPath) return true;
    if (link.href.startsWith('/#')) return false;
    return pathname === link.href || pathname.startsWith(`${link.href}/`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header
        className={cn(
          'sticky top-0 z-40 transition-all duration-200',
          scrolled || mobileMenuOpen
            ? 'border-b border-border-subtle bg-surface/95 shadow-[0_2px_14px_rgba(32,32,32,0.04)] backdrop-blur-sm'
            : 'border-b border-border-subtle/60 bg-canvas/90 backdrop-blur-xs',
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <BrandLogo eager />

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
            {publicNavLinks.map((link) => {
              const active = isLinkActive(link);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative py-2 text-[14.5px] font-heading font-semibold transition-colors',
                    active ? 'text-navy' : 'text-ink-muted hover:text-navy',
                  )}
                >
                  {link.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-orange"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className={buttonClasses({ variant: 'ghost', size: 'sm' })}
            >
              Dashboard
            </Link>
            {status === 'authenticated' ? (
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void signOut()}
                className={buttonClasses({ variant: 'outline', size: 'sm' })}
              >
                {signingOut ? 'Signing out...' : 'Sign out'}
              </button>
            ) : (
              <Link
                href="/auth/sign-in"
                className={buttonClasses({ variant: 'outline', size: 'sm' })}
              >
                Sign In
              </Link>
            )}
            <Link
              href="/learn"
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              Start Learning
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpenPath((prev) => (prev === pathname ? null : pathname))}
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-menu"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-border-subtle bg-surface text-navy hover:bg-canvas lg:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div
            id="public-mobile-menu"
            className="border-t border-border-subtle bg-canvas px-4 py-4 sm:px-6 lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-border-subtle/70">
              {publicNavLinks.map((link) => {
                const active = isLinkActive(link);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpenPath(null)}
                    className={cn(
                      'flex min-h-[46px] items-center justify-between px-2 text-sm font-heading font-semibold',
                      active ? 'text-orange' : 'text-navy hover:text-orange',
                    )}
                  >
                    <span>{link.label}</span>
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-orange" aria-hidden="true" />}
                  </Link>
                );
              })}
              <Link
                href="/dashboard"
                onClick={() => setOpenPath(null)}
                className="flex min-h-[46px] items-center px-2 text-sm font-heading font-semibold text-navy hover:text-orange"
              >
                Dashboard
              </Link>
            </nav>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-border-subtle pt-4">
              <Link
                href="/learn"
                onClick={() => setOpenPath(null)}
                className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
              >
                Start Learning
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {status === 'authenticated' ? (
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => void signOut()}
                  className={buttonClasses({ variant: 'outline', size: 'md', className: 'w-full' })}
                >
                  {signingOut ? 'Signing out...' : 'Sign out'}
                </button>
              ) : (
                <Link
                  href="/auth/sign-in"
                  onClick={() => setOpenPath(null)}
                  className={buttonClasses({ variant: 'outline', size: 'md', className: 'w-full' })}
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border-subtle bg-surface">
        <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <BrandLogo />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-muted">
                Making cloud computing easier to understand through visual learning and practical
                experience.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-medium text-ink-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-orange" aria-hidden="true" />
                <span>
                  A product of <strong className="font-semibold text-navy">OS7</strong> — Building
                  the Digital Future
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-4 lg:col-span-8">
              <div>
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-navy">
                  Learning
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-ink-muted">
                  <li>
                    <Link href="/learn" className="transition-colors hover:text-orange">
                      Learning Paths
                    </Link>
                  </li>
                  <li>
                    <Link href="/concepts" className="transition-colors hover:text-orange">
                      Explore Concepts
                    </Link>
                  </li>
                  <li>
                    <Link href="/labs" className="transition-colors hover:text-orange">
                      Guided Labs
                    </Link>
                  </li>
                  <li>
                    <Link href="/practice" className="transition-colors hover:text-orange">
                      Practice Arena
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-navy">
                  Resources
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-ink-muted">
                  <li>
                    <Link href="/#aws-services" className="transition-colors hover:text-orange">
                      AWS Services
                    </Link>
                  </li>
                  <li>
                    <Link href="/bookmarks" className="transition-colors hover:text-orange">
                      Revision Notes
                    </Link>
                  </li>
                  <li>
                    <Link href="/#faq" className="transition-colors hover:text-orange">
                      FAQs
                    </Link>
                  </li>
                  <li>
                    <Link href="/about" className="transition-colors hover:text-orange">
                      How It Works
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-navy">
                  Account
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-ink-muted">
                  <li>
                    <Link href="/dashboard" className="transition-colors hover:text-orange">
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link href="/auth/sign-in" className="transition-colors hover:text-orange">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link href="/profile" className="transition-colors hover:text-orange">
                      Progress
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-navy">
                  Company
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-ink-muted">
                  <li>
                    <a
                      href="https://os7.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 transition-colors hover:text-orange"
                    >
                      <span>OS7 Studio</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://os7.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs transition-colors hover:text-orange"
                    >
                      os7.in
                    </a>
                  </li>
                  <li>
                    <Link href="/" className="transition-colors hover:text-orange">
                      ConceptsIn5
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-border-subtle pt-6 text-xs text-ink-muted md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p>&copy; {new Date().getFullYear()} ConceptsIn5 AWS Learning Hub &bull; OS7.</p>
              <Link href="/about#privacy" className="hover:text-navy hover:underline">
                Privacy Policy
              </Link>
              <Link href="/about#terms" className="hover:text-navy hover:underline">
                Terms of Use
              </Link>
            </div>
            <p>
              Independent original educational platform — practice items are original CLF-C02-style
              questions, not official AWS exam questions.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
