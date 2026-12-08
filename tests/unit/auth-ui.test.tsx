import * as React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthFormShell } from '@/components/forms/AuthFormShell';
import ProfilePage from '@/app/(learning)/profile/page';
import BookmarksPage from '@/app/(learning)/bookmarks/page';

const mockUseSessionStatus = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/profile',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/env', () => ({
  isSupabaseConfigured: () => false,
  getPublicEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
}));

vi.mock('@/lib/supabase/browser', () => ({
  createSupabaseBrowserClient: () => null,
}));

vi.mock('@/components/auth/SessionStatusProvider', () => ({
  useSessionStatus: () => mockUseSessionStatus(),
}));

describe('Phase 4 authentication and learner UI states', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('renders AuthFormShell validation and graceful unconfigured recovery fallback', async () => {
    const user = userEvent.setup();
    render(<AuthFormShell initialMode="signin" />);

    await user.type(screen.getByLabelText(/Email/i), 'user@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'short');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Forgot password\?/i }));
    await user.click(screen.getByRole('button', { name: 'Send recovery instructions' }));
    expect(
      screen.getByText(/If an account matches that email, recovery instructions will be sent once Supabase Auth is configured\./i),
    ).toBeInTheDocument();
  });

  it('renders ProfilePage anonymous state and authenticated display name update flow', async () => {
    const user = userEvent.setup();
    const refreshSession = vi.fn().mockResolvedValue(undefined);
    const signOut = vi.fn().mockResolvedValue(undefined);

    mockUseSessionStatus.mockReturnValueOnce({
      status: 'anonymous',
      user: null,
      signingOut: false,
      refreshSession,
      signOut,
    });

    const { rerender } = render(<ProfilePage />);
    expect(screen.getByText('Sign in to view and edit your profile')).toBeInTheDocument();

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { displayName: 'Updated Learner' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    mockUseSessionStatus.mockReturnValue({
      status: 'authenticated',
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'learner@example.com',
        displayName: 'Initial Learner',
        avatarAssetId: null,
        roles: ['learner'],
        createdAt: null,
        updatedAt: null,
      },
      signingOut: false,
      refreshSession,
      signOut,
    });

    rerender(<ProfilePage />);
    const input = screen.getByLabelText('Display Name');
    await user.clear(input);
    await user.type(input, 'Updated Learner');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/me',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ displayName: 'Updated Learner' }),
      }),
    );
    expect(await screen.findByText('Profile updated successfully.')).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('renders authenticated BookmarksPage list and supports deleting an item via API', async () => {
    const user = userEvent.setup();
    const bookmarkId = '33333333-3333-4333-8333-333333333333';

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            items: [
              {
                id: bookmarkId,
                target_type: 'concept',
                concept_id: '22222222-2222-4222-8222-222222222222',
                question_id: null,
                note: null,
                created_at: '2026-12-08T10:00:00Z',
                concepts: {
                  id: '22222222-2222-4222-8222-222222222222',
                  slug: 'aws-global-infrastructure',
                  title: 'AWS Global Infrastructure',
                  category: 'Cloud Concepts',
                },
              },
            ],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { deleted: true } }),
      });
    vi.stubGlobal('fetch', fetchMock);

    mockUseSessionStatus.mockReturnValue({
      status: 'authenticated',
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'learner@example.com',
        displayName: 'Asha',
        avatarAssetId: null,
        roles: ['learner'],
        createdAt: null,
        updatedAt: null,
      },
      signingOut: false,
      refreshSession: vi.fn(),
      signOut: vi.fn(),
    });

    render(<BookmarksPage />);
    expect(await screen.findByText('AWS Global Infrastructure')).toBeInTheDocument();

    const removeBtn = screen.getByRole('button', {
      name: /Remove AWS Global Infrastructure from saved items/i,
    });
    await user.click(removeBtn);

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/v1/me/bookmarks/${bookmarkId}`,
      expect.objectContaining({ method: 'DELETE' }),
    );
    expect(await screen.findByText('No saved bookmarks yet')).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
