'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  FlaskConical,
  HelpCircle,
  Home,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Target,
  User,
} from 'lucide-react';
import { BrandLogo, BrandSearchIcon } from '@/components/ui/BrandLogo';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { isAdmin } from '@/lib/auth/roles';
import { allCatalogConcepts, catalogPaths } from '@/modules/learning/editorial-catalog';
import { getConceptStudyMeta } from '@/modules/learning/catalog-meta';
import { cn } from '@/lib/utils';

const sidebarLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/concepts', label: 'All Concepts', icon: BookOpen },
  { href: '/practice', label: 'Practice Arena', icon: Target },
  { href: '/labs', label: 'Guided Labs', icon: FlaskConical },
  { href: '/bookmarks', label: 'Saved', icon: Bookmark },
  { href: '/profile', label: 'Profile', icon: User },
];

const mobileBottomLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: Home },
  { href: '/concepts', label: 'Concepts', icon: BookOpen },
  { href: '/practice', label: 'Practice', icon: Target },
  { href: '/labs', label: 'Labs', icon: FlaskConical },
  { href: '/bookmarks', label: 'Saved', icon: Bookmark },
];

export function LearnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, user, signingOut, signOut } = useSessionStatus();
  const [collapsed, setCollapsed] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');

  const displayLabel =
    status === 'authenticated'
      ? (user?.displayName || user?.email?.split('@')[0] || 'Learner')
      : status === 'anonymous'
        ? 'Sign in'
        : 'Preview Learner';
  const avatarInitial = displayLabel.charAt(0).toUpperCase() || 'L';
  const canSeeAdminLink =
    status === 'unconfigured' ||
    (status === 'authenticated' && user && isAdmin(user.roles));

  const searchResults = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { concepts: [], paths: [] };

    const matchingConcepts = allCatalogConcepts
      .filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.shortDescription.toLowerCase().includes(q) ||
          c.keywords.some((kw) => kw.toLowerCase().includes(q)),
      )
      .slice(0, 6);

    const matchingPaths = catalogPaths
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.certificationCode.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      )
      .slice(0, 2);

    return { concepts: matchingConcepts, paths: matchingPaths };
  }, [query]);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    setDropdownOpen(false);
    setSearchOpen(false);
    router.push(trimmed ? `/concepts?q=${encodeURIComponent(trimmed)}` : '/concepts');
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface/95 backdrop-blur-sm">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? 'Expand learning sidebar' : 'Collapse learning sidebar'}
              aria-expanded={!collapsed}
              className="hidden lg:inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-canvas/70 text-ink-muted transition-colors hover:border-orange/40 hover:bg-surface-warm hover:text-navy cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <BrandLogo eager />
          </div>

          <div className="relative hidden md:block flex-1 max-w-lg">
            <form onSubmit={handleSearch} role="search" aria-label="Search AWS concepts">
              <div className="relative w-full">
                <BrandSearchIcon />
                <input
                  type="search"
                  value={query}
                  onFocus={() => setDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setDropdownOpen(false), 180)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Search AWS services, concepts, keywords, or CLF-C02 paths..."
                  aria-label="Search AWS services, concepts, keywords, or CLF-C02 paths"
                  className="h-10 w-full rounded-xl border border-border-subtle bg-canvas pl-12 pr-4 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-orange focus:bg-surface"
                />
              </div>
            </form>

            {dropdownOpen &&
              query.trim().length > 0 &&
              (searchResults.concepts.length > 0 || searchResults.paths.length > 0) && (
                <div
                  role="region"
                  aria-label="Instant search matches"
                  className="absolute left-0 right-0 top-12 z-50 rounded-2xl border border-border-subtle bg-surface p-2 shadow-xl"
                >
                  {searchResults.concepts.length > 0 && (
                    <div className="space-y-1">
                      <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        Concepts &amp; AWS Services
                      </p>
                      {searchResults.concepts.map((concept) => {
                        const meta = getConceptStudyMeta(concept);
                        return (
                          <Link
                            key={concept.slug}
                            href={`/concepts/${concept.slug}`}
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-surface-warm"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange/10 text-orange">
                                <CategoryIcon iconKey={meta.iconKey} className="h-4 w-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-navy">
                                  {concept.title}
                                </p>
                                <p className="truncate text-xs text-ink-muted">
                                  {meta.topicGroup} &bull; {meta.estimatedMinutes} min
                                </p>
                              </div>
                            </div>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {searchResults.paths.length > 0 && (
                    <div className="mt-1 border-t border-border-subtle pt-1.5">
                      <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        Certification Paths
                      </p>
                      {searchResults.paths.map((p) => (
                        <Link
                          key={p.slug}
                          href={`/learn/${p.slug}`}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center justify-between rounded-xl px-2.5 py-2 text-sm font-semibold text-navy hover:bg-surface-warm"
                        >
                          <span>
                            {p.title} ({p.certificationCode})
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-orange" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}

                  <div className="mt-1 border-t border-border-subtle pt-1">
                    <Link
                      href={`/concepts?q=${encodeURIComponent(query.trim())}`}
                      onClick={() => setDropdownOpen(false)}
                      className="block rounded-xl px-2.5 py-2 text-center text-xs font-bold text-orange hover:bg-surface-warm"
                    >
                      View all results in All Concepts &rarr;
                    </Link>
                  </div>
                </div>
              )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle search"
              aria-expanded={searchOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border-subtle text-navy hover:bg-surface-warm md:hidden cursor-pointer"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link
              href="/about"
              aria-label="Methodology and Help"
              className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-navy"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span className="hidden lg:inline">Help</span>
            </Link>

            <Link
              href={status === 'anonymous' ? '/auth/sign-in' : '/profile'}
              aria-label={status === 'anonymous' ? 'Sign in' : 'Learner profile'}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border-subtle bg-canvas px-2.5 text-sm font-semibold text-navy transition-colors hover:border-orange/45 hover:bg-surface-warm"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange text-xs font-bold text-white">
                {avatarInitial}
              </span>
              <span className="hidden sm:inline max-w-[140px] truncate">{displayLabel}</span>
            </Link>

            {status === 'authenticated' && (
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void signOut()}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border-subtle px-2.5 text-xs font-heading font-semibold text-ink-muted hover:bg-surface-warm hover:text-navy disabled:opacity-60 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">{signingOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            )}
          </div>
        </div>

        {searchOpen && (
          <form
            onSubmit={handleSearch}
            role="search"
            className="border-t border-border-subtle bg-surface px-4 py-3 md:hidden"
          >
            <div className="flex gap-2">
              <div className="relative flex-1">
                <BrandSearchIcon />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search AWS concepts, keywords..."
                  aria-label="Search AWS concepts"
                  className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-canvas pl-11 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-orange focus:bg-surface"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-orange px-4 text-sm font-heading font-semibold text-white cursor-pointer"
              >
                Go
              </button>
            </div>
          </form>
        )}
      </header>

      <div className="flex flex-1">
        <aside
          aria-label="Learner workspace navigation"
          className={cn(
            'hidden lg:flex shrink-0 flex-col border-r border-border-subtle bg-surface transition-all duration-200',
            collapsed ? 'w-[76px]' : 'w-64',
          )}
        >
          <div className="px-4 pt-4 pb-1">
            {!collapsed && (
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Workspace
              </p>
            )}
          </div>
          <nav className="flex flex-1 flex-col gap-1 px-3 py-2">
            {sidebarLinks.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-heading font-semibold transition-all',
                    active
                      ? 'bg-[#FFF3E8] text-orange shadow-[inset_0_0_0_1px_rgba(198,93,37,0.22)]'
                      : 'text-ink-muted hover:bg-canvas hover:text-navy',
                    collapsed && 'justify-center px-0',
                  )}
                >
                  <Icon
                    className={cn('h-4 w-4 shrink-0', active ? 'text-orange' : 'text-ink-muted')}
                    aria-hidden="true"
                  />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          {!collapsed && canSeeAdminLink && (
            <div className="border-t border-border-subtle p-3">
              <Link
                href="/admin"
                className="flex min-h-[42px] items-center justify-between rounded-xl border border-border-subtle bg-canvas px-3.5 text-xs font-semibold text-ink-muted transition-colors hover:border-orange/40 hover:bg-surface-warm hover:text-navy"
              >
                <span>Admin Studio</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          )}
        </aside>

        <main id="main-content" className="min-w-0 flex-1 flex flex-col justify-between pb-24 lg:pb-0">
          <div>{children}</div>
          <footer className="mt-12 border-t border-border-subtle bg-surface/70 px-4 py-4 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <BrandLogo variant="monochrome" size="sm" href="/dashboard" />
              <p className="text-xs text-ink-muted">
                &copy; {new Date().getFullYear()} ConceptsIn5 AWS Learning Hub &bull;{' '}
                <Link href="/about" className="hover:text-navy hover:underline">
                  Methodology &amp; Trust
                </Link>
              </p>
            </div>
          </footer>
        </main>
      </div>

      <nav
        aria-label="Mobile learner navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-surface/95 backdrop-blur-sm lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {mobileBottomLinks.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-heading font-semibold',
                    active ? 'text-orange' : 'text-ink-muted hover:text-navy',
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
