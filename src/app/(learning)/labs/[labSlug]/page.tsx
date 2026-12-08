import Link from 'next/link';
import { LabWorkspaceClient } from '@/components/labs/LabWorkspaceClient';
import { buttonClasses } from '@/components/ui/Button';
import { StateNotice } from '@/components/ui/StateNotice';
import { getPublishedLabBySlug } from '@/modules/labs/labs.service';

export const metadata = {
  title: 'Guided AWS Lab',
};

export default async function GuidedLabDetailPage({
  params,
}: {
  params: Promise<{ labSlug: string }>;
}) {
  const { labSlug } = await params;

  let loaded: Awaited<ReturnType<typeof getPublishedLabBySlug>> | null = null;
  try {
    loaded = await getPublishedLabBySlug(labSlug);
  } catch {
    loaded = null;
  }

  if (loaded) {
    return <LabWorkspaceClient lab={loaded.lab} />;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <StateNotice
        kind="empty"
        title="Guided lab not found"
        description="This hands-on lab does not exist or has not been published yet."
        actionSlot={
          <Link href="/labs" className={buttonClasses({ variant: 'primary' })}>
            Browse Guided AWS Labs
          </Link>
        }
      />
    </div>
  );
}
