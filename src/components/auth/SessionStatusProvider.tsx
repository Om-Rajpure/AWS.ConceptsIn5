'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import type { AppRole } from '@/lib/auth/roles';

export interface SessionUserSummary {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarAssetId: string | null;
  roles: AppRole[];
  createdAt: string | null;
  updatedAt: string | null;
}

export type AuthStatus = 'loading' | 'unconfigured' | 'anonymous' | 'authenticated';

export interface SessionStatusContextValue {
  status: AuthStatus;
  user: SessionUserSummary | null;
  signingOut: boolean;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
}

const defaultContext: SessionStatusContextValue = {
  status: 'unconfigured',
  user: null,
  signingOut: false,
  refreshSession: async () => {},
  signOut: async () => {},
};

const SessionStatusContext = React.createContext<SessionStatusContextValue>(defaultContext);

export function useSessionStatus(): SessionStatusContextValue {
  return React.useContext(SessionStatusContext);
}

async function fetchMeSession(): Promise<{
  status: AuthStatus;
  user: SessionUserSummary | null;
}> {
  const response = await fetch('/api/v1/me', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  });

  if (response.status === 401) {
    return { status: 'anonymous', user: null };
  }

  if (response.status === 422) {
    return { status: 'unconfigured', user: null };
  }

  if (!response.ok) {
    return { status: 'anonymous', user: null };
  }

  const payload = (await response.json()) as { data?: SessionUserSummary };
  if (payload?.data?.id) {
    return { status: 'authenticated', user: payload.data };
  }

  return { status: 'anonymous', user: null };
}

export function SessionStatusProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const configured = isSupabaseConfigured();

  const [status, setStatus] = React.useState<AuthStatus>(() =>
    configured ? 'loading' : 'unconfigured',
  );
  const [user, setUser] = React.useState<SessionUserSummary | null>(null);
  const [signingOut, setSigningOut] = React.useState(false);

  const refreshSession = React.useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setStatus('unconfigured');
      setUser(null);
      return;
    }
    try {
      const next = await fetchMeSession();
      setStatus(next.status);
      setUser(next.user);
    } catch {
      setStatus('anonymous');
      setUser(null);
    }
  }, []);

  React.useEffect(() => {
    if (!configured) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const next = await fetchMeSession();
        if (!cancelled) {
          setStatus(next.status);
          setUser(next.user);
        }
      } catch {
        if (!cancelled) {
          setStatus('anonymous');
          setUser(null);
        }
      }
    })();

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return () => {
        cancelled = true;
      };
    }

    const { data: subscription } = supabase.auth.onAuthStateChange(() => {
      if (!cancelled) {
        void refreshSession();
      }
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, [configured, refreshSession]);

  const signOut = React.useCallback(async () => {
    setSigningOut(true);
    try {
      await fetch('/api/v1/me/sign-out', {
        method: 'POST',
        credentials: 'same-origin',
      });
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      setStatus(isSupabaseConfigured() ? 'anonymous' : 'unconfigured');
      setUser(null);
      router.push('/auth/sign-in');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }, [router]);

  const value = React.useMemo<SessionStatusContextValue>(
    () => ({
      status,
      user,
      signingOut,
      refreshSession,
      signOut,
    }),
    [status, user, signingOut, refreshSession, signOut],
  );

  return (
    <SessionStatusContext.Provider value={value}>
      {children}
    </SessionStatusContext.Provider>
  );
}
