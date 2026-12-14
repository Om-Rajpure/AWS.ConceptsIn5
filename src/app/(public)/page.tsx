import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  FlaskConical,
  Layers,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { DashboardPreviewSection } from '@/components/landing/DashboardPreviewSection';
import { FaqAccordion } from '@/components/landing/FaqAccordion';
import { GlobalInfraShowcase } from '@/components/landing/GlobalInfraShowcase';
import { HeroArchitecturePreview } from '@/components/landing/HeroArchitecturePreview';
import { ServicesExplorerSection } from '@/components/landing/ServicesExplorerSection';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RevealSection } from '@/components/ui/RevealSection';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { ALL_GUIDED_LABS } from '@/modules/labs/labs-catalog';
import {
  allCatalogConcepts,
  catalogDomains,
  catalogPaths,
} from '@/modules/learning/editorial-catalog';
import {
  CLF_C02_OFFICIAL_WEIGHTS,
  getAllServerQuestions,
} from '@/modules/practice/question-bank.server';

export const metadata: Metadata = {
  title: {
    absolute: 'ConceptsIn5 AWS Learning Hub — Understand AWS. Not Just Memorise It.',
  },
  description:
    'Learn AWS from first principles through visual explanations, interactive AWS architectures, guided hands-on labs, and original CLF-C02 practice.',
  alternates: {
    canonical: '/',
  },
};

const valuePillars = [
  {
    icon: Eye,
    title: 'Visual Learning',
    description:
      'Understand complex AWS architecture through interactive diagrams and visual explanations.',
  },
  {
    icon: FlaskConical,
    title: 'Learn by Doing',
    description: 'Practise through guided labs and real-world scenarios.',
  },
  {
    icon: Target,
    title: 'Exam-Focused Learning',
    description: 'Study concepts aligned with AWS CLF-C02 objectives.',
  },
  {
    icon: BarChart3,
    title: 'Track Your Progress',
    description:
      'Keep track of completed lessons, practice scores and learning milestones.',
  },
];

const learningSteps = [
  {
    num: '01',
    title: 'Understand',
    detail: 'Start with beginner-friendly explanations.',
  },
  {
    num: '02',
    title: 'Visualize',
    detail: 'Explore diagrams and interactive architecture.',
  },
  {
    num: '03',
    title: 'Practise',
    detail: 'Apply concepts through scenarios and guided labs.',
  },
  {
    num: '04',
    title: 'Revise',
    detail: 'Test your understanding and prepare for certification.',
  },
];

const FEATURED_LAB_SLUGS = [
  'aws-account-setup-and-navigation',
  'iam-users-groups-policies-roles',
  'aws-cli-and-cloudshell-basics',
  'launch-and-connect-ec2-instance',
  'configuring-ec2-security-groups-safely',
  'creating-application-load-balancer',
];

export default function HomePage() {
  const reviewedConceptsCount = allCatalogConcepts.filter(
    (c) => c.readiness === 'reviewed_ready',
  ).length;
  const draftConceptsCount = allCatalogConcepts.filter(
    (c) => c.readiness === 'editorial_draft',
  ).length;
  const totalConceptsCount = allCatalogConcepts.length;
  const totalLabsCount = ALL_GUIDED_LABS.length;
  const totalQuestionsCount = getAllServerQuestions().length;

  const clfPath = catalogPaths.find((p) => p.certificationCode === 'CLF-C02');
  const saaPath = catalogPaths.find((p) => p.certificationCode === 'SAA-C03');

  const featuredLabs = FEATURED_LAB_SLUGS.map((slug) =>
    ALL_GUIDED_LABS.find((lab) => lab.slug === slug),
  ).filter((lab): lab is NonNullable<typeof lab> => Boolean(lab));

  return (
    <div>
      {/* SECTION 02 — HERO SECTION */}
      <section className="border-b border-border-subtle bg-canvas">
        <div className="mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-20">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-3">
              <span aria-hidden="true" className="h-[2px] w-6 rounded-full bg-orange" />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                ConceptsIn5 &bull; AWS Learning Hub
              </span>
            </div>

            <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight text-navy sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
              Understand AWS.{' '}
              <span className="block text-orange">Not Just Memorise It.</span>
            </h1>

            <p className="mt-5 max-w-[540px] text-base leading-relaxed text-ink-muted sm:text-[17.5px]">
              Learn cloud computing from first principles through visual explanations, interactive
              AWS architectures and hands-on practice. Prepare confidently for{' '}
              <span className="font-semibold text-navy">
                AWS Certified Cloud Practitioner (CLF-C02)
              </span>
              .
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/concepts"
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
              >
                Explore AWS Concepts
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/learn"
                className={buttonClasses({ variant: 'outline', size: 'lg' })}
              >
                Explore Learning Paths
              </Link>
            </div>

            <p className="mt-4 text-xs font-medium text-ink-muted">
              Start learning for free. No account required for public lessons.
            </p>

            {/* Verified Platform Metrics */}
            <div className="mt-8 grid grid-cols-3 divide-x divide-border-subtle border-t border-border-subtle pt-6 max-w-lg">
              <div className="pr-4">
                <p className="font-heading text-2xl font-extrabold text-navy sm:text-[28px]">
                  {reviewedConceptsCount}
                  <span className="text-sm font-semibold text-ink-muted">
                    +{draftConceptsCount}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Reviewed &amp; draft AWS concepts
                </p>
              </div>
              <div className="px-4">
                <p className="font-heading text-2xl font-extrabold text-navy sm:text-[28px]">
                  {totalLabsCount}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">Guided hands-on labs</p>
              </div>
              <div className="pl-4">
                <p className="font-heading text-2xl font-extrabold text-navy sm:text-[28px]">
                  {totalQuestionsCount}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">Original CLF-C02 questions</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroArchitecturePreview />
          </div>
        </div>
      </section>

      {/* SECTION 03 — LEARNING VALUE PROPOSITION */}
      <RevealSection
        id="value"
        aria-labelledby="value-heading"
        className="bg-canvas-warm/50 border-b border-border-subtle"
      >
        <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
          <SectionHeader
            eyebrow="Why ConceptsIn5"
            titleId="value-heading"
            title="Cloud concepts become easier when you can see them."
            description="Built for clarity and retention rather than rote memorisation—combining interactive diagrams, guided practice, and CLF-C02 alignment."
          />

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {valuePillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="group rounded-2xl border border-border-subtle bg-surface p-6 shadow-[0_2px_12px_rgba(32,32,32,0.03)] transition-all duration-200 hover:-translate-y-1 hover:border-orange/45 hover:shadow-[0_16px_34px_rgba(32,32,32,0.07)]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-icon-warm text-orange transition-colors duration-200 group-hover:bg-orange group-hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-heading text-lg font-bold text-navy">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </RevealSection>

      {/* SECTION 04 — LEARNING PATHS */}
      <RevealSection
        id="learning-paths"
        aria-labelledby="learning-paths-heading"
        className="bg-canvas"
      >
        <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeader
              eyebrow="Learning Paths"
              titleId="learning-paths-heading"
              title="Choose your path. Build your cloud foundation."
              description="Follow a structured sequence designed around AWS Certified Cloud Practitioner (CLF-C02), with foundations first and advanced architecture next."
            />
            <Link
              href="/learn"
              className={buttonClasses({ variant: 'outline', size: 'md' })}
            >
              View All Paths
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Path 01 — AWS Cloud Foundations */}
            <Card interactive className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-icon-warm text-orange">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <Badge tone="navy">Beginner</Badge>
                </div>
                <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Path 01
                </p>
                <h3 className="mt-1 font-heading text-xl font-extrabold text-navy">
                  AWS Cloud Foundations
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                  Start from the basics of cloud computing, cloud models, global infrastructure and
                  essential AWS services.
                </p>
                <div className="mt-4 rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-xs font-semibold text-navy">
                  {reviewedConceptsCount} published foundation lessons &bull; Free &amp; open
                </div>
              </div>
              <div className="mt-6">
                <Link
                  href="/concepts"
                  className={buttonClasses({
                    variant: 'outline',
                    size: 'md',
                    className: 'w-full',
                  })}
                >
                  Explore Path
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>

            {/* Path 02 — AWS Certified Cloud Practitioner (Primary) */}
            <Card
              variant="featured"
              interactive
              className="flex flex-col justify-between relative"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange text-white">
                    <Award className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge tone="orange">Primary Path</Badge>
                    <Badge tone="navy">{clfPath?.certificationCode ?? 'CLF-C02'}</Badge>
                  </div>
                </div>
                <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-wider text-orange">
                  Path 02 &bull; Core Track
                </p>
                <h3 className="mt-1 font-heading text-xl font-extrabold text-navy">
                  AWS Certified Cloud Practitioner
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                  Prepare for the AWS Cloud Practitioner certification through structured concepts,
                  revision and practice questions.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  {catalogDomains.map((dom) => (
                    <div
                      key={dom.id}
                      className="rounded-lg border border-border-subtle bg-canvas px-2.5 py-2 text-[11px]"
                    >
                      <span className="block font-mono font-bold text-orange">
                        {dom.examWeight}
                      </span>
                      <span className="block truncate font-semibold text-navy">
                        {dom.title.replace(/^Domain \d+ — /, '')}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-xs font-semibold text-navy">
                  {reviewedConceptsCount} published lessons &bull; {draftConceptsCount} structured
                  drafts &bull; {totalQuestionsCount} practice questions
                </p>
              </div>

              <div className="mt-6">
                <Link
                  href={`/learn/${clfPath?.slug ?? 'aws-cloud-practitioner-clf-c02'}`}
                  className={buttonClasses({
                    variant: 'primary',
                    size: 'md',
                    className: 'w-full',
                  })}
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  Explore Path
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>

            {/* Path 03 — AWS Solutions Architect Foundations (Supplementary) */}
            <Card interactive className="flex flex-col justify-between bg-surface-tinted/70">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cloud-blue/10 text-cloud-blue">
                    <Layers className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">Intermediate</Badge>
                    <Badge tone="upcoming">Supplementary</Badge>
                  </div>
                </div>
                <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Path 03
                </p>
                <h3 className="mt-1 font-heading text-xl font-extrabold text-navy">
                  AWS Solutions Architect Foundations
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                  Explore architecture, networking, compute, storage, databases, reliability and
                  security concepts.
                </p>
                <div className="mt-4 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-xs text-ink-muted">
                  Scheduled after the CLF-C02 core foundation path is completed and reviewed.
                </div>
              </div>
              <div className="mt-6">
                <Link
                  href={`/learn/${saaPath?.slug ?? 'aws-solutions-architect-associate-saa-c03'}`}
                  className={buttonClasses({
                    variant: 'outline',
                    size: 'md',
                    className: 'w-full',
                  })}
                >
                  Explore Path
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </RevealSection>

      {/* SECTION 05 — EXPLORE AWS SERVICES */}
      <ServicesExplorerSection />

      {/* SECTION 06 — INTERACTIVE LEARNING PREVIEW */}
      <GlobalInfraShowcase />

      {/* SECTION 07 — GUIDED HANDS-ON LABS */}
      <RevealSection
        id="guided-labs"
        aria-labelledby="guided-labs-heading"
        className="bg-canvas"
      >
        <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeader
              eyebrow="Guided Hands-On Labs"
              titleId="guided-labs-heading"
              title="Turn knowledge into practical experience."
              description="Step-by-step console and AWS CLI walkthroughs you follow inside your own AWS account—paired with mandatory billing guardrails and cleanup checklists."
            />
            <Link
              href="/labs"
              className={buttonClasses({ variant: 'outline', size: 'md' })}
            >
              View All {totalLabsCount} Guided Labs
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Mandatory Cost & Cleanup Notice */}
          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-warning/35 bg-warning/8 p-4 sm:flex-row sm:items-start sm:p-5">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-warning"
              aria-hidden="true"
            />
            <div className="text-sm leading-relaxed text-navy">
              <p className="font-heading font-bold">
                AWS Billing Guardrail &amp; Cleanup Notice
              </p>
              <p className="mt-1 text-ink-muted">
                These are guided instructional walkthroughs that you run in your own AWS Console
                or CloudShell (operations are not executed from inside this website). Always verify
                Free Tier terms before launching paid resources and follow each lab&apos;s cleanup
                steps immediately after finishing.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredLabs.map((lab) => (
              <Card key={lab.id} interactive className="flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={lab.difficulty === 'beginner' ? 'success' : 'navy'}>
                      {lab.difficulty}
                    </Badge>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-muted">
                      <Clock className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
                      {lab.estimatedMinutes} min
                    </span>
                  </div>
                  <h3 className="mt-3 font-heading text-base font-bold text-navy leading-snug">
                    {lab.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{lab.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {lab.awsServices.slice(0, 3).map((svc) => (
                      <span
                        key={svc}
                        className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-navy"
                      >
                        {svc}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-4">
                  <span className="text-[11px] font-medium text-ink-muted">
                    {lab.steps.length} guided steps &bull; Cleanup included
                  </span>
                  <Link
                    href={`/labs/${lab.slug}`}
                    className="inline-flex items-center gap-1 font-heading text-xs font-bold text-orange hover:underline"
                  >
                    Start Lab
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </RevealSection>

      {/* SECTION 08 — HOW LEARNING WORKS */}
      <RevealSection
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="border-y border-border-subtle bg-surface"
      >
        <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
          <SectionHeader
            eyebrow="How Learning Works"
            titleId="how-it-works-heading"
            title="A simpler way to master cloud computing."
            description="Every topic follows one repeatable loop so you build intuition first and exam precision second."
          />

          <div className="relative mt-12">
            {/* Desktop Horizontal Connector */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute left-10 right-10 top-6 h-[2px] bg-border-subtle"
            />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {learningSteps.map((step, idx) => (
                <div
                  key={step.num}
                  className="relative flex gap-4 lg:block"
                >
                  {/* Mobile Vertical Connector */}
                  {idx < learningSteps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-6 top-12 bottom-[-24px] w-[2px] bg-border-subtle lg:hidden"
                    />
                  )}
                  <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-orange/35 bg-icon-warm font-mono text-sm font-bold text-orange shadow-xs">
                    {step.num}
                  </div>
                  <div className="rounded-2xl border border-border-subtle bg-canvas p-5 flex-1 lg:mt-5">
                    <h3 className="font-heading text-lg font-extrabold text-navy">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      {step.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </RevealSection>

      {/* SECTION 09 — PRACTICE ARENA */}
      <RevealSection
        id="practice-arena"
        aria-labelledby="practice-arena-heading"
        className="bg-canvas"
      >
        <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <SectionHeader
                eyebrow="Practice Arena"
                titleId="practice-arena-heading"
                title="Are you ready to test your cloud knowledge?"
                description="Practise with topic-wise quizzes, scenario-based MCQ & MSQ items, and detailed explanations for both correct and distractor choices."
              />

              <ul className="mt-6 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {[
                  'Topic-wise & domain quizzes',
                  'CLF-C02 scenario & conceptual items',
                  'Immediate or exam-mode feedback',
                  'Right & wrong option explanations',
                  'Performance & accuracy analytics',
                  'Retry missed questions in one click',
                ].map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-navy">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-orange"
                      aria-hidden="true"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/practice"
                  className={buttonClasses({ variant: 'primary', size: 'lg' })}
                >
                  Enter Practice Arena
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/practice/clf-c02-shell-demo"
                  className={buttonClasses({ variant: 'outline', size: 'lg' })}
                >
                  Try Sample Session
                </Link>
              </div>

              <p className="mt-4 text-xs text-ink-muted">
                All {totalQuestionsCount} questions are original ConceptsIn5 CLF-C02-style practice
                items—not official AWS exam questions or pass guarantees.
              </p>
            </div>

            <div className="lg:col-span-6">
              <Card variant="featured" className="p-6">
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-4">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-orange">
                      Official CLF-C02 Exam Blueprint
                    </p>
                    <h3 className="mt-0.5 font-heading text-lg font-extrabold text-navy">
                      Launch Practice by Exam Domain
                    </h3>
                  </div>
                  <Badge tone="navy">{totalQuestionsCount} Original Items</Badge>
                </div>

                <div className="mt-4 space-y-3">
                  {CLF_C02_OFFICIAL_WEIGHTS.map((dom) => (
                    <Link
                      key={dom.domainSlug}
                      href={`/practice?domain=${dom.domainSlug}`}
                      className="group block rounded-xl border border-border-subtle bg-canvas p-3.5 transition-all duration-150 hover:border-orange/45 hover:bg-surface-warm"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-heading text-sm font-bold text-navy group-hover:text-orange transition-colors">
                          {dom.domainTitle}
                        </span>
                        <span className="font-mono text-xs font-bold text-orange">
                          {dom.officialWeightPercent}% weight
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border-subtle">
                        <div
                          className="h-full rounded-full bg-orange"
                          style={{ width: `${dom.officialWeightPercent}%` }}
                        />
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-4 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                    Server-graded MCQ &amp; MSQ scoring
                  </span>
                  <Link href="/practice" className="font-heading font-bold text-orange hover:underline">
                    Customize Quiz &rarr;
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* SECTION 10 — LEARNING DASHBOARD PREVIEW */}
      <DashboardPreviewSection totalConceptsCount={totalConceptsCount} />

      {/* SECTION 11 — FAQ */}
      <FaqAccordion />

      {/* SECTION 12 — FINAL CTA */}
      <section className="px-4 pb-16 sm:px-6 sm:pb-20 lg:px-10">
        <div className="mx-auto max-w-[1360px] overflow-hidden rounded-3xl border border-soft-orange/45 os7-warm-gradient px-6 py-12 text-center shadow-[0_14px_40px_rgba(198,93,37,0.08)] sm:px-12 sm:py-16">
          <div className="mx-auto max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange/25 bg-surface px-3.5 py-1 text-xs font-semibold text-orange">
              <span className="h-1.5 w-1.5 rounded-full bg-orange" aria-hidden="true" />
              Free-first AWS Education &bull; CLF-C02 Ready
            </div>
            <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Your cloud journey starts with one concept.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-muted sm:text-lg">
              Build a clear understanding of AWS, practise confidently and take your first step
              towards cloud certification.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/learn"
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
              >
                Start Learning for Free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/learn/aws-cloud-practitioner-clf-c02"
                className={buttonClasses({ variant: 'outline', size: 'lg' })}
              >
                Explore Learning Paths
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
