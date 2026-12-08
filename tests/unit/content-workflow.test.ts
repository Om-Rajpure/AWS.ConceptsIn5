import { describe, expect, it } from 'vitest';
import {
  CONCEPT_VERSION_STATUSES,
  canTransitionConceptVersionStatus,
  contentBlockSchema,
  replaceSectionsSchema,
} from '@/lib/validation/content.schemas';

describe('Concept version 7-status workflow', () => {
  it('contains all seven approved editorial statuses', () => {
    expect(CONCEPT_VERSION_STATUSES).toEqual([
      'draft',
      'in_review',
      'approved',
      'changes_requested',
      'published',
      'superseded',
      'rejected',
    ]);
  });

  it('allows valid editorial transitions and blocks workflow bypasses', () => {
    expect(canTransitionConceptVersionStatus('draft', 'in_review')).toBe(true);
    expect(canTransitionConceptVersionStatus('in_review', 'approved')).toBe(true);
    expect(canTransitionConceptVersionStatus('in_review', 'changes_requested')).toBe(true);
    expect(canTransitionConceptVersionStatus('in_review', 'rejected')).toBe(true);
    expect(canTransitionConceptVersionStatus('changes_requested', 'draft')).toBe(true);
    expect(canTransitionConceptVersionStatus('changes_requested', 'in_review')).toBe(true);
    expect(canTransitionConceptVersionStatus('approved', 'published')).toBe(true);
    expect(canTransitionConceptVersionStatus('published', 'superseded')).toBe(true);

    // Illegal bypasses and immutable regressions
    expect(canTransitionConceptVersionStatus('draft', 'published')).toBe(false);
    expect(canTransitionConceptVersionStatus('draft', 'approved')).toBe(false);
    expect(canTransitionConceptVersionStatus('in_review', 'published')).toBe(false);
    expect(canTransitionConceptVersionStatus('published', 'draft')).toBe(false);
    expect(canTransitionConceptVersionStatus('superseded', 'published')).toBe(false);
    expect(canTransitionConceptVersionStatus('rejected', 'draft')).toBe(false);
  });
});

describe('Typed content block XSS and structure validation', () => {
  it('accepts valid structured blocks and rejects script injection', () => {
    const valid = contentBlockSchema.safeParse({
      blockType: 'paragraph',
      sortOrder: 0,
      payload: {
        text: 'Amazon EBS provides persistent block storage volumes for EC2 instances.',
        provenance: 'reference_content',
      },
    });
    expect(valid.success).toBe(true);

    const xssScript = contentBlockSchema.safeParse({
      blockType: 'paragraph',
      sortOrder: 0,
      payload: {
        text: '<script>alert("xss")</script>',
      },
    });
    expect(xssScript.success).toBe(false);

    const xssHandler = replaceSectionsSchema.safeParse({
      sections: [
        {
          sectionKey: 'intro',
          title: 'Intro',
          modeVisibility: 'both',
          sortOrder: 0,
          blocks: [
            {
              blockType: 'callout',
              sortOrder: 0,
              payload: {
                variant: 'info',
                text: 'Click here javascript:alert(1)',
              },
            },
          ],
        },
      ],
    });
    expect(xssHandler.success).toBe(false);
  });
});
