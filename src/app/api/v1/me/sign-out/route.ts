import { createSupabaseServerClient } from '@/lib/supabase/server';
import { apiPrivateSuccess, createRequestId } from '@/lib/api/responses';
import { handleApiError, UnprocessableEntityError } from '@/lib/api/errors';

export async function POST() {
  const requestId = createRequestId();
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      throw new UnprocessableEntityError('Supabase environment is not configured.');
    }

    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }

    return apiPrivateSuccess({ signedOut: true }, 200, undefined, requestId);
  } catch (err) {
    return handleApiError(err, requestId);
  }
}
