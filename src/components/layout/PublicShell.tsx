'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { buttonClasses } from '@/components/ui/Button';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { cn } from '@/lib/utils';

const publicNavLinks = [
  { href: '/learn', label: 'Learning Paths' },
  { href: '/concepts/aws-global-infrastructure', label: 'Sample Concept' },
  { href: '/practice', label: 'Practice' },
  { href: '/labs', label: 'Guided Labs' },
  { href: '/about', label: 'How It Works' },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = React.useState<string | null>(null);
  const { status, signingOut, signOut } = useSessionStatus();
  const mobileMenuOpen = openPath === pathname;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo eager />

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {publicNavLinks.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'rounded-lg px-3 py-2 text-sm font-heading font-semibold transition-colors',
                    active
                      ? 'bg-cloud-blue/8 text-cloud-blue'
                      : 'text-ink-muted hover:bg-canvas hover:text-navy',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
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
                Sign in
              </Link>
            )}
            <Link
              href="/learn"
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              Start Learning
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpenPath((prev) => (prev === pathname ? null : pathname))}
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-menu"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle text-navy hover:bg-canvas md:hidden cursor-pointer"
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
            className="border-t border-border-subtle bg-surface px-4 py-4 md:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {publicNavLinks.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'flex min-h-[44px] items-center rounded-lg px-3 text-sm font-heading font-semibold',
                      active ? 'bg-cloud-blue/8 text-cloud-blue' : 'text-ink hover:bg-canvas',
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/dashboard"
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-heading font-semibold text-ink hover:bg-canvas"
              >
                Learner Dashboard
              </Link>
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-border-subtle pt-4">
              <Link
                href="/learn"
                className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
              >
                Start Learning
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
                  className={buttonClasses({ variant: 'outline', size: 'md', className: 'w-full' })}
                >
                  Sign in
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
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <div className="max-w-sm">
              <BrandLogo />
              <p className="mt-3 text-sm text-ink-muted">
                Learn visually. Listen anytime. Practise confidently. Beginner-friendly AWS
                learning built around deep conceptual clarity and CLF-C02 exam preparation.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 text-sm">
              <div>
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-navy">
                  Learn
                </h2>
                <ul className="mt-3 space-y-2 text-ink-muted">
                  <li>
                    <Link href="/learn" className="hover:text-navy">
                      Learning Paths
                    </Link>
                  </li>
                  <li>
                    <Link href="/learn/aws-cloud-practitioner-clf-c02" className="hover:text-navy">
                      CLF-C02 Path
                    </Link>
                  </li>
                  <li>
                    <Link href="/practice" className="hover:text-navy">
                      Practice Arena
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-navy">
                  Platform
                </h2>
                <ul className="mt-3 space-y-2 text-ink-muted">
                  <li>
                    <Link href="/about" className="hover:text-navy">
                      Methodology &amp; Trust
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard" className="hover:text-navy">
                      Learner Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link href="/admin" className="hover:text-navy">
                      Admin Studio
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-navy">
                  Policies
                </h2>
                <ul className="mt-3 space-y-2 text-ink-muted">
                  <li>
                    <Link href="/about#privacy" className="hover:text-navy">
                      Privacy Notice
                    </Link>
                  </li>
                  <li>
                    <Link href="/about#terms" className="hover:text-navy">
                      Terms of Use
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-2 border-t border-border-subtle pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
            <p>&copy; {new Date().getFullYear()} ConceptsIn5 AWS Learning Hub. Free-first education.</p>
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
