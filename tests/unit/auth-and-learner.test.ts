import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { sanitizeRedirectPath } from '@/lib/security/redirect';
import {
  checkRateLimit,
  clearRateLimitStoresForTest,
  enforceRateLimit,
  RateLimitedError,
} from '@/lib/security/rate-limit';
import { isProtectedRoutePath } from '@/lib/supabase/middleware';
import {
  createBookmarkSchema,
  updateMeProfileSchema,
  upsertConceptProgressSchema,
} from '@/lib/validation/learner.schemas';
import {
  NotFoundError,
  UnauthenticatedError,
  UnprocessableEntityError,
} from '@/lib/api/errors';

const mockRequireUser = vi.fn();
const mockGetOptionalUser = vi.fn();
const mockIsSupabaseConfigured = vi.fn();
const mockCreateSupabaseServerClient = vi.fn();
const mockRedirect = vi.fn((target: string) => {
  throw new Error(`NEXT_REDIRECT:${target}`);
});

const mockGetMeProfile = vi.fn();
const mockUpdateMeProfile = vi.fn();
const mockGetLearnerDashboardSummary = vi.fn();
const mockListLearnerProgress = vi.fn();
const mockUpsertConceptProgress = vi.fn();
const mockListLearnerBookmarks = vi.fn();
const mockCreateLearnerBookmark = vi.fn();
const mockDeleteLearnerBookmark = vi.fn();

vi.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
  usePathname: () => '/admin',
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/env', () => ({
  isSupabaseConfigured: () => mockIsSupabaseConfigured(),
  getPublicEnv: () => ({
    NEXT_PUBLIC_SUPABASE_URL: undefined,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined,
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
  getServerEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
}));

vi.mock('@/lib/auth/require-user', () => ({
  requireUser: () => mockRequireUser(),
  getOptionalUser: () => mockGetOptionalUser(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: () => mockCreateSupabaseServerClient(),
}));

vi.mock('@/modules/identity/identity.service', () => ({
  getMeProfile: (...args: unknown[]) => mockGetMeProfile(...args),
  updateMeProfile: (...args: unknown[]) => mockUpdateMeProfile(...args),
}));

vi.mock('@/modules/progress/progress.service', () => ({
  getLearnerDashboardSummary: (...args: unknown[]) => mockGetLearnerDashboardSummary(...args),
  listLearnerProgress: (...args: unknown[]) => mockListLearnerProgress(...args),
  upsertConceptProgress: (...args: unknown[]) => mockUpsertConceptProgress(...args),
}));

vi.mock('@/modules/bookmarks/bookmarks.service', () => ({
  listLearnerBookmarks: (...args: unknown[]) => mockListLearnerBookmarks(...args),
  createLearnerBookmark: (...args: unknown[]) => mockCreateLearnerBookmark(...args),
  deleteLearnerBookmark: (...args: unknown[]) => mockDeleteLearnerBookmark(...args),
}));

vi.mock('@/modules/learning/learning.service', () => ({
  searchPublishedContent: vi.fn().mockResolvedValue([]),
}));

describe('Phase 4 security utilities', () => {
  beforeEach(() => {
    clearRateLimitStoresForTest();
  });

  it('sanitizes internal redirect targets and rejects open redirects', () => {
    expect(sanitizeRedirectPath('/dashboard')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/concepts/iam?mode=revise')).toBe('/concepts/iam?mode=revise');
    expect(sanitizeRedirectPath('https://evil.example/phish')).toBe('/dashboard');
    expect(sanitizeRedirectPath('//evil.example/phish')).toBe('/dashboard');
    expect(sanitizeRedirectPath('javascript:alert(1)')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/auth/sign-in')).toBe('/dashboard');
    expect(sanitizeRedirectPath(null, '/profile')).toBe('/profile');
  });

  it('enforces sliding-window rate limits cleanly', () => {
    const first = checkRateLimit({
      namespace: 'test-ns',
      key: 'user-1',
      limit: 2,
      windowMs: 60_000,
    });
    const second = checkRateLimit({
      namespace: 'test-ns',
      key: 'user-1',
      limit: 2,
      windowMs: 60_000,
    });
    const third = checkRateLimit({
      namespace: 'test-ns',
      key: 'user-1',
      limit: 2,
      windowMs: 60_000,
    });
    expect(first).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
    expect(second).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    expect(() =>
      enforceRateLimit({ namespace: 'test-ns', key: 'user-1', limit: 2, windowMs: 60_000 }),
    ).toThrowError(RateLimitedError);
  });

  it('identifies protected learner and admin route prefixes accurately', () => {
    expect(isProtectedRoutePath('/dashboard')).toBe(true);
    expect(isProtectedRoutePath('/bookmarks')).toBe(true);
    expect(isProtectedRoutePath('/profile')).toBe(true);
    expect(isProtectedRoutePath('/admin')).toBe(true);
    expect(isProtectedRoutePath('/admin/content')).toBe(true);
    expect(isProtectedRoutePath('/learn')).toBe(false);
    expect(isProtectedRoutePath('/concepts/aws-global-infrastructure')).toBe(false);
    expect(isProtectedRoutePath('/auth/sign-in')).toBe(false);
  });
});

describe('Phase 4 Zod validation boundaries', () => {
  it('blocks privilege-escalation fields and script payloads in profile updates', () => {
    expect(() =>
      updateMeProfileSchema.parse({ displayName: 'Alice', role: 'admin' }),
    ).toThrow();
    expect(() =>
      updateMeProfileSchema.parse({ displayName: 'Alice', user_id: '11111111-1111-4111-8111-111111111111' }),
    ).toThrow();
    expect(() =>
      updateMeProfileSchema.parse({ displayName: '<script>alert(1)</script>' }),
    ).toThrow();

    const parsed = updateMeProfileSchema.parse({ displayName: '  Cloud Learner  ' });
    expect(parsed.displayName).toBe('Cloud Learner');
  });

  it('validates bookmark targetType and strict ID pairing', () => {
    expect(() =>
      createBookmarkSchema.parse({
        targetType: 'concept',
        questionId: '11111111-1111-4111-8111-111111111111',
      }),
    ).toThrow();

    expect(() =>
      createBookmarkSchema.parse({
        targetType: 'concept',
        conceptId: '11111111-1111-4111-8111-111111111111',
        questionId: '22222222-2222-4222-8222-222222222222',
      }),
    ).toThrow();

    const valid = createBookmarkSchema.parse({
      targetType: 'concept',
      conceptId: '11111111-1111-4111-8111-111111111111',
    });
    expect(valid.conceptId).toBe('11111111-1111-4111-8111-111111111111');
  });

  it('validates concept progress upsert schema strictly', () => {
    expect(() => upsertConceptProgressSchema.parse({ status: 'published' })).toThrow();
    const ok = upsertConceptProgressSchema.parse({ status: 'completed' });
    expect(ok.status).toBe('completed');
  });
});

describe('Learner API endpoints (/api/v1/me/* & search rate limit)', () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const conceptId = '22222222-2222-4222-8222-222222222222';
  const bookmarkId = '33333333-3333-4333-8333-333333333333';

  beforeEach(() => {
    vi.clearAllMocks();
    clearRateLimitStoresForTest();
  });

  it('rejects unauthenticated GET /api/v1/me with 401 UNAUTHENTICATED', async () => {
    const { GET } = await import('@/app/api/v1/me/route');
    mockRequireUser.mockRejectedValueOnce(new UnauthenticatedError());

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 422 when Supabase is unconfigured on /api/v1/me/dashboard', async () => {
    const { GET } = await import('@/app/api/v1/me/dashboard/route');
    mockRequireUser.mockRejectedValueOnce(
      new UnprocessableEntityError('Supabase environment is not configured.'),
    );

    const res = await GET();
    expect(res.status).toBe(422);
  });

  it('returns private no-store cache headers on GET and PATCH /api/v1/me', async () => {
    const { GET, PATCH } = await import('@/app/api/v1/me/route');
    const actor = { userId, email: 'learner@example.com', roles: ['learner'] };
    mockRequireUser.mockResolvedValue(actor);
    mockGetMeProfile.mockResolvedValueOnce({
      id: userId,
      email: 'learner@example.com',
      displayName: 'Asha',
      avatarAssetId: null,
      roles: ['learner'],
      createdAt: null,
      updatedAt: null,
    });
    mockUpdateMeProfile.mockResolvedValueOnce({
      id: userId,
      email: 'learner@example.com',
      displayName: 'Asha Cloud',
      avatarAssetId: null,
      roles: ['learner'],
      createdAt: null,
      updatedAt: null,
    });

    const getRes = await GET();
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('Cache-Control')).toContain('no-store');

    const patchReq = new NextRequest('http://localhost:3000/api/v1/me', {
      method: 'PATCH',
      body: JSON.stringify({ displayName: 'Asha Cloud' }),
    });
    const patchRes = await PATCH(patchReq);
    expect(patchRes.status).toBe(200);
    expect(patchRes.headers.get('Cache-Control')).toContain('no-store');
    expect(mockUpdateMeProfile).toHaveBeenCalledWith(actor, { displayName: 'Asha Cloud' });
  });

  it('scopes concept progress updates strictly to authenticated actor.userId', async () => {
    const { PUT } = await import('@/app/api/v1/me/progress/concepts/[conceptId]/route');
    mockRequireUser.mockResolvedValueOnce({
      userId,
      email: 'learner@example.com',
      roles: ['learner'],
    });
    mockUpsertConceptProgress.mockResolvedValueOnce({
      concept_id: conceptId,
      status: 'completed',
    });

    const req = new NextRequest(
      `http://localhost:3000/api/v1/me/progress/concepts/${conceptId}`,
      {
        method: 'PUT',
        body: JSON.stringify({ status: 'completed' }),
      },
    );
    const res = await PUT(req, { params: Promise.resolve({ conceptId }) });
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(mockUpsertConceptProgress).toHaveBeenCalledWith(userId, conceptId, {
      status: 'completed',
    });
  });

  it('prevents deleting another user bookmark (404 owner-scoped miss)', async () => {
    const { DELETE } = await import('@/app/api/v1/me/bookmarks/[bookmarkId]/route');
    mockRequireUser.mockResolvedValueOnce({
      userId,
      email: 'attacker@example.com',
      roles: ['learner'],
    });
    mockDeleteLearnerBookmark.mockRejectedValueOnce(new NotFoundError('Bookmark not found.'));

    const req = new NextRequest(`http://localhost:3000/api/v1/me/bookmarks/${bookmarkId}`, {
      method: 'DELETE',
    });
    const res = await DELETE(req, { params: Promise.resolve({ bookmarkId }) });
    expect(res.status).toBe(404);
    expect(mockDeleteLearnerBookmark).toHaveBeenCalledWith(userId, bookmarkId);
  });

  it('enforces search rate limit (30 req/min) returning 429 and Retry-After', async () => {
    const { GET } = await import('@/app/api/v1/search/route');

    for (let i = 0; i < 30; i += 1) {
      const okReq = new NextRequest('http://localhost:3000/api/v1/search?q=iam', {
        headers: { 'x-forwarded-for': '203.0.113.10' },
      });
      const okRes = await GET(okReq);
      expect(okRes.status).toBe(200);
    }

    const limitedReq = new NextRequest('http://localhost:3000/api/v1/search?q=iam', {
      headers: { 'x-forwarded-for': '203.0.113.10' },
    });
    const limitedRes = await GET(limitedReq);
    const json = await limitedRes.json();
    expect(limitedRes.status).toBe(429);
    expect(json.error.code).toBe('RATE_LIMITED');
    expect(limitedRes.headers.get('Retry-After')).toBeTruthy();
  });

  it('signs out cleanly via POST /api/v1/me/sign-out', async () => {
    const { POST } = await import('@/app/api/v1/me/sign-out/route');
    const signOut = vi.fn().mockResolvedValue({ error: null });
    mockCreateSupabaseServerClient.mockResolvedValueOnce({ auth: { signOut } });

    const res = await POST();
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data.signedOut).toBe(true);
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});

describe('AdminLayout server-side route protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects anonymous callers to sign-in when Supabase is configured', async () => {
    const { default: AdminLayout } = await import('@/app/admin/layout');
    mockIsSupabaseConfigured.mockReturnValueOnce(true);
    mockGetOptionalUser.mockResolvedValueOnce(null);

    await expect(
      AdminLayout({ children: React.createElement('div', null, 'Secret Admin') }),
    ).rejects.toThrow('NEXT_REDIRECT:/auth/sign-in?next=/admin');
  });

  it('blocks learner accounts with Editorial Access Required notice without rendering admin UI', async () => {
    const { default: AdminLayout } = await import('@/app/admin/layout');
    mockIsSupabaseConfigured.mockReturnValueOnce(true);
    mockGetOptionalUser.mockResolvedValueOnce({
      userId: '11111111-1111-4111-8111-111111111111',
      email: 'learner@example.com',
      roles: ['learner'],
    });

    const el = await AdminLayout({
      children: React.createElement('div', null, 'Secret Admin Content'),
    });
    render(el);
    expect(screen.getByText('Editorial Access Required')).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin Content')).not.toBeInTheDocument();
  });

  it('allows editor, publisher, and admin accounts into AdminShell', async () => {
    const { default: AdminLayout } = await import('@/app/admin/layout');
    mockIsSupabaseConfigured.mockReturnValueOnce(true);
    mockGetOptionalUser.mockResolvedValueOnce({
      userId: '11111111-1111-4111-8111-111111111111',
      email: 'editor@example.com',
      roles: ['editor'],
    });

    const el = await AdminLayout({
      children: React.createElement('div', null, 'Editorial Workspace Child'),
    });
    render(el);
    expect(screen.getByText('Editorial Workspace Child')).toBeInTheDocument();
  });
});
