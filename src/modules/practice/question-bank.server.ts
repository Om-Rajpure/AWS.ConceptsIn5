import {
  domain1And2Questions,
  type ServerQuestionRecord,
} from './question-bank-data-d1-d2.server';
import { domain3And4Questions } from './question-bank-data-d3-d4.server';
import type { PracticeDifficulty } from './practice.types';

if (typeof window !== 'undefined') {
  throw new Error('question-bank.server must never be imported in browser code.');
}

export type { ServerQuestionOption, ServerQuestionRecord } from './question-bank-data-d1-d2.server';

export const CLF_C02_OFFICIAL_WEIGHTS = [
  {
    domainSlug: 'cloud-concepts',
    domainTitle: 'Domain 1 — Cloud Concepts',
    officialWeightPercent: 24,
  },
  {
    domainSlug: 'security-and-compliance',
    domainTitle: 'Domain 2 — Security and Compliance',
    officialWeightPercent: 30,
  },
  {
    domainSlug: 'cloud-technology-and-services',
    domainTitle: 'Domain 3 — Cloud Technology and Services',
    officialWeightPercent: 34,
  },
  {
    domainSlug: 'billing-pricing-support',
    domainTitle: 'Domain 4 — Billing, Pricing, and Support',
    officialWeightPercent: 12,
  },
] as const;

export const SERVER_QUESTION_BANK: readonly ServerQuestionRecord[] = [
  ...domain1And2Questions,
  ...domain3And4Questions,
];

const versionMap = new Map<string, ServerQuestionRecord>();
const currentByQuestionIdMap = new Map<string, ServerQuestionRecord>();

for (const item of SERVER_QUESTION_BANK) {
  versionMap.set(item.questionVersionId, item);
  currentByQuestionIdMap.set(item.questionId, item);
}

export function getAllServerQuestions(): readonly ServerQuestionRecord[] {
  return SERVER_QUESTION_BANK;
}

export function getServerQuestionVersionById(
  questionVersionId: string,
): ServerQuestionRecord | undefined {
  return versionMap.get(questionVersionId);
}

export function getCurrentServerQuestionByQuestionId(
  questionId: string,
): ServerQuestionRecord | undefined {
  return currentByQuestionIdMap.get(questionId);
}

export function filterServerQuestions(params: {
  pathSlug?: string;
  domainSlug?: string;
  topicSlug?: string;
  conceptSlug?: string;
  difficulty?: 'all' | PracticeDifficulty;
  questionType?: 'all' | 'mcq_single' | 'msq_multiple';
}): ServerQuestionRecord[] {
  return SERVER_QUESTION_BANK.filter((q) => {
    if (params.pathSlug && q.pathSlug !== params.pathSlug) return false;
    if (params.domainSlug && q.domainSlug !== params.domainSlug) return false;
    if (params.topicSlug && q.topicSlug !== params.topicSlug) return false;
    if (params.conceptSlug && q.conceptSlug !== params.conceptSlug) return false;
    if (params.difficulty && params.difficulty !== 'all' && q.difficulty !== params.difficulty) {
      return false;
    }
    if (
      params.questionType &&
      params.questionType !== 'all' &&
      q.questionType !== params.questionType
    ) {
      return false;
    }
    return true;
  });
}
