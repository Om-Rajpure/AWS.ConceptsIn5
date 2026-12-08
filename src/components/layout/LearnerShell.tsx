'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bookmark,
  BookOpen,
  Compass,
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
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { EDITOR_PLUS_ROLES, hasAnyRole } from '@/lib/auth/roles';
import { cn } from '@/lib/utils';

const sidebarLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/learn', label: 'Learning Paths', icon: Compass },
  { href: '/concepts/aws-global-infrastructure', label: 'Concepts', icon: BookOpen },
  { href: '/practice', label: 'Practice', icon: Target },
  { href: '/labs', label: 'Guided Labs', icon: FlaskConical },
  { href: '/bookmarks', label: 'Saved', icon: Bookmark },
  { href: '/profile', label: 'Profile', icon: User },
];

const mobileBottomLinks = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/learn', label: 'Learn', icon: Compass },
  { href: '/practice', label: 'Practice', icon: Target },
  { href: '/bookmarks', label: 'Saved', icon: Bookmark },
  { href: '/profile', label: 'Profile', icon: User },
];

export function LearnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, user, signingOut, signOut } = useSessionStatus();
  const [collapsed, setCollapsed] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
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
    (status === 'authenticated' && user && hasAnyRole(user.roles, EDITOR_PLUS_ROLES));

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/learn?q=${encodeURIComponent(trimmed)}` : '/learn');
    setSearchOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? 'Expand learning sidebar' : 'Collapse learning sidebar'}
              aria-expanded={!collapsed}
              className="hidden lg:inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle text-ink-muted hover:bg-canvas hover:text-navy cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <BrandLogo />
          </div>

          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Search AWS concepts"
            className="hidden md:flex flex-1 max-w-md items-center"
          >
            <div className="relative w-full">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search AWS concepts, topics, paths..."
                aria-label="Search AWS concepts, topics, paths"
                className="h-10 w-full rounded-lg border border-border-subtle bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-cloud-blue focus:bg-surface"
              />
            </div>
          </form>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle search"
              aria-expanded={searchOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle text-navy hover:bg-canvas md:hidden cursor-pointer"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link
              href="/about"
              aria-label="Methodology and Help"
              className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-ink-muted hover:bg-canvas hover:text-navy"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span className="hidden lg:inline">Help</span>
            </Link>

            <Link
              href={status === 'anonymous' ? '/auth/sign-in' : '/profile'}
              aria-label={status === 'anonymous' ? 'Sign in' : 'Learner profile'}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-subtle bg-canvas px-2.5 text-sm font-semibold text-navy hover:border-cloud-blue/30"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cloud-blue text-xs font-bold text-white">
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
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border-subtle px-2.5 text-xs font-heading font-semibold text-ink-muted hover:bg-canvas hover:text-navy disabled:opacity-60 cursor-pointer"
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
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search AWS concepts..."
                aria-label="Search AWS concepts"
                className="min-h-[44px] flex-1 rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-orange px-4 text-sm font-heading font-semibold text-white cursor-pointer"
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
            collapsed ? 'w-[72px]' : 'w-60',
          )}
        >
          <nav className="flex flex-1 flex-col gap-1 p-3">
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
                    'flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-heading font-semibold transition-colors',
                    active
                      ? 'bg-cloud-blue/10 text-cloud-blue'
                      : 'text-ink-muted hover:bg-canvas hover:text-navy',
                    collapsed && 'justify-center px-0',
                  )}
                >
                  <Icon
                    className={cn('h-4 w-4 shrink-0', active && 'text-orange')}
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
                className="flex min-h-[40px] items-center justify-between rounded-lg border border-border-subtle bg-canvas px-3 text-xs font-semibold text-ink-muted hover:text-navy"
              >
                <span>Admin Studio</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          )}
        </aside>

        <main id="main-content" className="min-w-0 flex-1 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      <nav
        aria-label="Mobile learner navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-surface/95 backdrop-blur-xs lg:hidden"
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
