'use client';

import * as React from 'react';

/**
 * Local browser preview persistence for Phase 3 while Supabase Auth & DB are unconfigured.
 * Uses useSyncExternalStore for SSR-safe hydration and zero cascading effect renders.
 */
export interface LocalLearningState {
  completedSlugs: string[];
  bookmarkedSlugs: string[];
  bookmarkedQuestionIds: string[];
  lastVisitedSlug: string | null;
  lastVisitedAt: string | null;
}

const STORAGE_KEY = 'conceptsin5_learning_state_v1';

const emptyState: LocalLearningState = {
  completedSlugs: [],
  bookmarkedSlugs: [],
  bookmarkedQuestionIds: [],
  lastVisitedSlug: null,
  lastVisitedAt: null,
};

let cachedRaw: string | null = null;
let cachedSnapshot: LocalLearningState = emptyState;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export function readLocalLearningState(): LocalLearningState {
  if (typeof window === 'undefined') return emptyState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = emptyState;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<LocalLearningState>;
    cachedSnapshot = {
      completedSlugs: Array.isArray(parsed.completedSlugs) ? parsed.completedSlugs : [],
      bookmarkedSlugs: Array.isArray(parsed.bookmarkedSlugs) ? parsed.bookmarkedSlugs : [],
      bookmarkedQuestionIds: Array.isArray(parsed.bookmarkedQuestionIds)
        ? parsed.bookmarkedQuestionIds
        : [],
      lastVisitedSlug: typeof parsed.lastVisitedSlug === 'string' ? parsed.lastVisitedSlug : null,
      lastVisitedAt: typeof parsed.lastVisitedAt === 'string' ? parsed.lastVisitedAt : null,
    };
    return cachedSnapshot;
  } catch {
    return emptyState;
  }
}

export function writeLocalLearningState(state: LocalLearningState): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedSnapshot = state;
    emitChange();
  } catch {
    // Ignore storage quota errors
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', callback);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', callback);
    }
  };
}

export function useLocalLearningState(): LocalLearningState {
  return React.useSyncExternalStore(subscribe, readLocalLearningState, () => emptyState);
}

export function toggleCompletedConcept(slug: string): LocalLearningState {
  const current = readLocalLearningState();
  const exists = current.completedSlugs.includes(slug);
  const next: LocalLearningState = {
    ...current,
    completedSlugs: exists
      ? current.completedSlugs.filter((s) => s !== slug)
      : [...current.completedSlugs, slug],
    lastVisitedSlug: slug,
    lastVisitedAt: new Date().toISOString(),
  };
  writeLocalLearningState(next);
  return next;
}

export function toggleBookmarkedConcept(slug: string): LocalLearningState {
  const current = readLocalLearningState();
  const exists = current.bookmarkedSlugs.includes(slug);
  const next: LocalLearningState = {
    ...current,
    bookmarkedSlugs: exists
      ? current.bookmarkedSlugs.filter((s) => s !== slug)
      : [...current.bookmarkedSlugs, slug],
  };
  writeLocalLearningState(next);
  return next;
}

export function toggleBookmarkedQuestion(questionId: string): LocalLearningState {
  const current = readLocalLearningState();
  const exists = current.bookmarkedQuestionIds.includes(questionId);
  const next: LocalLearningState = {
    ...current,
    bookmarkedQuestionIds: exists
      ? current.bookmarkedQuestionIds.filter((id) => id !== questionId)
      : [...current.bookmarkedQuestionIds, questionId],
  };
  writeLocalLearningState(next);
  return next;
}

export function markConceptVisited(slug: string): LocalLearningState {
  const current = readLocalLearningState();
  if (current.lastVisitedSlug === slug) return current;
  const next: LocalLearningState = {
    ...current,
    lastVisitedSlug: slug,
    lastVisitedAt: new Date().toISOString(),
  };
  writeLocalLearningState(next);
  return next;
}
