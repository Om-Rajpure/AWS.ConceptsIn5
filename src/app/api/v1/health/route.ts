import { apiSuccess } from '@/lib/api/responses';
import { isSupabaseConfigured } from '@/lib/env';

export async function GET() {
  return apiSuccess({
    status: 'ok',
    service: 'conceptsin5-aws-learning-hub',
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
