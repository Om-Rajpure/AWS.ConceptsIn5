import * as React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/layout/AdminShell';
import { PublicShell } from '@/components/layout/PublicShell';
import { StateNotice } from '@/components/ui/StateNotice';
import { buttonClasses } from '@/components/ui/Button';
import { getOptionalUser } from '@/lib/auth/require-user';
import { isAdmin } from '@/lib/auth/roles';
import { isSupabaseConfigured } from '@/lib/env';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (isSupabaseConfigured()) {
    const actor = await getOptionalUser();
    if (!actor) {
      redirect('/auth/sign-in?next=/admin');
    }

    if (!isAdmin(actor.roles)) {
      return (
        <PublicShell>
          <div className="mx-auto max-w-2xl px-4 py-14">
            <StateNotice
              kind="forbidden"
              title="Administrator Access Required"
              description="Your account is signed in with standard user permissions and does not have administrator access to the Admin Content Studio."
              actionSlot={
                <Link href="/dashboard" className={buttonClasses({ variant: 'primary' })}>
                  Return to Learner Dashboard
                </Link>
              }
            />
          </div>
        </PublicShell>
      );
    }

    return <AdminShell previewMode={false}>{children}</AdminShell>;
  }

  return <AdminShell previewMode>{children}</AdminShell>;
}
