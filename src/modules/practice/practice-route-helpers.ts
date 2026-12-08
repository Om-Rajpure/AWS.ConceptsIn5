import { type NextRequest, NextResponse } from 'next/server';
import {
  PREVIEW_PRACTICE_COOKIE,
  resolvePracticeActor,
  type PracticeActor,
} from './practice.service';

export async function resolveActorForPracticeRequest(request: NextRequest): Promise<{
  actor: PracticeActor;
  attachCookie: (response: NextResponse) => NextResponse;
}> {
  const existingCookie = request.cookies.get(PREVIEW_PRACTICE_COOKIE)?.value;
  const actor = await resolvePracticeActor(existingCookie);
  const shouldSetCookie = actor.mode === 'server_preview' && !existingCookie;

  return {
    actor,
    attachCookie(response: NextResponse) {
      if (shouldSetCookie) {
        response.cookies.set(PREVIEW_PRACTICE_COOKIE, actor.ownerId, {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          secure: process.env.NODE_ENV === 'production',
          maxAge: 60 * 60 * 24 * 7,
        });
      }
      return response;
    },
  };
}
