'use client';

import * as React from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

export function KnowledgeCheckpoint({
  question,
  options,
  correctIndex,
  explanation,
}: {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}) {
  const [selected, setSelected] = React.useState<number | null>(null);
  const [checked, setChecked] = React.useState(false);

  const isCorrect = checked && selected === correctIndex;

  return (
    <Card variant="featured" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange">
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          Quick Knowledge Checkpoint
        </span>
        {checked && (
          <Badge tone={isCorrect ? 'success' : 'warning'}>
            {isCorrect ? 'Correct!' : 'Review takeaway'}
          </Badge>
        )}
      </div>

      <p className="font-heading text-base font-bold text-navy">{question}</p>

      <div className="space-y-2" role="radiogroup" aria-label="Knowledge checkpoint options">
        {options.map((opt, idx) => {
          const picked = selected === idx;
          const right = checked && idx === correctIndex;
          const wrongPicked = checked && picked && idx !== correctIndex;
          return (
            <button
              key={idx}
              type="button"
              role="radio"
              aria-checked={picked}
              onClick={() => {
                setSelected(idx);
                setChecked(false);
              }}
              className={cn(
                'flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-sm transition-colors cursor-pointer',
                right
                  ? 'border-success/50 bg-success/10 text-navy'
                  : wrongPicked
                    ? 'border-error/45 bg-error/5 text-navy'
                    : picked
                      ? 'border-orange bg-[#FFF3E8] text-navy'
                      : 'border-border-subtle bg-canvas hover:border-orange/45',
              )}
            >
              <span className="mt-0.5 font-mono text-xs font-bold text-ink-muted">
                {String.fromCharCode(65 + idx)}.
              </span>
              <span className="flex-1">{opt}</span>
              {right && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />}
              {wrongPicked && <XCircle className="h-4 w-4 shrink-0 text-error" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          size="sm"
          disabled={selected === null}
          onClick={() => setChecked(true)}
        >
          Check Understanding
        </Button>
      </div>

      {checked && (
        <div className="rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm text-ink">
          <p className="font-semibold text-navy">Why:</p>
          <p className="mt-1">{explanation}</p>
        </div>
      )}
    </Card>
  );
}
