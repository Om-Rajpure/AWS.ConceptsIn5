import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { ConceptWorkspace } from '@/components/learning/ConceptWorkspace';
import { getConceptFromCatalog } from '@/modules/learning/editorial-catalog';

describe('ConceptWorkspace learning modes and persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders Understand Completely by default, switches to Revise for Exams, and toggles bookmark/complete', async () => {
    const user = userEvent.setup();
    const concept = getConceptFromCatalog('aws-account-setup-and-free-tier')!;

    render(<ConceptWorkspace concept={concept} />);

    expect(screen.getByRole('heading', { name: concept.title })).toBeInTheDocument();
    expect(screen.getByText('Deep Mental Model')).toBeInTheDocument();
    expect(screen.getByText(/Corrections & Clarifications from Reference Review/i)).toBeInTheDocument();

    const reviseTab = screen.getByRole('tab', { name: 'Revise for Exams' });
    await user.click(reviseTab);

    expect(screen.getByText('Quick Exam Revision')).toBeInTheDocument();
    expect(screen.getByText('High-Value CLF-C02 Keywords')).toBeInTheDocument();
    expect(screen.getByText('Exam Scenario Clues')).toBeInTheDocument();

    const saveBtn = screen.getByRole('button', { name: /^Save$/i });
    await user.click(saveBtn);
    expect(screen.getAllByRole('button', { name: /^Saved$/i })).toHaveLength(2);

    const completeBtn = screen.getByRole('button', { name: /^Mark complete$/i });
    await user.click(completeBtn);
    expect(screen.getAllByRole('button', { name: /^Completed$/i })).toHaveLength(2);
  });
});
