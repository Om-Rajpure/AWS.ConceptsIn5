import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { clampPageSize, decodeCursor, encodeCursor } from '@/lib/api/pagination';
import { NotFoundError } from '@/lib/api/errors';
import {
  allCatalogConcepts,
  catalogDomains,
  catalogPaths,
  catalogTopics,
  getConceptFromCatalog,
} from './editorial-catalog';

/**
 * Public learning read service.
 * Uses Supabase PostgreSQL (published records only via RLS) when configured;
 * gracefully falls back to the reviewed local ConceptsIn5 editorial catalog when Supabase is unconfigured.
 */
export async function listPublishedLearningPaths(params: {
  search?: string;
  level?: string;
  cursor?: string;
  limit?: number;
}) {
  const limit = clampPageSize(params.limit, 20, 100);

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const cursor = decodeCursor(params.cursor);
      let req = supabase
        .from('certification_paths')
        .select('id, title, slug, description, certification_code, level, sort_order, created_at')
        .eq('status', 'published')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit + 1);

      if (params.level && params.level !== 'all') {
        req = req.eq('level', params.level);
      }
      if (params.search) {
        const escaped = params.search.replace(/[%_]/g, '');
        if (escaped) {
          req = req.or(`title.ilike.%${escaped}%,description.ilike.%${escaped}%`);
        }
      }
      if (cursor) {
        req = req.or(
          `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
        );
      }

      const { data, error } = await req;
      if (!error && data && data.length > 0) {
        const hasMore = data.length > limit;
        const items = hasMore ? data.slice(0, limit) : data;
        const last = items[items.length - 1];
        return {
          source: 'supabase' as const,
          items,
          pagination: {
            nextCursor: hasMore && last ? encodeCursor({ createdAt: last.created_at, id: last.id }) : null,
            hasMore,
          },
        };
      }
    }
  }

  const q = (params.search ?? '').trim().toLowerCase();
  const level = (params.level ?? '').trim().toLowerCase();

  const filtered = catalogPaths.filter((p) => {
    const matchesLevel = !level || level === 'all' || p.level.toLowerCase() === level;
    const matchesQ =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.certificationCode.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      catalogTopics.some((t) => t.title.toLowerCase().includes(q)) ||
      allCatalogConcepts.some((c) => c.title.toLowerCase().includes(q));
    return matchesLevel && matchesQ;
  });

  return {
    source: 'catalog_fallback' as const,
    items: filtered.slice(0, limit),
    pagination: { nextCursor: null, hasMore: false },
  };
}

export interface TopicConceptSummaryDto {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  shortDescription: string;
  readiness: 'reviewed_ready' | 'editorial_draft';
}

export interface TopicSummaryDto {
  id: string;
  slug: string;
  title: string;
  description: string;
  learningObjectives: string[];
  sortOrder: number;
  concepts: TopicConceptSummaryDto[];
}

export interface DomainSummaryDto {
  id: string;
  slug: string;
  title: string;
  description: string;
  examWeight?: string;
  sortOrder: number;
  topics: TopicSummaryDto[];
}

export interface PathOverviewDto {
  source: 'supabase' | 'catalog_fallback';
  path: {
    id: string;
    slug: string;
    title: string;
    certificationCode: string;
    level: string;
    description: string;
    availability?: 'featured' | 'upcoming';
  };
  domains: DomainSummaryDto[];
}

export async function getPublishedPathBySlug(slug: string): Promise<PathOverviewDto> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: path } = await supabase
        .from('certification_paths')
        .select('id, title, slug, description, certification_code, level, sort_order')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();

      if (path) {
        const { data: domains } = await supabase
          .from('domains')
          .select('id, title, slug, description, sort_order, topics(id, title, slug, description, sort_order)')
          .eq('path_id', path.id)
          .eq('status', 'published')
          .order('sort_order', { ascending: true });

        return {
          source: 'supabase',
          path: {
            id: path.id,
            slug: path.slug,
            title: path.title,
            certificationCode: path.certification_code ?? 'AWS',
            level: path.level ?? 'beginner',
            description: path.description ?? '',
            availability: 'featured',
          },
          domains: (domains ?? []).map((dom) => ({
            id: dom.id,
            slug: dom.slug,
            title: dom.title,
            description: dom.description ?? '',
            sortOrder: dom.sort_order,
            topics: (Array.isArray(dom.topics) ? dom.topics : []).map((t) => ({
              id: String(t.id),
              slug: String(t.slug),
              title: String(t.title),
              description: typeof t.description === 'string' ? t.description : '',
              learningObjectives: [],
              sortOrder: Number(t.sort_order ?? 0),
              concepts: [],
            })),
          })),
        };
      }
    }
  }

  const path = catalogPaths.find((p) => p.slug === slug);
  if (!path) {
    throw new NotFoundError('Learning path not found.');
  }

  const domains: DomainSummaryDto[] = catalogDomains
    .filter((d) => d.pathSlug === path.slug)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((dom) => ({
      id: dom.id,
      slug: dom.slug,
      title: dom.title,
      description: dom.description,
      examWeight: dom.examWeight,
      sortOrder: dom.sortOrder,
      topics: catalogTopics
        .filter((t) => t.domainId === dom.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((t) => ({
          id: t.id,
          slug: t.slug,
          title: t.title,
          description: t.description,
          learningObjectives: t.learningObjectives,
          sortOrder: t.sortOrder,
          concepts: t.conceptSlugs
            .map((cs) => getConceptFromCatalog(cs))
            .filter((c): c is NonNullable<typeof c> => Boolean(c))
            .map((c) => ({
              id: c.id,
              slug: c.slug,
              title: c.title,
              category: c.category,
              difficulty: c.difficulty,
              shortDescription: c.shortDescription,
              readiness: c.readiness,
            })),
        })),
    }));

  return {
    source: 'catalog_fallback',
    path,
    domains,
  };
}

export async function getPublishedTopicDetail(topicIdOrSlug: string): Promise<{
  source: 'supabase' | 'catalog_fallback';
  topic: TopicSummaryDto;
  concepts: TopicConceptSummaryDto[];
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const isUuid = /^[0-9a-f-]{36}$/i.test(topicIdOrSlug);
      const { data: topic } = await supabase
        .from('topics')
        .select('id, domain_id, title, slug, description, learning_objectives, sort_order')
        .eq(isUuid ? 'id' : 'slug', topicIdOrSlug)
        .eq('status', 'published')
        .maybeSingle();

      if (topic) {
        const { data: links } = await supabase
          .from('topic_concepts')
          .select('sort_order, is_required, concepts(id, title, slug, concept_type, category, difficulty, short_description)')
          .eq('topic_id', topic.id)
          .order('sort_order', { ascending: true });

        const mappedConcepts: TopicConceptSummaryDto[] = [];
        for (const l of links ?? []) {
          const raw = Array.isArray(l.concepts) ? l.concepts[0] : l.concepts;
          if (raw && typeof raw === 'object') {
            mappedConcepts.push({
              id: String(raw.id),
              slug: String(raw.slug),
              title: String(raw.title),
              category: typeof raw.category === 'string' ? raw.category : 'AWS',
              difficulty: typeof raw.difficulty === 'string' ? raw.difficulty : 'beginner',
              shortDescription: typeof raw.short_description === 'string' ? raw.short_description : '',
              readiness: 'reviewed_ready',
            });
          }
        }

        return {
          source: 'supabase',
          topic: {
            id: topic.id,
            slug: topic.slug,
            title: topic.title,
            description: topic.description ?? '',
            learningObjectives: Array.isArray(topic.learning_objectives)
              ? (topic.learning_objectives as string[])
              : [],
            sortOrder: topic.sort_order,
            concepts: mappedConcepts,
          },
          concepts: mappedConcepts,
        };
      }
    }
  }

  const topic = catalogTopics.find((t) => t.id === topicIdOrSlug || t.slug === topicIdOrSlug);
  if (!topic) {
    throw new NotFoundError('Topic not found.');
  }

  const concepts: TopicConceptSummaryDto[] = topic.conceptSlugs
    .map((s) => getConceptFromCatalog(s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      category: c.category,
      difficulty: c.difficulty,
      shortDescription: c.shortDescription,
      readiness: c.readiness,
    }));

  return {
    source: 'catalog_fallback',
    topic: {
      id: topic.id,
      slug: topic.slug,
      title: topic.title,
      description: topic.description,
      learningObjectives: topic.learningObjectives,
      sortOrder: topic.sortOrder,
      concepts,
    },
    concepts,
  };
}

export async function listPublishedConcepts(params: {
  search?: string;
  category?: string;
  difficulty?: string;
  cursor?: string;
  limit?: number;
}) {
  const limit = clampPageSize(params.limit, 20, 100);

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      let req = supabase
        .from('concepts')
        .select('id, title, slug, concept_type, category, difficulty, short_description, created_at')
        .eq('status', 'published')
        .not('current_version_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(limit + 1);

      if (params.category) req = req.eq('category', params.category);
      if (params.difficulty) req = req.eq('difficulty', params.difficulty);
      if (params.search) {
        const escaped = params.search.replace(/[%_]/g, '');
        if (escaped) req = req.or(`title.ilike.%${escaped}%,short_description.ilike.%${escaped}%`);
      }

      const { data, error } = await req;
      if (!error && data && data.length > 0) {
        const hasMore = data.length > limit;
        const items = hasMore ? data.slice(0, limit) : data;
        const last = items[items.length - 1];
        return {
          items,
          pagination: {
            nextCursor: hasMore && last ? encodeCursor({ createdAt: last.created_at, id: last.id }) : null,
            hasMore,
          },
        };
      }
    }
  }

  const q = (params.search ?? '').trim().toLowerCase();
  const cat = (params.category ?? '').trim().toLowerCase();
  const diff = (params.difficulty ?? '').trim().toLowerCase();

  // Public concept listing returns reviewed_ready items only
  const items = allCatalogConcepts
    .filter((c) => c.readiness === 'reviewed_ready')
    .filter((c) => {
      const mQ =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.shortDescription.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.toLowerCase().includes(q));
      const mC = !cat || c.category.toLowerCase() === cat;
      const mD = !diff || c.difficulty === diff;
      return mQ && mC && mD;
    })
    .slice(0, limit)
    .map((c) => ({
      id: c.id,
      title: c.title,
      slug: c.slug,
      conceptType: c.conceptType,
      category: c.category,
      difficulty: c.difficulty,
      shortDescription: c.shortDescription,
    }));

  return {
    items,
    pagination: { nextCursor: null, hasMore: false },
  };
}

export async function getPublishedConceptBySlug(
  slug: string,
  mode: 'understand' | 'revise' = 'understand',
  options?: { allowDraftPreview?: boolean },
) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: concept } = await supabase
        .from('concepts')
        .select('id, title, slug, concept_type, category, difficulty, short_description, current_version_id')
        .eq('slug', slug)
        .eq('status', 'published')
        .not('current_version_id', 'is', null)
        .maybeSingle();

      if (concept && concept.current_version_id) {
        const { data: version } = await supabase
          .from('concept_versions')
          .select('id, version_number, title_snapshot, summary, understand_intro, revision_summary, published_at')
          .eq('id', concept.current_version_id)
          .eq('status', 'published')
          .maybeSingle();

        if (version) {
          const allowedVisibilities = mode === 'understand' ? ['both', 'understand'] : ['both', 'revise'];
          const { data: sections } = await supabase
            .from('content_sections')
            .select('id, section_key, title, mode_visibility, sort_order, is_toc_visible, content_blocks(id, block_type, sort_order, payload)')
            .eq('concept_version_id', version.id)
            .in('mode_visibility', allowedVisibilities)
            .order('sort_order', { ascending: true });

          const { data: references } = await supabase
            .from('content_references')
            .select('id, reference_type, label, url, reference_note')
            .eq('concept_version_id', version.id)
            .neq('reference_type', 'user_supplied_document')
            .order('created_at', { ascending: true });

          return {
            source: 'supabase' as const,
            concept: {
              id: concept.id,
              title: version.title_snapshot,
              slug: concept.slug,
              conceptType: concept.concept_type,
              category: concept.category ?? 'AWS',
              difficulty: (concept.difficulty ?? 'beginner') as 'beginner' | 'intermediate',
              readiness: 'reviewed_ready' as const,
              version: version.version_number,
              summary: version.summary,
              intro: mode === 'understand' ? version.understand_intro : version.revision_summary,
              publishedAt: version.published_at,
            },
            mode,
            sections: sections ?? [],
            references: references ?? [],
          };
        }
      }
    }
  }

  const catalogConcept = getConceptFromCatalog(slug);
  if (!catalogConcept) {
    throw new NotFoundError('Published concept not found.');
  }

  if (catalogConcept.readiness === 'editorial_draft' && !options?.allowDraftPreview) {
    throw new NotFoundError('This concept is still in editorial draft and not yet published.');
  }

  const allowedVisibilities = mode === 'understand' ? ['both', 'understand'] : ['both', 'revise'];
  const filteredSections = catalogConcept.sections.filter((s) =>
    allowedVisibilities.includes(s.modeVisibility),
  );

  return {
    source: 'catalog_fallback' as const,
    concept: catalogConcept,
    mode,
    sections: filteredSections,
    references: catalogConcept.references,
  };
}

export async function getRelatedPublishedConcepts(conceptIdOrSlug: string) {
  const found = allCatalogConcepts.find(
    (c) => c.id === conceptIdOrSlug || c.slug === conceptIdOrSlug,
  );
  if (!found) return [];
  return found.relatedSlugs
    .map((s) => getConceptFromCatalog(s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      category: c.category,
      readiness: c.readiness,
    }));
}

export async function searchPublishedContent(params: {
  q: string;
  types?: ('concept' | 'topic' | 'path')[];
  limit?: number;
}) {
  const q = params.q.trim().toLowerCase();
  const types = params.types ?? ['concept', 'topic', 'path'];
  const limit = Math.max(1, Math.min(params.limit ?? 10, 50));

  const results: {
    type: 'concept' | 'topic' | 'path';
    id: string;
    title: string;
    slug: string;
    summary: string;
    href: string;
  }[] = [];

  if (types.includes('path')) {
    for (const p of catalogPaths) {
      if (
        p.availability === 'featured' &&
        (p.title.toLowerCase().includes(q) ||
          p.certificationCode.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q))
      ) {
        results.push({
          type: 'path',
          id: p.id,
          title: `${p.title} (${p.certificationCode})`,
          slug: p.slug,
          summary: p.description,
          href: `/learn/${p.slug}`,
        });
      }
    }
  }

  if (types.includes('topic')) {
    for (const t of catalogTopics) {
      if (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'topic',
          id: t.id,
          title: t.title,
          slug: t.slug,
          summary: t.description,
          href: `/learn/aws-cloud-practitioner-clf-c02/${t.slug}`,
        });
      }
    }
  }

  if (types.includes('concept')) {
    for (const c of allCatalogConcepts) {
      if (
        c.readiness === 'reviewed_ready' &&
        (c.title.toLowerCase().includes(q) ||
          c.shortDescription.toLowerCase().includes(q) ||
          c.keywords.some((k) => k.toLowerCase().includes(q)))
      ) {
        results.push({
          type: 'concept',
          id: c.id,
          title: c.title,
          slug: c.slug,
          summary: c.shortDescription,
          href: `/concepts/${c.slug}`,
        });
      }
    }
  }

  return results.slice(0, limit);
}
