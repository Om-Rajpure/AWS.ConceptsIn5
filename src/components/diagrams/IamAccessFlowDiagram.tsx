'use client';

import * as React from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

type ScenarioId = 'allowed' | 'no-mfa' | 'denied-policy';

const scenarios: Record<
  ScenarioId,
  {
    label: string;
    authnOk: boolean;
    authzOk: boolean;
    outcome: string;
  }
> = {
  allowed: {
    label: 'Valid User + MFA + Least-Privilege Policy',
    authnOk: true,
    authzOk: true,
    outcome:
      'Allowed: Authentication verifies who you are (credentials + MFA), and Authorization confirms the attached IAM Policy permits s3:GetObject on the target bucket.',
  },
  'no-mfa': {
    label: 'Missing Required MFA Factor',
    authnOk: false,
    authzOk: false,
    outcome:
      'Blocked at Authentication: Identity verification fails before resource actions are permitted. Enable MFA on root and human IAM users.',
  },
  'denied-policy': {
    label: 'Authenticated, Missing Policy Permission',
    authnOk: true,
    authzOk: false,
    outcome:
      'Denied at Authorization: Authentication succeeded (IAM knows who you are), but no policy grants permission for this action (implicit deny).',
  },
};

export function IamAccessFlowDiagram({
  title = 'IAM Authentication vs Authorization Flow',
  caption,
}: {
  title?: string;
  caption?: string;
}) {
  const [scenario, setScenario] = React.useState<ScenarioId>('allowed');
  const active = scenarios[scenario];

  return (
    <figure className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
      <figcaption className="mb-3 font-heading text-sm font-bold text-navy">{title}</figcaption>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Select IAM scenario">
        {(Object.keys(scenarios) as ScenarioId[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setScenario(key)}
            aria-pressed={scenario === key}
            className={cn(
              'min-h-[38px] rounded-lg border px-3 text-xs font-heading font-semibold transition-colors cursor-pointer',
              scenario === key
                ? 'border-orange bg-orange text-white'
                : 'border-border-subtle bg-canvas text-navy hover:border-cloud-blue/35',
            )}
          >
            {scenarios[key].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border-subtle bg-canvas p-3.5 text-center">
          <p className="font-heading text-xs font-bold text-navy">1. Identity</p>
          <p className="mt-1 text-xs text-ink-muted">IAM User / Role</p>
        </div>

        <div
          className={cn(
            'rounded-xl border p-3.5 text-center',
            active.authnOk ? 'border-success/35 bg-success/8' : 'border-error/35 bg-error/8',
          )}
        >
          <p className="font-heading text-xs font-bold text-navy">2. Authentication</p>
          <p className="mt-1 text-xs text-ink-muted">Who are you? (Credentials + MFA)</p>
        </div>

        <div
          className={cn(
            'rounded-xl border p-3.5 text-center',
            active.authzOk ? 'border-success/35 bg-success/8' : 'border-error/35 bg-error/8',
          )}
        >
          <p className="font-heading text-xs font-bold text-navy">3. Authorization</p>
          <p className="mt-1 text-xs text-ink-muted">What can you do? (IAM Policy)</p>
        </div>

        <div className="rounded-xl border border-cloud-blue/25 bg-cloud-blue/8 p-3.5 text-center">
          <p className="font-heading text-xs font-bold text-navy">4. AWS Resource</p>
          <p className="mt-1 text-xs text-ink-muted">e.g., S3 Bucket / EC2</p>
        </div>
      </div>

      <div
        className={cn(
          'mt-4 flex items-start gap-2.5 rounded-lg border p-3 text-xs sm:text-sm',
          active.authzOk
            ? 'border-success/30 bg-success/8 text-navy'
            : 'border-error/30 bg-error/8 text-navy',
        )}
      >
        {active.authzOk ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
        ) : (
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
        )}
        <span>{active.outcome}</span>
      </div>

      {caption && <p className="mt-2.5 text-xs text-ink-muted">{caption}</p>}
    </figure>
  );
}
