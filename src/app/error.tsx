'use client';

import Link from 'next/link';
import { buttonClasses } from '@/components/ui/Button';
import { StateNotice } from '@/components/ui/StateNotice';

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <StateNotice
        kind="error"
        title="Something went wrong"
        description="We ran into an unexpected display error. Your saved learning state was not modified."
        actionLabel="Try again"
        onAction={reset}
        actionSlot={
          <Link href="/" className={buttonClasses({ variant: 'outline' })}>
            Go Home
          </Link>
        }
      />
    </div>
  );
}
