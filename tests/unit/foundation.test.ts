import { describe, expect, it } from 'vitest';
import { getPublicEnv, isSupabaseConfigured } from '@/lib/env';
import { cn } from '@/lib/utils';

describe('Foundation utilities', () => {
  it('merges tailwind classes cleanly with cn()', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });

  it('provides safe default public env when Supabase is not configured yet', () => {
    const env = getPublicEnv();
    expect(env.NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3000');
    expect(typeof isSupabaseConfigured()).toBe('boolean');
  });
});
