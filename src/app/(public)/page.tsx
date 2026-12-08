import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  Headphones,
  Layers,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InteractiveInfraDiagram } from '@/components/diagrams/InteractiveInfraDiagram';
import { learningPathsPreview } from '@/modules/shell-preview/data';

const valuePillars = [
  {
    icon: Eye,
    title: 'Visual Concepts',
    description:
      'Original architecture diagrams and step-by-step flows designed to build accurate mental models.',
    upcoming: false,
  },
  {
    icon: BookOpen,
    title: 'Complete Lessons',
    description:
      'Understand Completely for deep clarity, then switch to Revise for Exams for focused CLF-C02 recall.',
    upcoming: false,
  },
  {
    icon: Target,
    title: 'Confident Practice',
    description:
      'Original MCQ and MSQ scenario practice with explanations for both right and wrong options.',
    upcoming: false,
  },
  {
    icon: Headphones,
    title: 'Listen Anytime',
    description:
      'Audio lesson companions with accessible controls and transcripts — planned after core learning.',
    upcoming: true,
  },
];

const steps = [
  {
    num: '01',
    title: 'Understand',
    detail: 'Start with plain-language explanations, real-world analogies, and clean architecture diagrams.',
  },
  {
    num: '02',
    title: 'Explore',
    detail: 'Inspect interactive components, practical CLI checks, cost notes, and guided lab safety steps.',
  },
  {
    num: '03',
    title: 'Practise',
    detail: 'Apply knowledge on original CLF-C02-style MCQ & MSQ questions with immediate feedback.',
  },
  {
    num: '04',
    title: 'Revise',
    detail: 'Switch to Revise for Exams mode to review keywords, comparisons, and scenario clues.',
  },
];

export default function HomePage() {
  const clfPath = learningPathsPreview[0];
  const saaPath = learningPathsPreview[1];

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-border-subtle bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <Badge tone="orange" className="mb-4">
              Free-first AWS Learning Ecosystem
            </Badge>
            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-navy sm:text-5xl sm:leading-[1.12]">
              Learn AWS without getting lost.
            </h1>
            <p className="mt-4 max-w-xl text-base text-ink-muted sm:text-lg">
              Learn visually. Listen anytime. Practise confidently. Build a clear mental model of
              AWS services from first principles while preparing for{' '}
              <span className="font-semibold text-navy">
                AWS Certified Cloud Practitioner (CLF-C02)
              </span>
              .
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/learn"
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
              >
                Explore Learning Paths
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/concepts/aws-global-infrastructure"
                className={buttonClasses({ variant: 'outline', size: 'lg' })}
              >
                Explore Global Infrastructure
              </Link>
            </div>
            <p className="mt-4 text-xs text-ink-muted">
              No forced account required to explore public lessons. Sign in only when saving progress
              or practice history.
            </p>
          </div>

          <div className="lg:col-span-6">
            <Card className="border-cloud-blue/20 bg-canvas p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-orange" aria-hidden="true" />
                  <span className="font-heading text-xs font-bold uppercase tracking-wider text-navy">
                    Interactive Concept Workspace Preview
                  </span>
                </div>
                <Badge tone="navy">CLF-C02</Badge>
              </div>
              <InteractiveInfraDiagram
                compact
                title="Region, Availability Zone & Edge Flow"
                caption="Try clicking any node to see how ConceptsIn5 turns architecture into interactive mental models."
              />
            </Card>
          </div>
        </div>
      </section>

      {/* Learn Your Way — Value Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-heading text-xs font-bold uppercase tracking-wider text-orange">
            Learn Your Way
          </p>
          <h2 className="mt-1 font-heading text-2xl font-bold text-navy sm:text-3xl">
            Designed for clarity, retention, and real understanding
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {valuePillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title} className="flex flex-col justify-between">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cloud-blue/8 text-cloud-blue">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    {pillar.upcoming && <Badge tone="upcoming">Coming later</Badge>}
                  </div>
                  <h3 className="font-heading text-base font-bold text-navy">{pillar.title}</h3>
                  <p className="mt-2 text-sm text-ink-muted">{pillar.description}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-border-subtle bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-orange">
              How It Works
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-navy sm:text-3xl">
              A structured four-step loop for every AWS topic
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-border-subtle bg-canvas p-5"
              >
                <span className="font-mono text-xs font-bold text-orange">{step.num}</span>
                <h3 className="mt-1 font-heading text-lg font-bold text-navy">{step.title}</h3>
                <p className="mt-2 text-sm text-ink-muted">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Learning Paths Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-orange">
              Start With a Learning Path
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-navy sm:text-3xl">
              Certification-aligned pathways without shortcuts
            </h2>
          </div>
          <Link href="/learn" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            View all paths
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {clfPath && (
            <Card className="border-cloud-blue/25 lg:col-span-2 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="orange">Primary Path</Badge>
                  <Badge tone="navy">{clfPath.certificationCode}</Badge>
                  <Badge tone="neutral">{clfPath.level}</Badge>
                </div>
                <h3 className="mt-3 font-heading text-2xl font-bold text-navy">{clfPath.title}</h3>
                <p className="mt-2 text-sm text-ink-muted sm:text-base">{clfPath.description}</p>

                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {clfPath.domains.map((dom) => (
                    <div
                      key={dom.id}
                      className="rounded-lg border border-border-subtle bg-canvas px-3.5 py-2.5 text-xs font-semibold text-navy"
                    >
                      {dom.title}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href={`/learn/${clfPath.slug}`}
                  className={buttonClasses({ variant: 'primary' })}
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  Explore CLF-C02 Path
                </Link>
                <Link
                  href="/practice/clf-c02-shell-demo"
                  className={buttonClasses({ variant: 'outline' })}
                >
                  Try Practice Demo
                </Link>
              </div>
            </Card>
          )}

          {saaPath && (
            <Card className="flex flex-col justify-between bg-surface/70">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="upcoming">Upcoming</Badge>
                  <Badge tone="neutral">{saaPath.certificationCode}</Badge>
                </div>
                <h3 className="mt-3 font-heading text-xl font-bold text-navy">{saaPath.title}</h3>
                <p className="mt-2 text-sm text-ink-muted">{saaPath.description}</p>
              </div>
              <p className="mt-6 text-xs font-medium text-ink-muted">
                Scheduled after the CLF-C02 foundation is complete and reviewed.
              </p>
            </Card>
          )}
        </div>
      </section>

      {/* Trust & Editorial Methodology */}
      <section className="border-t border-border-subtle bg-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-soft-orange">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Learn With Confidence
              </div>
              <h2 className="mt-3 font-heading text-2xl font-bold text-white sm:text-3xl">
                Original explanations, verified facts, transparent corrections
              </h2>
              <p className="mt-3 text-sm text-white/80 sm:text-base">
                Every ConceptsIn5 lesson goes through a structured editorial review. We verify
                evolving AWS details against official AWS documentation, explicitly separate
                corrections from reference material, and craft original diagrams and practice
                questions.
              </p>
            </div>
            <div className="lg:col-span-5">
              <ul className="space-y-3 rounded-xl border border-white/15 bg-white/5 p-5 text-sm">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-soft-orange" aria-hidden="true" />
                  <span>Original ConceptsIn5 wording and custom architecture visuals</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-soft-orange" aria-hidden="true" />
                  <span>Explicit provenance &amp; correction tracking before publication</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-soft-orange" aria-hidden="true" />
                  <span>Practice questions clearly labelled as original CLF-C02-style items</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
