import fs from 'fs';
import path from 'path';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import {
  ADMIN_ONLY_ROLES,
  APP_ROLES,
  canAccessAdminStudio,
  hasAnyRole,
  isAdmin,
} from '@/lib/auth/roles';
import { ForbiddenError, UnauthenticatedError } from '@/lib/api/errors';

const mockRequireRole = vi.fn();

vi.mock('@/lib/auth/require-user', () => ({
  requireRole: (...args: unknown[]) => mockRequireRole(...args),
}));

vi.mock('@/modules/content-admin/content.service', () => ({
  publishConceptVersion: vi.fn(),
  reviewConceptVersion: vi.fn(),
  createConceptWithDraft: vi.fn(),
  listAdminContent: vi.fn(),
}));

describe('Two-role authorization boundary (user vs admin)', () => {
  it('supports strictly user and admin roles with zero editor/publisher intermediate roles', () => {
    expect([...APP_ROLES]).toEqual(['user', 'admin']);
    expect([...ADMIN_ONLY_ROLES]).toEqual(['admin']);

    // Normal user has zero admin permissions
    expect(isAdmin(['user'])).toBe(false);
    expect(canAccessAdminStudio(['user'])).toBe(false);
    expect(hasAnyRole(['user'], ADMIN_ONLY_ROLES)).toBe(false);

    // Admin has full administrative studio permissions
    expect(isAdmin(['admin'])).toBe(true);
    expect(canAccessAdminStudio(['admin'])).toBe(true);
    expect(hasAnyRole(['admin'], ADMIN_ONLY_ROLES)).toBe(true);
  });
});

describe('Admin API route authorization & validation contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects normal user attempting to publish concept version with 403 FORBIDDEN', async () => {
    const { POST } = await import('@/app/api/v1/admin/concept-versions/[versionId]/publish/route');
    mockRequireRole.mockRejectedValueOnce(new ForbiddenError('Insufficient permissions for this operation.'));

    const req = new NextRequest(
      'http://localhost:3000/api/v1/admin/concept-versions/11111111-1111-4111-8111-111111111111/publish',
      { method: 'POST' },
    );
    const res = await POST(req, {
      params: Promise.resolve({ versionId: '11111111-1111-4111-8111-111111111111' }),
    });
    const json = await res.json();

    expect(res.status).toBe(403);
    expect(json.error.code).toBe('FORBIDDEN');
    expect(mockRequireRole).toHaveBeenCalledWith(['admin']);
  });

  it('rejects unauthenticated caller on admin concepts with 401 UNAUTHENTICATED', async () => {
    const { POST } = await import('@/app/api/v1/admin/concepts/route');
    mockRequireRole.mockRejectedValueOnce(new UnauthenticatedError());

    const req = new NextRequest('http://localhost:3000/api/v1/admin/concepts', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test', slug: 'test-slug', conceptType: 'service' }),
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 400 VALIDATION_ERROR for malformed concept creation body by admin', async () => {
    const { POST } = await import('@/app/api/v1/admin/concepts/route');
    mockRequireRole.mockResolvedValueOnce({
      userId: '11111111-1111-4111-8111-111111111111',
      email: 'admin@example.com',
      roles: ['admin'],
    });

    const req = new NextRequest('http://localhost:3000/api/v1/admin/concepts', {
      method: 'POST',
      body: JSON.stringify({ title: 'A', slug: 'INVALID SLUG!', conceptType: 'unknown' }),
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(json.error.details)).toBe(true);
  });
});

describe('Migrations and secret isolation static checks', () => {
  it('contains ordered migrations 001 through 011 and enables RLS on every application table', () => {
    const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
    const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

    expect(files).toEqual([
      '001_foundation.sql',
      '002_identity.sql',
      '003_learning_structure.sql',
      '004_content.sql',
      '005_question_bank.sql',
      '006_assessments.sql',
      '007_learner_data.sql',
      '008_assets_editorial.sql',
      '009_rls_policies.sql',
      '010_guided_labs.sql',
      '011_two_role_simplification.sql',
    ]);

    const allSql = files
      .map((f) => fs.readFileSync(path.join(migrationsDir, f), 'utf8'))
      .join('\n');
    const createdTables: string[] = [];

    for (const f of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, f), 'utf8');
      const matches = sql.matchAll(/create table if not exists public\.([a-z0-9_]+)/gi);
      for (const m of matches) {
        if (m[1]) createdTables.push(m[1]);
      }
    }

    expect(createdTables.length).toBeGreaterThanOrEqual(29);
    for (const table of createdTables) {
      expect(allSql).toContain(`alter table public.${table} enable row level security;`);
    }

    const migration011 = fs.readFileSync(
      path.join(migrationsDir, '011_two_role_simplification.sql'),
      'utf8',
    );
    expect(migration011).toContain("check (role in ('user', 'admin'))");
    expect(migration011).toContain("where ur.role in ('learner', 'editor', 'publisher')");
  });

  it('never references SUPABASE_SERVICE_ROLE_KEY in client components', () => {
    const srcDir = path.resolve(process.cwd(), 'src');
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
      });

    const tsFiles = walk(srcDir).filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));
    for (const file of tsFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const isClient = content.startsWith("'use client'") || content.startsWith('"use client"');
      if (isClient) {
        expect(content).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
        expect(content).not.toContain('createSupabaseAdminClient');
      }
    }
  });
});
