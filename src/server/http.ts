import type { ApiErrorBody, SwipeRequest } from '../lib/types';
import { SWIPE_ACTIONS } from '../lib/types';
import { HttpError, badRequest } from './errors';

type Handler = (request: Request) => Response | Promise<Response>;

const NO_STORE = { 'Cache-Control': 'no-store' };

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

function errorResponse(status: number, code: string, message: string): Response {
  const body: ApiErrorBody = { error: { code, message } };
  return json(body, status);
}

/** Turns thrown `HttpError`s into JSON responses and hides anything else behind a 500. */
export function withErrorHandling(handler: Handler): Handler {
  return async (request) => {
    try {
      return await handler(request);
    } catch (err) {
      if (err instanceof HttpError) {
        return errorResponse(err.status, err.code, err.message);
      }
      console.error('[api] unexpected error', err);
      return errorResponse(500, 'internal_error', 'Something went wrong');
    }
  };
}

export function parseLimit(url: URL): number | undefined {
  const raw = url.searchParams.get('limit');
  if (raw === null) return undefined;
  if (!/^\d+$/.test(raw)) {
    throw badRequest('invalid_limit', 'limit must be a positive integer');
  }
  return Number(raw);
}

const MAX_ID_LENGTH = 64;

export async function parseSwipeRequest(request: Request): Promise<SwipeRequest> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw badRequest('invalid_json', 'Request body must be valid JSON');
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw badRequest('invalid_body', 'Request body must be a JSON object');
  }

  const { profileId, action } = body as Record<string, unknown>;
  if (typeof profileId !== 'string' || profileId.length === 0 || profileId.length > MAX_ID_LENGTH) {
    throw badRequest('invalid_profile_id', 'profileId must be a non-empty string');
  }
  if (typeof action !== 'string' || !(SWIPE_ACTIONS as readonly string[]).includes(action)) {
    throw badRequest('invalid_action', `action must be one of: ${SWIPE_ACTIONS.join(', ')}`);
  }
  return { profileId, action: action as SwipeRequest['action'] };
}
