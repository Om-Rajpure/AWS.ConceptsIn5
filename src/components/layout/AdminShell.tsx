'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CheckSquare,
  ExternalLink,
  FileText,
  FlaskConical,
  FolderKanban,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { cn } from '@/lib/utils';

const adminLinks = [
  { href: '/admin', label: 'Overview', icon: LayoutGrid },
  { href: '/admin/taxonomy', label: 'Taxonomy', icon: Layers },
  { href: '/admin/content', label: 'Content Library', icon: FileText },
  { href: '/admin/questions', label: 'Question Bank', icon: HelpCircle },
  { href: '/admin/labs', label: 'Guided Labs', icon: FlaskConical },
  { href: '/admin/review-queue', label: 'Review Queue', icon: CheckSquare },
  { href: '/admin/assets', label: 'Asset Library', icon: ImageIcon },
  { href: '/admin/users', label: 'Users & Access', icon: Users },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminShell({
  children,
  previewMode = false,
}: {
  children: React.ReactNode;
  previewMode?: boolean;
}) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = React.useState<string | null>(null);
  const { status, user, signingOut, signOut } = useSessionStatus();
  const drawerOpen = openPath === pathname;

  const navList = (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1 p-3">
      {adminLinks.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== '/admin' && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-heading font-semibold transition-colors',
              active
                ? 'bg-orange/12 text-orange'
                : 'text-ink-muted hover:bg-canvas hover:text-navy',
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy text-white">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpenPath((prev) => (prev === pathname ? null : pathname))}
              aria-label={drawerOpen ? 'Close admin menu' : 'Open admin menu'}
              aria-expanded={drawerOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 text-white hover:bg-white/10 lg:hidden cursor-pointer"
            >
              {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <BrandLogo href="/admin" inverted subtitle="Admin Content Studio" size="sm" eager />
            <Badge tone="orange" className="hidden sm:inline-flex border-soft-orange/30 bg-white/10 text-soft-orange">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Editorial Workspace
            </Badge>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/20 px-3 text-xs sm:text-sm font-heading font-semibold text-white hover:bg-white/10"
            >
              <span>Learner View</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/admin/content/new"
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-orange px-3.5 text-sm font-heading font-semibold text-white hover:bg-orange-hover"
            >
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
              New Concept
            </Link>
            {status === 'authenticated' && (
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void signOut()}
                aria-label={`Sign out ${user?.displayName ?? user?.email ?? ''}`.trim()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/20 px-3 text-xs sm:text-sm font-heading font-semibold text-white hover:bg-white/10 disabled:opacity-60 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{signingOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {previewMode && (
        <div className="border-b border-warning/30 bg-warning/10 px-4 py-2 text-xs text-navy sm:px-6">
          <strong>Local preview mode:</strong> Supabase environment variables are not configured.
          Admin routes show structural workspace previews; authentication and live DB persistence require Supabase setup.
        </div>
      )}

      {drawerOpen && (
        <div className="border-b border-border-subtle bg-surface lg:hidden">
          {navList}
        </div>
      )}

      <div className="flex flex-1">
        <aside className="hidden w-60 shrink-0 border-r border-border-subtle bg-surface lg:block">
          {navList}
        </aside>
        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
