import Link from 'next/link';
import { ArrowRight, Compass, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StateNotice } from '@/components/ui/StateNotice';
import {
  allCatalogConcepts,
  catalogDomains,
  catalogTopics,
} from '@/modules/learning/editorial-catalog';
import {
  listPublishedLearningPaths,
  searchPublishedContent,
} from '@/modules/learning/learning.service';

export const metadata = {
  title: 'Learning Paths & Search',
};

export default async function LearnDiscoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; level?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? '').trim();
  const level = (params.level ?? 'all').toLowerCase();

  const { items: paths, source } = await listPublishedLearningPaths({
    search: q || undefined,
    level: level === 'all' ? undefined : level,
  });

  const searchMatches = q
    ? await searchPublishedContent({ q, types: ['concept', 'topic', 'path'], limit: 12 })
    : [];

  const featured = paths.filter(
    (p) => !('availability' in p) || p.availability === 'featured',
  );
  const upcoming = paths.filter(
    (p) => 'availability' in p && p.availability === 'upcoming',
  );

  const reviewedCount = allCatalogConcepts.filter(
    (c) => c.readiness === 'reviewed_ready',
  ).length;
  const draftCount = allCatalogConcepts.filter(
    (c) => c.readiness === 'editorial_draft',
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-border-subtle pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
            Learning Paths
          </h1>
          {source === 'catalog_fallback' && (
            <Badge tone="navy">Local Verified Catalog (Supabase Pending)</Badge>
          )}
        </div>
        <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
          Choose a structured AWS pathway. Currently {reviewedCount} reviewed starter concepts and{' '}
          {draftCount} structured editorial drafts are organized across {catalogDomains.length}{' '}
          CLF-C02 domains ({catalogTopics.length} topics).
        </p>

        <form method="get" action="/learn" className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search concepts, topics, or keywords (e.g., IAM, Free Tier, Hypervisor)..."
              aria-label="Search learning paths and concepts"
              className="min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface pl-9 pr-3 text-sm text-ink"
            />
          </div>
          <select
            name="level"
            defaultValue={level}
            aria-label="Filter by level"
            className="min-h-[44px] rounded-lg border border-border-subtle bg-surface px-3 text-sm text-ink"
          >
            <option value="all">All levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
          </select>
          <button type="submit" className={buttonClasses({ variant: 'secondary' })}>
            Search
          </button>
        </form>
      </div>

      {q && (
        <section aria-labelledby="search-results-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="search-results-heading"
              className="font-heading text-xs font-bold uppercase tracking-wider text-orange"
            >
              Matching Results for &ldquo;{q}&rdquo; ({searchMatches.length})
            </h2>
            <Link href="/learn" className="text-xs font-semibold text-cloud-blue hover:underline">
              Clear search
            </Link>
          </div>

          {searchMatches.length === 0 ? (
            <StateNotice
              kind="empty"
              title="No matching concepts or topics found"
              description="Try searching for terms like Cloud, Virtualization, Free Tier, IAM, or Pricing."
              actionSlot={
                <Link href="/learn" className={buttonClasses({ variant: 'outline' })}>
                  Browse all paths
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {searchMatches.map((item) => (
                <Card key={`${item.type}-${item.id}`} interactive className="p-4">
                  <div className="mb-1.5 flex items-center gap-2">
                    <Badge tone="navy" className="capitalize">
                      {item.type}
                    </Badge>
                  </div>
                  <h3 className="font-heading text-base font-bold text-navy">{item.title}</h3>
                  <p className="mt-1 text-xs text-ink-muted line-clamp-2">{item.summary}</p>
                  <Link
                    href={item.href}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-heading font-bold text-orange hover:underline"
                  >
                    Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {paths.length === 0 && !q ? (
        <StateNotice
          kind="empty"
          title="No matching learning paths found"
          description="Reset your level filter to view the featured AWS Certified Cloud Practitioner path."
          actionSlot={
            <Link href="/learn" className={buttonClasses({ variant: 'outline' })}>
              Reset filters
            </Link>
          }
        />
      ) : (
        <>
          {featured.length > 0 && (
            <section aria-labelledby="featured-heading" className="space-y-4">
              <h2
                id="featured-heading"
                className="font-heading text-xs font-bold uppercase tracking-wider text-orange"
              >
                Featured Pathway
              </h2>
              {featured.map((path) => (
                <Card key={path.id} className="border-cloud-blue/25">
                  <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <div className="max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="navy">
                          {'certificationCode' in path
                            ? path.certificationCode
                            : path.certification_code ?? 'AWS'}
                        </Badge>
                        <Badge tone="neutral" className="capitalize">
                          {path.level ?? 'beginner'}
                        </Badge>
                        <Badge tone="success">{reviewedCount} Reviewed Concepts Ready</Badge>
                      </div>
                      <h3 className="mt-3 font-heading text-xl font-bold text-navy sm:text-2xl">
                        {path.title}
                      </h3>
                      <p className="mt-2 text-sm text-ink-muted">{path.description}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-3">
                      <Link
                        href={`/learn/${path.slug}`}
                        className={buttonClasses({ variant: 'primary' })}
                      >
                        <Compass className="h-4 w-4" aria-hidden="true" />
                        Explore Path
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </section>
          )}

          {upcoming.length > 0 && (
            <section aria-labelledby="other-paths-heading" className="space-y-4">
              <h2
                id="other-paths-heading"
                className="font-heading text-xs font-bold uppercase tracking-wider text-ink-muted"
              >
                Upcoming Pathways
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {upcoming.map((path) => (
                  <Card key={path.id} className="bg-surface/80">
                    <div className="flex items-center gap-2">
                      <Badge tone="upcoming">Upcoming</Badge>
                      <Badge tone="neutral">
                        {'certificationCode' in path
                          ? path.certificationCode
                          : path.certification_code ?? 'AWS'}
                      </Badge>
                      <Badge tone="neutral" className="capitalize">
                        {path.level ?? 'intermediate'}
                      </Badge>
                    </div>
                    <h3 className="mt-3 font-heading text-lg font-bold text-navy">{path.title}</h3>
                    <p className="mt-1.5 text-sm text-ink-muted">{path.description}</p>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
