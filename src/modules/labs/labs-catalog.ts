import { guidedLabsPart1 } from './labs-catalog-part1';
import { guidedLabsPart2 } from './labs-catalog-part2';
import type {
  GuidedLab,
  GuidedLabSummary,
  LabDifficulty,
} from './labs.types';

export const ALL_GUIDED_LABS: readonly GuidedLab[] = [
  ...guidedLabsPart1,
  ...guidedLabsPart2,
].sort((a, b) => a.sortOrder - b.sortOrder);

export function toGuidedLabSummary(lab: GuidedLab): GuidedLabSummary {
  return {
    id: lab.id,
    slug: lab.slug,
    title: lab.title,
    summary: lab.summary,
    pathSlug: lab.pathSlug,
    domainSlug: lab.domainSlug,
    domainTitle: lab.domainTitle,
    topicSlug: lab.topicSlug,
    topicTitle: lab.topicTitle,
    relatedConceptSlug: lab.relatedConceptSlug,
    sourceLectures: lab.sourceLectures,
    awsServices: lab.awsServices,
    difficulty: lab.difficulty,
    estimatedMinutes: lab.estimatedMinutes,
    verificationStatus: lab.verificationStatus,
    stepCount: lab.steps.length,
    hasPotentialCharges: lab.costWarning.hasPotentialCharges,
    sortOrder: lab.sortOrder,
  };
}

export function getLabBySlugOrId(slugOrId: string): GuidedLab | undefined {
  return ALL_GUIDED_LABS.find((l) => l.slug === slugOrId || l.id === slugOrId);
}

export function filterGuidedLabs(params: {
  pathSlug?: string;
  domainSlug?: string;
  topicSlug?: string;
  service?: string;
  difficulty?: 'all' | LabDifficulty;
  q?: string;
}): GuidedLabSummary[] {
  const q = (params.q ?? '').trim().toLowerCase();
  const svc = (params.service ?? '').trim().toLowerCase();

  return ALL_GUIDED_LABS.filter((lab) => {
    if (params.pathSlug && lab.pathSlug !== params.pathSlug) return false;
    if (params.domainSlug && lab.domainSlug !== params.domainSlug) return false;
    if (params.topicSlug && lab.topicSlug !== params.topicSlug) return false;
    if (params.difficulty && params.difficulty !== 'all' && lab.difficulty !== params.difficulty) {
      return false;
    }
    if (svc && !lab.awsServices.some((s) => s.toLowerCase().includes(svc))) {
      return false;
    }
    if (q) {
      const matchesText =
        lab.title.toLowerCase().includes(q) ||
        lab.summary.toLowerCase().includes(q) ||
        lab.awsServices.some((s) => s.toLowerCase().includes(q)) ||
        lab.domainTitle.toLowerCase().includes(q);
      if (!matchesText) return false;
    }
    return true;
  }).map(toGuidedLabSummary);
}
