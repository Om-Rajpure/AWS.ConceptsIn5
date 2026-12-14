'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/FormControls';
import { SegmentedControl } from '@/components/ui/Tabs';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { isSupabaseConfigured } from '@/lib/env';
import { sanitizeRedirectPath } from '@/lib/security/redirect';

type AuthMode = 'signin' | 'signup' | 'recovery';

export function AuthFormShell({ initialMode = 'signin' }: { initialMode?: 'signin' | 'signup' }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabaseReady = isSupabaseConfigured();
  const nextPath = sanitizeRedirectPath(searchParams.get('next'), '/dashboard');
  const callbackError = searchParams.get('error');

  const [mode, setMode] = React.useState<AuthMode>(initialMode);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [displayName, setDisplayName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(
    callbackError === 'auth_callback_failed'
      ? 'Verification or recovery link is invalid or expired. Please request a new one.'
      : null,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const normalizedEmail = email.trim();
    if (!normalizedEmail.includes('@') || normalizedEmail.length < 5) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode !== 'recovery' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setNotice(
        mode === 'recovery'
          ? 'If an account matches that email, recovery instructions will be sent once Supabase Auth is configured.'
          : 'Supabase Auth is not configured in this environment yet. Public learning and local browser preview remain available without signing in.',
      );
      return;
    }

    setLoading(true);
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';

      if (mode === 'recovery') {
        await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${origin}/auth/callback?next=/auth/reset-password`,
        });
        // Non-enumerating confirmation per Security Spec §4.3
        setNotice(
          'If an account matches that email, password recovery instructions have been sent.',
        );
        return;
      }

      if (mode === 'signup') {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
            data: displayName.trim() ? { display_name: displayName.trim() } : undefined,
          },
        });

        if (signUpErr) {
          const msg = signUpErr.message || '';
          setError(
            msg.toLowerCase().includes('failed to fetch')
              ? 'Unable to reach Supabase Auth. Verify NEXT_PUBLIC_SUPABASE_URL in .env.local (do not leave placeholder URLs) and confirm your Supabase project is active.'
              : msg || 'Unable to create account. Please try again.',
          );
          return;
        }

        if (data.session) {
          router.push(nextPath);
          router.refresh();
          return;
        }

        setNotice(
          'Account created. Check your inbox and click the verification link to complete sign-in.',
        );
        return;
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (signInErr) {
        setError('Invalid email or password, or your email has not been verified yet.');
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(
        msg.toLowerCase().includes('failed to fetch')
          ? 'Unable to reach Supabase Auth. Verify NEXT_PUBLIC_SUPABASE_URL in .env.local (do not leave placeholder URLs) and confirm your Supabase project is active.'
          : msg || 'Authentication request failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <BrandLogo eager />
          <Link href="/learn" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Learn
          </Link>
        </div>
      </header>

      <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <div className="mb-6 text-center">
            <BrandLogo variant="icon" href="" size="md" className="mx-auto mb-3" />
            <h1 className="font-heading text-2xl font-extrabold text-navy">
              {mode === 'recovery' ? 'Reset your password' : 'Welcome to ConceptsIn5'}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Save your progress, bookmarks, and practice attempt history.
            </p>
          </div>

          {mode !== 'recovery' && (
            <div className="mb-6 flex justify-center">
              <SegmentedControl
                ariaLabel="Authentication mode"
                value={mode}
                onChange={(val) => {
                  setMode(val);
                  setError(null);
                  setNotice(null);
                }}
                options={[
                  { id: 'signin', label: 'Sign in' },
                  { id: 'signup', label: 'Create account' },
                ]}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'signup' && (
              <Input
                label="Display name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Aarav Sharma"
                autoComplete="name"
                maxLength={120}
              />
            )}

            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />

            {mode !== 'recovery' && (
              <Input
                label="Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                helperText={
                  mode === 'signup' ? 'Use at least 8 characters with letters and numbers.' : undefined
                }
              />
            )}

            {error && (
              <Callout variant="error" title="Check your details">
                <p>{error}</p>
              </Callout>
            )}

            {notice && (
              <Callout variant="info" title="Notice">
                <p>{notice}</p>
                {!supabaseReady && (
                  <p className="mt-2">
                    <Link href="/dashboard" className="font-semibold text-cloud-blue underline">
                      Continue in Local Preview Dashboard &rarr;
                    </Link>
                  </p>
                )}
              </Callout>
            )}

            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              {mode === 'signin'
                ? 'Sign in'
                : mode === 'signup'
                  ? 'Create free account'
                  : 'Send recovery instructions'}
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-between text-xs text-ink-muted">
            {mode === 'recovery' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setNotice(null);
                }}
                className="font-semibold text-cloud-blue hover:underline cursor-pointer"
              >
                &larr; Back to sign in
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('recovery');
                  setError(null);
                  setNotice(null);
                }}
                className="font-semibold text-cloud-blue hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            )}
            <span className="inline-flex items-center gap-1">
              <ShieldCheck
                className={`h-3.5 w-3.5 ${supabaseReady ? 'text-success' : 'text-ink-muted'}`}
                aria-hidden="true"
              />
              {supabaseReady ? 'Supabase Auth' : 'Local Preview Mode'}
            </span>
          </div>

          <p className="mt-6 border-t border-border-subtle pt-4 text-center text-xs text-ink-muted">
            Public lessons are always open without an account. Read our{' '}
            <Link href="/about#terms" className="underline hover:text-navy">
              Terms
            </Link>{' '}
            and{' '}
            <Link href="/about#privacy" className="underline hover:text-navy">
              Privacy Notice
            </Link>
            .
          </p>
        </Card>
      </main>
    </div>
  );
}
