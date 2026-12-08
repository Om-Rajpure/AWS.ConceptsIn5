import Link from 'next/link';
import { ConceptWorkspace } from '@/components/learning/ConceptWorkspace';
import { buttonClasses } from '@/components/ui/Button';
import { StateNotice } from '@/components/ui/StateNotice';
import { allCatalogConcepts } from '@/modules/learning/editorial-catalog';
import {
  getPublishedConceptBySlug,
  getRelatedPublishedConcepts,
} from '@/modules/learning/learning.service';

export default async function ConceptDetailPage({
  params,
}: {
  params: Promise<{ conceptSlug: string }>;
}) {
  const { conceptSlug } = await params;

  let loadedData: Awaited<ReturnType<typeof getPublishedConceptBySlug>> | null = null;
  let related: Awaited<ReturnType<typeof getRelatedPublishedConcepts>> = [];

  try {
    loadedData = await getPublishedConceptBySlug(conceptSlug, 'understand', {
      allowDraftPreview: true,
    });
    related = await getRelatedPublishedConcepts(conceptSlug);
  } catch {
    loadedData = null;
  }

  if (loadedData && 'sections' in loadedData.concept) {
    const idx = allCatalogConcepts.findIndex((c) => c.slug === conceptSlug);
    const next =
      idx >= 0 && idx + 1 < allCatalogConcepts.length
        ? {
            slug: allCatalogConcepts[idx + 1]!.slug,
            title: allCatalogConcepts[idx + 1]!.title,
          }
        : null;

    return (
      <ConceptWorkspace
        concept={loadedData.concept}
        dataSource={loadedData.source}
        relatedConcepts={related}
        nextConcept={next}
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <StateNotice
        kind="empty"
        title="Concept not available"
        description="This concept either does not exist or has not been published yet."
        actionSlot={
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/learn" className={buttonClasses({ variant: 'primary' })}>
              Browse Learning Paths
            </Link>
            <Link
              href="/concepts/aws-global-infrastructure"
              className={buttonClasses({ variant: 'outline' })}
            >
              Open Global Infrastructure
            </Link>
          </div>
        }
      />
    </div>
  );
}
