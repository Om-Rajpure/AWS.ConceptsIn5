import * as React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/layout/AdminShell';
import { PublicShell } from '@/components/layout/PublicShell';
import { StateNotice } from '@/components/ui/StateNotice';
import { buttonClasses } from '@/components/ui/Button';
import { getOptionalUser } from '@/lib/auth/require-user';
import { EDITOR_PLUS_ROLES, hasAnyRole } from '@/lib/auth/roles';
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

    if (!hasAnyRole(actor.roles, EDITOR_PLUS_ROLES)) {
      return (
        <PublicShell>
          <div className="mx-auto max-w-2xl px-4 py-14">
            <StateNotice
              kind="forbidden"
              title="Editorial Access Required"
              description="Your account is signed in as a learner and does not have editor, publisher, or administrator permissions for the Admin Content Studio."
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
