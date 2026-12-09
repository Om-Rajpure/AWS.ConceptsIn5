'use client';

import * as React from 'react';
import { Check, ChevronLeft, ChevronRight, RotateCw, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { HorizontalScrollRow } from '@/components/ui/HorizontalScrollRow';
import { setFlashcardStatus, useLocalLearningState } from '@/lib/learning-state';
import { cn } from '@/lib/utils';

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
}

export function FlashcardDeck({
  cards,
  conceptTitle,
}: {
  cards: FlashcardItem[];
  conceptTitle: string;
}) {
  const learningState = useLocalLearningState();
  const [index, setIndex] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);

  if (cards.length === 0) return null;

  const safeIdx = index % cards.length;
  const active = cards[safeIdx]!;
  const isKnown = learningState.flashcardKnownKeys.includes(active.id);
  const needsReview = learningState.flashcardReviewKeys.includes(active.id);
  const knownCount = cards.filter((c) => learningState.flashcardKnownKeys.includes(c.id)).length;

  const go = (delta: number) => {
    setFlipped(false);
    setIndex((prev) => (prev + delta + cards.length) % cards.length);
  };

  return (
    <Card variant="warm" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-orange">
            Active Recall Flashcards
          </p>
          <h3 className="font-heading text-base font-extrabold text-navy">
            {conceptTitle} ({safeIdx + 1} / {cards.length})
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="success">{knownCount} Known</Badge>
          {needsReview && <Badge tone="warning">Marked for Revision</Badge>}
        </div>
      </div>

      <HorizontalScrollRow
        ariaLabel="Flashcard quick navigation"
        showArrows={false}
        fadeFromClass="from-[#FFF7EE]"
        contentClassName="items-center gap-2"
      >
        {cards.map((card, cardIdx) => {
          const cardKnown = learningState.flashcardKnownKeys.includes(card.id);
          const cardReview = learningState.flashcardReviewKeys.includes(card.id);
          const selectedCard = cardIdx === safeIdx;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                setFlipped(false);
                setIndex(cardIdx);
              }}
              aria-current={selectedCard ? 'true' : undefined}
              className={cn(
                'shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-heading font-semibold transition-colors cursor-pointer',
                selectedCard
                  ? 'border-orange bg-orange text-white'
                  : cardKnown
                    ? 'border-success/40 bg-success/10 text-success'
                    : cardReview
                      ? 'border-warning/40 bg-warning/10 text-warning'
                      : 'border-border-subtle bg-surface text-ink-muted hover:text-navy',
              )}
            >
              Card {cardIdx + 1}
            </button>
          );
        })}
      </HorizontalScrollRow>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-pressed={flipped}
        className={cn(
          'group flex min-h-[156px] w-full flex-col items-center justify-center rounded-2xl border p-6 text-center transition-all duration-200 cursor-pointer',
          flipped
            ? 'border-cloud-blue/35 bg-surface shadow-sm'
            : 'border-[#E9A66B]/60 bg-surface hover:border-orange',
        )}
      >
        <span className="mb-2 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-orange">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {flipped ? 'Answer & Exam Takeaway' : 'Prompt — Click to Flip'}
        </span>
        <p className="max-w-xl font-heading text-base font-bold text-navy sm:text-lg">
          {flipped ? active.back : active.front}
        </p>
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-ink-muted group-hover:text-orange">
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          {flipped ? 'Show prompt' : 'Flip card'}
        </span>
      </button>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Button
            variant={isKnown ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setFlashcardStatus(active.id, 'known')}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Mark as Known
          </Button>
          <Button
            variant={needsReview ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setFlashcardStatus(active.id, 'review')}
          >
            Need Revision
          </Button>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            aria-label="Previous flashcard"
            onClick={() => go(-1)}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Prev
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Next flashcard"
            onClick={() => go(1)}
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
