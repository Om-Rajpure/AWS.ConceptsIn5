// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement('a', { href, ...props }, children),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

import AdminOverviewPage from '@/app/admin/page';
import AdminTaxonomyPage from '@/app/admin/taxonomy/page';
import AdminQuestionsPage from '@/app/admin/questions/page';
import AdminLabsPage from '@/app/admin/labs/page';
import AdminUsersPage from '@/app/admin/users/page';
import AdminSettingsPage from '@/app/admin/settings/page';

describe('Admin Content Studio UI Screens', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders AdminOverviewPage dashboard KPIs without fake user totals', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            mode: 'preview',
            totalUsersCount: null,
            stats: {
              pathsTotal: 1,
              domainsTotal: 4,
              topicsTotal: 8,
              conceptsTotal: 28,
              conceptsPublished: 25,
              conceptsDraft: 2,
              conceptsInReview: 1,
              questionsTotal: 25,
              questionsPublished: 25,
              labsTotal: 15,
              labsPublished: 14,
              labsVerifiedTested: 0,
              labsPendingVerification: 15,
              assetsTotal: 0,
            },
            pendingReviews: [],
            recentActivity: [],
          },
        }),
      }),
    );

    render(<AdminOverviewPage />);
    expect(await screen.findByText('Admin Content Studio')).toBeInTheDocument();
    expect(screen.getByText('Connect Supabase to view user accounts')).toBeInTheDocument();
    expect(screen.getByText('28')).toBeInTheDocument();
  });

  it('renders AdminTaxonomyPage with paths, domains, topics, and create form', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            mode: 'preview',
            paths: [
              {
                id: 'p1',
                slug: 'aws-cloud-practitioner-clf-c02',
                title: 'AWS Certified Cloud Practitioner',
                description: 'CLF-C02 foundation',
                certificationCode: 'CLF-C02',
                level: 'beginner',
                status: 'published',
                sortOrder: 0,
              },
            ],
            domains: [],
            topics: [],
          },
        }),
      }),
    );

    render(<AdminTaxonomyPage />);
    expect(await screen.findByText('Taxonomy Management')).toBeInTheDocument();
    expect(await screen.findByText('AWS Certified Cloud Practitioner')).toBeInTheDocument();
  });

  it('renders AdminQuestionsPage, AdminLabsPage, AdminUsersPage, and AdminSettingsPage cleanly', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/questions')) {
        return { ok: true, json: async () => ({ success: true, data: { items: [] } }) };
      }
      if (url.includes('/labs')) {
        return { ok: true, json: async () => ({ success: true, data: { items: [] } }) };
      }
      if (url.includes('/users')) {
        return { ok: true, json: async () => ({ success: true, data: { mode: 'preview', users: [] } }) };
      }
      return {
        ok: true,
        json: async () => ({
          success: true,
          data: {
            mode: 'preview',
            settings: {
              public_signup_enabled: true,
              practice_immediate_feedback_enabled: true,
              require_lab_cleanup_verification: true,
              editorial_policy_notice: 'Official AWS docs only.',
              default_practice_question_count: 10,
            },
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const r1 = render(<AdminQuestionsPage />);
    expect(await screen.findByText('Question Bank Studio')).toBeInTheDocument();
    r1.unmount();

    const r2 = render(<AdminLabsPage />);
    expect(await screen.findByText('Guided Labs Studio')).toBeInTheDocument();
    r2.unmount();

    const r3 = render(<AdminUsersPage />);
    expect(await screen.findByText('Users & Access Control')).toBeInTheDocument();
    r3.unmount();

    render(<AdminSettingsPage />);
    expect(await screen.findByText('Platform Settings')).toBeInTheDocument();
    expect(await screen.findByDisplayValue('Official AWS docs only.')).toBeInTheDocument();
  });
});
