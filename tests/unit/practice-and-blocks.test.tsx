import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ContentBlockRenderer } from '@/components/learning/ContentBlockRenderer';
import { AuthFormShell } from '@/components/forms/AuthFormShell';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/auth/sign-in',
}));

describe('ContentBlockRenderer', () => {
  it('renders analogy callout and table safely', () => {
    render(
      <div>
        <ContentBlockRenderer
          block={{
            id: 'b1',
            blockType: 'analogy',
            payload: { title: 'Analogy Label', text: 'City and buildings example.' },
          }}
        />
        <ContentBlockRenderer
          block={{
            id: 'b2',
            blockType: 'table',
            payload: { headers: ['Term', 'Role'], rows: [['Region', 'Geographic area']] },
          }}
        />
      </div>,
    );

    expect(screen.getByText('Analogy Label')).toBeInTheDocument();
    expect(screen.getByText('City and buildings example.')).toBeInTheDocument();
    expect(screen.getByText('Region')).toBeInTheDocument();
  });
});

describe('AuthFormShell', () => {
  it('validates email input and supports switching to Create account', async () => {
    const user = userEvent.setup();
    render(<AuthFormShell initialMode="signin" />);

    await user.click(screen.getByRole('tab', { name: 'Create account' }));
    expect(screen.getByLabelText(/Display name/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Create free account/i }));
    expect(screen.getByText(/Please enter a valid email address/i)).toBeInTheDocument();
  });
});
