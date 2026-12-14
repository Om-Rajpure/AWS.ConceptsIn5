'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { cn } from '@/lib/utils';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'free',
    question: 'Is ConceptsIn5 AWS Learning Hub free?',
    answer:
      'Yes. Essential learning paths, interactive concept lessons, architecture visualizations, guided lab walkthroughs, and core practice sessions are free-first and open to explore.',
  },
  {
    id: 'beginners',
    question: 'Can beginners learn AWS here?',
    answer:
      'Yes. Lessons start from first principles—explaining traditional servers vs cloud computing, virtualization, and shared responsibility before introducing AWS services and CLF-C02 exam terminology.',
  },
  {
    id: 'clf-c02',
    question: 'Does the platform support CLF-C02 preparation?',
    answer:
      'Yes. The primary learning path and original question bank are organized around the four official AWS Certified Cloud Practitioner (CLF-C02) domains, complete with "Revise for Exams" mode, flashcards, and answer explanations.',
  },
  {
    id: 'aws-account',
    question: 'Do I need an AWS account to start learning?',
    answer:
      'No. You can read every concept, interact with architecture diagrams, use flashcards, and take practice quizzes directly on the site without an AWS account or even a ConceptsIn5 login. You only need an AWS account if you choose to follow the step-by-step guided labs inside your own AWS Console.',
  },
  {
    id: 'labs',
    question: 'Are hands-on labs included?',
    answer:
      'Yes. Guided Hands-On Labs provide step-by-step console and CLI instructions you perform safely in your own AWS account. Every lab highlights potential AWS charges upfront and includes explicit cleanup steps so you do not leave paid resources running.',
  },
  {
    id: 'progress',
    question: 'Can I track my learning progress?',
    answer:
      'Yes. Public lessons work immediately in your browser, and when you sign in to a free ConceptsIn5 account your completed concepts, saved bookmarks, revision notes, lab progress, and practice attempt history sync to your Learner Dashboard.',
  },
  {
    id: 'programming',
    question: 'Do I need prior programming knowledge?',
    answer:
      'No prior coding experience is required for AWS Cloud Foundations or CLF-C02 preparation. Whenever CLI commands appear in guided labs, each command is explained in plain language.',
  },
];

export function FaqAccordion() {
  const [openId, setOpenId] = React.useState<string | null>('free');

  return (
    <section id="faq" aria-labelledby="faq-heading" className="bg-canvas">
      <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeader
              eyebrow="FAQ"
              titleId="faq-heading"
              title="Common questions before you start."
              description="Clear answers on free access, CLF-C02 coverage, AWS account safety, and progress tracking."
            />
          </div>

          <div className="space-y-3 lg:col-span-8">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              const panelId = `faq-panel-${item.id}`;
              const buttonId = `faq-trigger-${item.id}`;
              return (
                <div
                  key={item.id}
                  className={cn(
                    'rounded-2xl border bg-surface transition-colors duration-150',
                    isOpen
                      ? 'border-orange/45 shadow-[0_6px_20px_rgba(198,93,37,0.06)]'
                      : 'border-border-subtle hover:border-orange/30',
                  )}
                >
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5 cursor-pointer"
                    >
                      <span className="font-heading text-base font-bold text-navy sm:text-[17px]">
                        {item.question}
                      </span>
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-200',
                          isOpen
                            ? 'border-orange bg-orange text-white rotate-180'
                            : 'border-border-subtle bg-canvas text-ink-muted',
                        )}
                        aria-hidden="true"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className={cn(
                      'grid transition-all duration-200 ease-out',
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-5 text-sm leading-relaxed text-ink-muted sm:px-6 sm:text-[15px]">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
