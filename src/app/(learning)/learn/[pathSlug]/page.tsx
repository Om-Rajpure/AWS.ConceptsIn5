import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BookOpen } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StateNotice } from '@/components/ui/StateNotice';
import { getPublishedPathBySlug } from '@/modules/learning/learning.service';

export default async function LearningPathOverviewPage({
  params,
}: {
  params: Promise<{ pathSlug: string }>;
}) {
  const { pathSlug } = await params;

  let pathData;
  try {
    pathData = await getPublishedPathBySlug(pathSlug);
  } catch {
    notFound();
  }

  const { path, domains } = pathData;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-ink-muted">
        <Link href="/learn" className="hover:text-navy">
          Learning Paths
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-navy">{path.certificationCode}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <Card className="sticky top-24 p-4">
            <p className="text-xs font-heading font-bold uppercase tracking-wider text-ink-muted">
              Path Outline
            </p>
            <ul className="mt-3 space-y-3 text-sm">
              {domains.map((dom) => (
                <li key={dom.id}>
                  <a
                    href={`#${dom.slug}`}
                    className="font-heading font-bold text-navy hover:text-orange"
                  >
                    {dom.title}
                  </a>
                  <ul className="mt-1 space-y-1 pl-3 text-xs text-ink-muted">
                    {dom.topics.map((top) => (
                      <li key={top.id}>
                        <Link
                          href={`/learn/${path.slug}/${top.slug}`}
                          className="hover:text-navy"
                        >
                          {top.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </Card>
        </aside>

        <div className="space-y-8">
          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">{path.certificationCode}</Badge>
              <Badge tone="neutral" className="capitalize">
                {path.level}
              </Badge>
              {path.availability === 'upcoming' && <Badge tone="upcoming">Upcoming</Badge>}
            </div>
            <h1 className="mt-3 font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              {path.title}
            </h1>
            <p className="mt-2 text-sm text-ink-muted sm:text-base">{path.description}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/concepts/traditional-vs-cloud-and-virtualization"
                className={buttonClasses({ variant: 'primary' })}
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Start Lecture 1–2 Lesson
              </Link>
              <Link
                href="/practice/clf-c02-shell-demo"
                className={buttonClasses({ variant: 'outline' })}
              >
                Practice Demo
              </Link>
            </div>
          </Card>

          {domains.length === 0 ? (
            <StateNotice
              kind="empty"
              title="Path curriculum is upcoming"
              description="This secondary learning path is scheduled after the CLF-C02 foundation is published and reviewed."
            />
          ) : (
            <div className="space-y-8">
              {domains.map((dom) => (
                <section key={dom.id} id={dom.slug} className="scroll-mt-24 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-heading text-lg font-bold text-navy sm:text-xl">
                        {dom.title}
                      </h2>
                      <p className="text-sm text-ink-muted">{dom.description}</p>
                    </div>
                    {dom.examWeight && <Badge tone="navy">{dom.examWeight}</Badge>}
                  </div>

                  <div className="space-y-3">
                    {dom.topics.map((topic) => {
                      const readyCount = topic.concepts.filter(
                        (c) => c.readiness === 'reviewed_ready',
                      ).length;

                      return (
                        <Card key={topic.id} interactive className="p-4 sm:p-5">
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                              <div className="mb-2 flex flex-wrap items-center gap-2">
                                {readyCount > 0 ? (
                                  <Badge tone="success">
                                    {readyCount} Reviewed Lesson{readyCount > 1 ? 's' : ''}
                                  </Badge>
                                ) : (
                                  <Badge tone="warning">Editorial Drafts</Badge>
                                )}
                                <Badge tone="neutral">
                                  {topic.concepts.length} Concept{topic.concepts.length === 1 ? '' : 's'}
                                </Badge>
                              </div>
                              <h3 className="font-heading text-base font-bold text-navy sm:text-lg">
                                {topic.title}
                              </h3>
                              <p className="mt-1 text-sm text-ink-muted">{topic.description}</p>
                            </div>
                            <Link
                              href={`/learn/${path.slug}/${topic.slug}`}
                              className={buttonClasses({
                                variant: 'outline',
                                size: 'sm',
                                className: 'shrink-0',
                              })}
                            >
                              Open Topic
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
