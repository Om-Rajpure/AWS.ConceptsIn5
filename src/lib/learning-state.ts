'use client';

import * as React from 'react';

/**
 * Local browser persistence for concepts, revision mode, flashcards, notes, and streak activity
 * while Supabase Auth & DB are unconfigured (also serves as instant client fallback).
 */
export interface SavedNoteEntry {
  id: string;
  title: string;
  conceptSlug: string;
  category: string;
  note: string;
  updatedAt: string;
}

export interface LocalLearningState {
  completedSlugs: string[];
  revisionCompletedSlugs: string[];
  inProgressSlugs: string[];
  bookmarkedSlugs: string[];
  bookmarkedQuestionIds: string[];
  savedNotes: SavedNoteEntry[];
  flashcardKnownKeys: string[];
  flashcardReviewKeys: string[];
  activeDates: string[];
  dailyTarget: number;
  lastVisitedSlug: string | null;
  lastVisitedAt: string | null;
}

const STORAGE_KEY = 'conceptsin5_learning_state_v1';

const emptyState: LocalLearningState = {
  completedSlugs: [],
  revisionCompletedSlugs: [],
  inProgressSlugs: [],
  bookmarkedSlugs: [],
  bookmarkedQuestionIds: [],
  savedNotes: [],
  flashcardKnownKeys: [],
  flashcardReviewKeys: [],
  activeDates: [],
  dailyTarget: 1,
  lastVisitedSlug: null,
  lastVisitedAt: null,
};

let cachedRaw: string | null = null;
let cachedSnapshot: LocalLearningState = emptyState;
const listeners = new Set<() => void>();

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function withTodayActive(dates: string[]): string[] {
  const today = todayIsoDate();
  if (dates.includes(today)) return dates;
  return [...dates, today].slice(-90);
}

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
      revisionCompletedSlugs: Array.isArray(parsed.revisionCompletedSlugs)
        ? parsed.revisionCompletedSlugs
        : [],
      inProgressSlugs: Array.isArray(parsed.inProgressSlugs) ? parsed.inProgressSlugs : [],
      bookmarkedSlugs: Array.isArray(parsed.bookmarkedSlugs) ? parsed.bookmarkedSlugs : [],
      bookmarkedQuestionIds: Array.isArray(parsed.bookmarkedQuestionIds)
        ? parsed.bookmarkedQuestionIds
        : [],
      savedNotes: Array.isArray(parsed.savedNotes) ? parsed.savedNotes : [],
      flashcardKnownKeys: Array.isArray(parsed.flashcardKnownKeys)
        ? parsed.flashcardKnownKeys
        : [],
      flashcardReviewKeys: Array.isArray(parsed.flashcardReviewKeys)
        ? parsed.flashcardReviewKeys
        : [],
      activeDates: Array.isArray(parsed.activeDates) ? parsed.activeDates : [],
      dailyTarget: typeof parsed.dailyTarget === 'number' && parsed.dailyTarget >= 1 ? parsed.dailyTarget : 1,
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
      ? current.completedSlugs.filter((item) => item !== slug)
      : [...current.completedSlugs, slug],
    activeDates: withTodayActive(current.activeDates),
  };
  writeLocalLearningState(next);
  return next;
}

export function toggleRevisionCompletedConcept(slug: string): LocalLearningState {
  const current = readLocalLearningState();
  const exists = current.revisionCompletedSlugs.includes(slug);
  const next: LocalLearningState = {
    ...current,
    revisionCompletedSlugs: exists
      ? current.revisionCompletedSlugs.filter((item) => item !== slug)
      : [...current.revisionCompletedSlugs, slug],
    activeDates: withTodayActive(current.activeDates),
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
      ? current.bookmarkedSlugs.filter((item) => item !== slug)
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
      ? current.bookmarkedQuestionIds.filter((item) => item !== questionId)
      : [...current.bookmarkedQuestionIds, questionId],
  };
  writeLocalLearningState(next);
  return next;
}

export function saveRevisionNote(entry: Omit<SavedNoteEntry, 'id' | 'updatedAt'>): LocalLearningState {
  const current = readLocalLearningState();
  const existingIdx = current.savedNotes.findIndex(
    (n) => n.conceptSlug === entry.conceptSlug && n.title === entry.title,
  );
  const record: SavedNoteEntry = {
    ...entry,
    id:
      existingIdx >= 0
        ? current.savedNotes[existingIdx]!.id
        : `note-${entry.conceptSlug}-${Date.now()}`,
    updatedAt: new Date().toISOString(),
  };
  const updatedNotes =
    existingIdx >= 0
      ? current.savedNotes.map((n, i) => (i === existingIdx ? record : n))
      : [record, ...current.savedNotes];

  const next: LocalLearningState = {
    ...current,
    savedNotes: updatedNotes,
    activeDates: withTodayActive(current.activeDates),
  };
  writeLocalLearningState(next);
  return next;
}

export function removeSavedNote(noteId: string): LocalLearningState {
  const current = readLocalLearningState();
  const next: LocalLearningState = {
    ...current,
    savedNotes: current.savedNotes.filter((n) => n.id !== noteId),
  };
  writeLocalLearningState(next);
  return next;
}

export function setFlashcardStatus(key: string, status: 'known' | 'review'): LocalLearningState {
  const current = readLocalLearningState();
  const known = current.flashcardKnownKeys.filter((k) => k !== key);
  const review = current.flashcardReviewKeys.filter((k) => k !== key);
  if (status === 'known') known.push(key);
  else review.push(key);
  const next: LocalLearningState = {
    ...current,
    flashcardKnownKeys: known,
    flashcardReviewKeys: review,
    activeDates: withTodayActive(current.activeDates),
  };
  writeLocalLearningState(next);
  return next;
}

export function markConceptVisited(slug: string): LocalLearningState {
  const current = readLocalLearningState();
  const inProgressSlugs = current.inProgressSlugs.includes(slug)
    ? current.inProgressSlugs
    : [slug, ...current.inProgressSlugs];

  const next: LocalLearningState = {
    ...current,
    inProgressSlugs,
    activeDates: withTodayActive(current.activeDates),
    lastVisitedSlug: slug,
    lastVisitedAt: new Date().toISOString(),
  };
  writeLocalLearningState(next);
  return next;
}

export function computeStreakDays(activeDates: string[]): number {
  if (activeDates.length === 0) return 0;
  const set = new Set(activeDates);
  const today = new Date();
  let cursor = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  let streak = 0;

  while (set.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
  }
  return streak;
}
