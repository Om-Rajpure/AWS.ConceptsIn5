'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSessionStatus } from '@/components/auth/SessionStatusProvider';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/FormControls';
import { SkeletonBlock, StateNotice } from '@/components/ui/StateNotice';

export default function ProfilePage() {
  const { status, user, signingOut, refreshSession, signOut } = useSessionStatus();
  const [displayNameDraft, setDisplayNameDraft] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const effectiveDisplayName =
    displayNameDraft !== null ? displayNameDraft : (user?.displayName ?? '');

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    const trimmed = effectiveDisplayName.trim();
    if (!trimmed) {
      setFeedback({
        tone: 'error',
        message: 'Display name cannot be empty.',
      });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/v1/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ displayName: trimmed }),
      });
      const json = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setFeedback({
          tone: 'error',
          message: json.error?.message ?? 'Could not save your profile.',
        });
        return;
      }

      setDisplayNameDraft(trimmed);
      await refreshSession();
      setFeedback({
        tone: 'success',
        message: 'Profile updated successfully.',
      });
    } catch {
      setFeedback({
        tone: 'error',
        message: 'Network error while updating your profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <SkeletonBlock className="h-12 w-64" />
        <SkeletonBlock className="h-56 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
            Profile &amp; Account
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage your learner display name and session preferences.
          </p>
        </div>
        {status === 'authenticated' ? (
          <Badge tone="success">Authenticated Session</Badge>
        ) : status === 'anonymous' ? (
          <Badge tone="navy">Signed Out</Badge>
        ) : (
          <Badge tone="warning">Local Preview Mode</Badge>
        )}
      </div>

      {status === 'unconfigured' && (
        <Callout variant="warning" title="Supabase authentication is not configured yet">
          The platform is running in graceful local preview mode. Once Supabase credentials are
          configured in your environment, this page manages your live profile and active session.
        </Callout>
      )}

      {status === 'anonymous' && (
        <StateNotice
          kind="empty"
          title="Sign in to view and edit your profile"
          description="Your display name, saved bookmarks, and synchronized lesson progress are tied to your account."
          actionSlot={
            <Link href="/auth/sign-in?next=/profile" className={buttonClasses({ variant: 'primary' })}>
              Sign In
            </Link>
          }
        />
      )}

      {status === 'authenticated' && user && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-navy">Account Details</h2>
            <div className="flex flex-wrap gap-1.5">
              {user.roles.map((role) => (
                <Badge key={role} tone={role === 'learner' ? 'navy' : 'orange'} className="capitalize">
                  {role}
                </Badge>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Display Name"
                value={effectiveDisplayName}
                onChange={(e) => setDisplayNameDraft(e.target.value)}
                helperText="Visible on your private learner dashboard."
                maxLength={120}
              />
              <Input
                label="Account Email"
                value={user.email ?? 'No email available'}
                readOnly
                helperText="Managed via Supabase Auth."
              />
            </div>

            {feedback && (
              <p
                role={feedback.tone === 'error' ? 'alert' : 'status'}
                className={
                  feedback.tone === 'error'
                    ? 'text-xs font-medium text-error'
                    : 'text-xs font-medium text-success'
                }
              >
                {feedback.message}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
                <Link href="/about#privacy" className={buttonClasses({ variant: 'outline' })}>
                  Privacy Notice
                </Link>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={signingOut}
                onClick={() => void signOut()}
              >
                {signingOut ? 'Signing out...' : 'Sign Out'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {status === 'unconfigured' && (
        <Card>
          <h2 className="font-heading text-lg font-bold text-navy">Learner Details (Preview)</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Display Name"
              defaultValue="Learner Preview"
              helperText="Editable once authenticated via Supabase."
              readOnly
            />
            <Input
              label="Primary Certification Goal"
              defaultValue="AWS Certified Cloud Practitioner (CLF-C02)"
              readOnly
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/auth/sign-in" className={buttonClasses({ variant: 'primary' })}>
              Sign In / Create Account
            </Link>
            <Link href="/about#privacy" className={buttonClasses({ variant: 'outline' })}>
              Privacy Notice
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
