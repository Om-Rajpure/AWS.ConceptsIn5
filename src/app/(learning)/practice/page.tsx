import Link from 'next/link';
import { ArrowRight, Info, Layers, Target } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { practiceSetsPreview } from '@/modules/shell-preview/data';

export const metadata = {
  title: 'Practice Arena',
};

export default function PracticeDiscoveryPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="border-b border-border-subtle pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
            Practice Arena
          </h1>
          <Badge tone="warning">Phase 1 UI Shell</Badge>
        </div>
        <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
          Choose topic, domain, or mixed practice to test your AWS understanding.
        </p>
      </div>

      <Callout variant="info" title="Original Practice Material Notice">
        <p>
          All practice items on ConceptsIn5 are original CLF-C02-style learning questions crafted
          for concept mastery. They are not official AWS certification exam questions, and scores
          do not guarantee exam outcomes.
        </p>
      </Callout>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <Target className="h-5 w-5 text-orange" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold text-navy">Topic Practice</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Focused questions immediately after reading a topic.
          </p>
        </Card>
        <Card>
          <Layers className="h-5 w-5 text-cloud-blue" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold text-navy">Domain Practice</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Cross-service scenarios grouped by CLF-C02 domain.
          </p>
        </Card>
        <Card>
          <Info className="h-5 w-5 text-success" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold text-navy">Mixed &amp; Mock</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Mixed recall sets with strict server-side grading in Phase 5.
          </p>
        </Card>
      </div>

      <section aria-labelledby="sets-heading" className="space-y-3">
        <h2
          id="sets-heading"
          className="font-heading text-xs font-bold uppercase tracking-wider text-ink-muted"
        >
          Available Practice Sets
        </h2>

        {practiceSetsPreview.map((set) => (
          <Card key={set.slug} interactive className="p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge tone="navy">{set.modeLabel}</Badge>
                  {set.availability === 'preview' ? (
                    <Badge tone="orange">{set.questionCount} Demo Questions</Badge>
                  ) : (
                    <Badge tone="upcoming">Pending Question Bank</Badge>
                  )}
                </div>
                <h3 className="font-heading text-lg font-bold text-navy">{set.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{set.description}</p>
              </div>
              {set.availability === 'preview' ? (
                <Link
                  href={`/practice/${set.slug}`}
                  className={buttonClasses({ variant: 'primary', size: 'sm', className: 'shrink-0' })}
                >
                  Start Demo
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <span className="text-xs font-semibold text-ink-muted shrink-0">
                  Available after Phase 2/5
                </span>
              )}
            </div>
          </Card>
        ))}
      </section>
    </div>
  );
}
