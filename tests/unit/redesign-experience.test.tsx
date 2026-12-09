// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/dashboard',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/components/auth/SessionStatusProvider', () => ({
  useSessionStatus: () => ({
    status: 'unconfigured',
    user: null,
    signingOut: false,
    refreshSession: vi.fn(),
    signOut: vi.fn(),
  }),
}));

import { LearnerShell } from '@/components/layout/LearnerShell';
import { AllConceptsClient } from '@/components/learning/AllConceptsClient';
import { FlashcardDeck } from '@/components/learning/FlashcardDeck';
import { KnowledgeCheckpoint } from '@/components/learning/KnowledgeCheckpoint';
import { VpcNetworkingDiagram } from '@/components/diagrams/VpcNetworkingDiagram';
import LearnerDashboardPage from '@/app/(learning)/dashboard/page';
import BookmarksPage from '@/app/(learning)/bookmarks/page';
import { saveRevisionNote } from '@/lib/learning-state';

describe('OS7 / ConceptsIn5 UI/UX Redesign & Interactive Features', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('restructures sidebar without Learning Paths and highlights All Concepts', () => {
    render(
      <LearnerShell>
        <div>Workspace Child</div>
      </LearnerShell>,
    );

    const sidebarNav = screen.getByLabelText('Learner workspace navigation');
    expect(within(sidebarNav).getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: 'All Concepts' })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: 'Practice Arena' })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: 'Guided Labs' })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: 'Saved' })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: 'Profile' })).toBeInTheDocument();
    expect(within(sidebarNav).queryByText('Learning Paths')).not.toBeInTheDocument();
  });

  it('shows all concepts unlocked immediately and supports filtering and independent saving', async () => {
    const user = userEvent.setup();
    render(<AllConceptsClient />);

    // Both reviewed foundations and compute starters are discoverable without gating
    expect(screen.getByText(/AWS Global Infrastructure: Regions, AZs & Edge Network/i)).toBeInTheDocument();
    expect(screen.getByText(/Amazon EC2 \(Elastic Compute Cloud\)/i)).toBeInTheDocument();

    // Filter by Compute category pill
    await user.click(screen.getByRole('tab', { name: 'Compute' }));
    expect(screen.getByText(/Amazon EC2 \(Elastic Compute Cloud\)/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/AWS Global Infrastructure: Regions, AZs & Edge Network/i),
    ).not.toBeInTheDocument();

    // Switch back to All and save EC2 independently
    await user.click(screen.getByRole('tab', { name: 'All' }));
    await user.click(
      screen.getByRole('button', { name: /Save Amazon EC2 \(Elastic Compute Cloud\)/i }),
    );
    expect(
      screen.getByRole('button', { name: /Unsave Amazon EC2 \(Elastic Compute Cloud\)/i }),
    ).toBeInTheDocument();
  });

  it('supports interactive flashcards, knowledge checkpoints, and VPC networking diagram', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <FlashcardDeck
          conceptTitle="AWS IAM"
          cards={[
            { id: 'c1', front: 'What is Explicit Deny?', back: 'Explicit Deny always overrides Allow.' },
            { id: 'c2', front: 'What is STS?', back: 'Temporary credentials service.' },
          ]}
        />
        <KnowledgeCheckpoint
          question="Which VPC component connects to the Internet?"
          options={['Internet Gateway', 'EBS Snapshot']}
          correctIndex={0}
          explanation="IGW attaches to a VPC to route public subnet traffic."
        />
        <VpcNetworkingDiagram />
      </div>,
    );

    // Flip flashcard and mark Known
    await user.click(screen.getByRole('button', { name: /What is Explicit Deny\?/i }));
    expect(screen.getByText('Explicit Deny always overrides Allow.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Mark as Known/i }));
    expect(screen.getByText('1 Known')).toBeInTheDocument();

    // Check knowledge checkpoint
    await user.click(screen.getByRole('radio', { name: /Internet Gateway/i }));
    await user.click(screen.getByRole('button', { name: /Check Understanding/i }));
    expect(screen.getByText('Correct!')).toBeInTheDocument();

    // Switch interactive VPC diagram node
    await user.click(screen.getByRole('button', { name: /Private Subnet/i }));
    expect(screen.getByText(/Isolated Backend/i)).toBeInTheDocument();
  });

  it('renders Dashboard with welcome stats, Learning Paths inside dashboard, and category explorer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          data: {
            hasMinimumSample: false,
            minimumSampleRequired: 5,
            submittedSessionsCount: 0,
            questionsAttemptedCount: 0,
            correctCount: 0,
            incorrectCount: 0,
            unansweredCount: 0,
            overallAccuracyPercent: null,
            weakTopics: [],
            recommendedRevisionConcepts: [],
            recentSessions: [],
            incorrectQuestionsToRetry: [],
            completedLabsCount: 0,
            inProgressLabsCount: 0,
            resumeLab: null,
            attempts: [],
          },
        }),
      }),
    );

    render(<LearnerDashboardPage />);
    expect(await screen.findByText(/Welcome back, Learner!/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'AWS Learning Paths' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Explore AWS Concepts' })).toBeInTheDocument();
    expect(screen.getByText('Explore All Concepts')).toBeInTheDocument();

    // Verify independent horizontal scroll regions exist on Dashboard
    const pathsRegion = screen.getByRole('region', { name: 'AWS Learning Paths' });
    const categoriesRegion = screen.getByRole('region', {
      name: 'Explore AWS concepts categories',
    });
    expect(pathsRegion.className).toContain('overflow-x-auto');
    expect(pathsRegion.className).toContain('overscroll-x-contain');
    expect(categoriesRegion.className).toContain('overflow-x-auto');
    expect(categoriesRegion.className).toContain('flex-nowrap');
  });

  it('renders Saved page with filter tabs and personal revision notes', () => {
    saveRevisionNote({
      title: 'IAM Priority Rule',
      conceptSlug: 'aws-iam-access-management',
      category: 'Security & Governance',
      note: 'Default implicit deny -> explicit allow -> explicit deny always wins.',
    });

    render(<BookmarksPage />);
    expect(screen.getByText('IAM Priority Rule')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Saved Revision Notes \(1\)/i })).toBeInTheDocument();
    expect(screen.getByText(/Quick Reference Comparisons/i)).toBeInTheDocument();
  });
});
