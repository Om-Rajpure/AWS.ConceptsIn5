import Link from 'next/link';
import { PublicShell } from '@/components/layout/PublicShell';
import { buttonClasses } from '@/components/ui/Button';
import { StateNotice } from '@/components/ui/StateNotice';

export default function NotFoundPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <StateNotice
          kind="empty"
          title="Page not found"
          description="The page or learning concept you requested does not exist or is not published yet."
          actionSlot={
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/" className={buttonClasses({ variant: 'primary' })}>
                Go Home
              </Link>
              <Link href="/learn" className={buttonClasses({ variant: 'outline' })}>
                Browse Learning Paths
              </Link>
            </div>
          }
        />
      </div>
    </PublicShell>
  );
}
