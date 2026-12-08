import * as React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LabsDiscoveryClient } from '@/components/labs/LabsDiscoveryClient';
import { LabWorkspaceClient } from '@/components/labs/LabWorkspaceClient';
import GuidedLabDetailPage from '@/app/(learning)/labs/[labSlug]/page';
import { getLabBySlugOrId, toGuidedLabSummary } from '@/modules/labs/labs-catalog';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/labs',
}));

describe('Phase 6 Guided Labs Discovery & Interactive Workspace UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders LabsDiscoveryClient with safety notice, resume card, filtering, and empty state', async () => {
    const user = userEvent.setup();
    const lab1 = toGuidedLabSummary(getLabBySlugOrId('aws-account-setup-and-navigation')!);
    const lab8 = toGuidedLabSummary(getLabBySlugOrId('creating-custom-ami-and-launching')!);

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/v1/me/labs')) {
        return {
          ok: true,
          json: async () => ({
            data: {
              totalLabsCount: 10,
              completedLabsCount: 1,
              inProgressLabsCount: 1,
              resumeLab: {
                labId: lab8.id,
                labSlug: lab8.slug,
                labTitle: lab8.title,
                totalSteps: lab8.stepCount,
                status: 'in_progress',
                currentStepNumber: 2,
                completedStepNumbers: [1],
                checkedCleanupIds: [],
                startedAt: '2026-12-08T10:00:00Z',
                completedAt: null,
                lastViewedAt: '2026-12-08T10:05:00Z',
              },
              attempts: [],
            },
          }),
        };
      }

      if (url.includes('pathSlug=aws-solutions-architect-associate-saa-c03')) {
        return {
          ok: true,
          json: async () => ({
            data: { source: 'catalog', items: [], availableServices: ['Amazon EC2', 'AWS IAM'] },
          }),
        };
      }

      return {
        ok: true,
        json: async () => ({
          data: {
            source: 'catalog',
            items: [lab1, lab8],
            availableServices: ['Amazon EC2', 'AWS IAM'],
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<LabsDiscoveryClient />);

    expect(
      await screen.findByText('Important AWS Cost & Account Safety Policy'),
    ).toBeInTheDocument();
    expect(screen.getByText('Resume In-Progress Lab')).toBeInTheDocument();
    expect(screen.getByText(lab1.title)).toBeInTheDocument();

    // Filter to empty upcoming SAA-C03 path
    await user.selectOptions(
      screen.getByLabelText('Filter by certification path'),
      'aws-solutions-architect-associate-saa-c03',
    );
    expect(
      await screen.findByText('No guided labs match these filters'),
    ).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('renders cost warning, resumes saved step, toggles step completion & cleanup checklist in LabWorkspaceClient', async () => {
    const user = userEvent.setup();
    const lab = getLabBySlugOrId('creating-custom-ami-and-launching')!;

    const fetchMock = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      if (!init?.method || init.method === 'GET') {
        return {
          ok: true,
          json: async () => ({
            data: {
              labId: lab.id,
              labSlug: lab.slug,
              labTitle: lab.title,
              totalSteps: lab.steps.length,
              status: 'in_progress',
              currentStepNumber: 2,
              completedStepNumbers: [1],
              checkedCleanupIds: [],
              startedAt: '2026-12-08T10:00:00Z',
              completedAt: null,
              lastViewedAt: '2026-12-08T10:02:00Z',
            },
          }),
        };
      }

      return {
        ok: true,
        json: async () => ({
          data: {
            labId: lab.id,
            labSlug: lab.slug,
            labTitle: lab.title,
            totalSteps: lab.steps.length,
            status: 'in_progress',
            currentStepNumber: 2,
            completedStepNumbers: [1, 2],
            checkedCleanupIds: [lab.cleanupChecklist[0]!.id],
            startedAt: '2026-12-08T10:00:00Z',
            completedAt: null,
            lastViewedAt: '2026-12-08T10:03:00Z',
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<LabWorkspaceClient lab={lab} />);

    // Resumed cleanly at Step 2 & cost notice visible
    expect(
      await screen.findByText(/Mandatory AWS Cost, Free Tier & Safety Notice/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();

    // Mark Step 2 Complete
    await user.click(screen.getByRole('button', { name: /Mark Step Complete/i }));
    expect(await screen.findByText('Step 2 marked complete.')).toBeInTheDocument();

    // Verify cleanup checklist & toggle critical item
    expect(screen.getByText('Mandatory Resource Cleanup & Completion Checklist')).toBeInTheDocument();
    const firstCleanupBox = screen.getByRole('checkbox', {
      name: new RegExp(lab.cleanupChecklist[0]!.label, 'i'),
    });
    await user.click(firstCleanupBox);
    expect(firstCleanupBox).toBeChecked();

    vi.unstubAllGlobals();
  });

  it('renders clean unavailable state on GuidedLabDetailPage for unknown slug', async () => {
    const el = await GuidedLabDetailPage({
      params: Promise.resolve({ labSlug: 'unknown-missing-lab' }),
    });
    render(el);
    expect(screen.getByText('Guided lab not found')).toBeInTheDocument();
  });
});
