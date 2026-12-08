import Link from 'next/link';
import { ShieldCheck, BookOpenCheck, Scale } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export const metadata = {
  title: 'How It Works & Methodology',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <Badge tone="navy">About ConceptsIn5 AWS Learning Hub</Badge>
        <h1 className="mt-3 font-heading text-3xl font-extrabold text-navy sm:text-4xl">
          How we build accurate, beginner-friendly AWS lessons
        </h1>
        <p className="mt-3 text-base text-ink-muted">
          ConceptsIn5 combines visual first-principles explanations with CLF-C02 exam precision.
          Essential learning remains free-first and open to explore.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card>
          <BookOpenCheck className="h-5 w-5 text-orange" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold text-navy">Editorial Review</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Each service goes through source study, verification against official AWS docs, and
            immutable versioned publishing.
          </p>
        </Card>
        <Card>
          <ShieldCheck className="h-5 w-5 text-cloud-blue" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold text-navy">Lab Safety First</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Guided labs warn about potential charges, highlight cleanup steps, and never ask for
            your AWS credentials or secret keys.
          </p>
        </Card>
        <Card>
          <Scale className="h-5 w-5 text-success" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold text-navy">Original Practice</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            All practice questions are original ConceptsIn5 items designed for learning—not official
            AWS exam questions or pass guarantees.
          </p>
        </Card>
      </div>

      <Card id="privacy">
        <h2 className="font-heading text-xl font-bold text-navy">Privacy Notice (MVP Baseline)</h2>
        <p className="mt-2 text-sm text-ink-muted">
          When learner accounts are enabled in Phase 4, ConceptsIn5 will collect only the minimum
          account, progress, bookmark, and practice attempt data needed to power your dashboard and
          resume learning. Learner data is private by default and isolated per account.
        </p>
      </Card>

      <Card id="terms">
        <h2 className="font-heading text-xl font-bold text-navy">Terms of Use (MVP Baseline)</h2>
        <p className="mt-2 text-sm text-ink-muted">
          ConceptsIn5 AWS Learning Hub is an independent educational resource. AWS and Amazon Web
          Services are trademarks of Amazon.com, Inc. Practice accuracy reflects your recorded
          platform sessions and is not an official AWS exam score.
        </p>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link href="/learn" className={buttonClasses({ variant: 'primary' })}>
          Browse Learning Paths
        </Link>
        <Link href="/dashboard" className={buttonClasses({ variant: 'outline' })}>
          Open Learner Dashboard
        </Link>
      </div>
    </div>
  );
}
