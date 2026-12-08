import { z } from 'zod';

export interface CursorPayload {
  createdAt: string;
  id: string;
}

const cursorSchema = z.object({
  createdAt: z.string().datetime({ offset: true }).or(z.string().min(10)),
  id: z.string().uuid(),
});

export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursor(cursor: string | null | undefined): CursorPayload | null {
  if (!cursor) return null;
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw);
    const result = cursorSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function clampPageSize(rawLimit: number | undefined, defaultLimit = 20, maxLimit = 100): number {
  if (!rawLimit || Number.isNaN(rawLimit)) return defaultLimit;
  return Math.max(1, Math.min(Math.floor(rawLimit), maxLimit));
}
