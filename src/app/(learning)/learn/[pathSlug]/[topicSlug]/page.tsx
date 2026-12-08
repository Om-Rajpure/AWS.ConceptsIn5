import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Target } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  getPublishedPathBySlug,
  getPublishedTopicDetail,
} from '@/modules/learning/learning.service';

export default async function TopicOverviewPage({
  params,
}: {
  params: Promise<{ pathSlug: string; topicSlug: string }>;
}) {
  const { pathSlug, topicSlug } = await params;

  let pathData;
  let topicData;
  try {
    pathData = await getPublishedPathBySlug(pathSlug);
    topicData = await getPublishedTopicDetail(topicSlug);
  } catch {
    notFound();
  }

  const allTopics = pathData.domains.flatMap((d) => d.topics);
  const { topic, concepts } = topicData;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
        <Link href="/learn" className="hover:text-navy">
          Learning Paths
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/learn/${pathData.path.slug}`} className="hover:text-navy">
          {pathData.path.certificationCode}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-navy">{topic.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <Card className="sticky top-24 p-4">
            <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
              Topics in {pathData.path.certificationCode}
            </p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {allTopics.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/learn/${pathData.path.slug}/${t.slug}`}
                    className={
                      t.slug === topic.slug
                        ? 'block rounded-lg bg-cloud-blue/10 px-2.5 py-2 font-heading font-semibold text-cloud-blue'
                        : 'block rounded-lg px-2.5 py-2 text-ink-muted hover:bg-canvas hover:text-navy'
                    }
                  >
                    {t.title}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </aside>

        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">{pathData.path.certificationCode}</Badge>
              <Badge tone="neutral">{concepts.length} Concept(s)</Badge>
            </div>
            <h1 className="mt-3 font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              {topic.title}
            </h1>
            <p className="mt-2 text-sm text-ink-muted sm:text-base">{topic.description}</p>

            {topic.learningObjectives.length > 0 && (
              <div className="mt-4 rounded-xl border border-border-subtle bg-canvas p-4">
                <p className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                  Learning Objectives
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-ink-muted">
                  {topic.learningObjectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5">
              <Link
                href="/practice/clf-c02-shell-demo"
                className={buttonClasses({ variant: 'outline', size: 'sm' })}
              >
                <Target className="h-4 w-4" aria-hidden="true" />
                Practise Topic Questions
              </Link>
            </div>
          </Card>

          <section aria-labelledby="concepts-heading" className="space-y-3">
            <h2
              id="concepts-heading"
              className="font-heading text-xs font-bold uppercase tracking-wider text-ink-muted"
            >
              Concepts in this topic ({concepts.length})
            </h2>

            {concepts.map((concept) => (
              <Card key={concept.slug} interactive className="p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Badge tone="navy">{concept.category}</Badge>
                      {concept.readiness === 'reviewed_ready' ? (
                        <Badge tone="success">Reviewed Starter Lesson</Badge>
                      ) : (
                        <Badge tone="warning">Editorial Draft — Pending Review</Badge>
                      )}
                    </div>
                    <h3 className="font-heading text-base font-bold text-navy sm:text-lg">
                      {concept.title}
                    </h3>
                    {concept.shortDescription && (
                      <p className="mt-1 text-sm text-ink-muted">{concept.shortDescription}</p>
                    )}
                  </div>
                  <Link
                    href={`/concepts/${concept.slug}`}
                    className={buttonClasses({
                      variant: concept.readiness === 'reviewed_ready' ? 'primary' : 'outline',
                      size: 'sm',
                      className: 'shrink-0',
                    })}
                  >
                    {concept.readiness === 'reviewed_ready' ? 'Open Lesson' : 'Inspect Draft'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
