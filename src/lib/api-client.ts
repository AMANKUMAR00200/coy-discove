import type { ApiErrorBody, FeedResponse, MatchesResponse, SwipeAction, SwipeResponse } from './types';

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiClientError(0, 'network_error', 'Could not reach the server');
  }
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const error = (body as Partial<ApiErrorBody> | null)?.error;
    throw new ApiClientError(res.status, error?.code ?? 'unknown_error', error?.message ?? res.statusText);
  }
  return body as T;
}

export const api = {
  getFeed: (limit = 10) => request<FeedResponse>(`/api/feed?limit=${limit}`),
  swipe: (profileId: string, action: SwipeAction) =>
    request<SwipeResponse>('/api/swipe', { method: 'POST', body: JSON.stringify({ profileId, action }) }),
  getMatches: () => request<MatchesResponse>('/api/matches'),
  resetDemo: () => request<{ ok: true }>('/api/dev/reset', { method: 'POST' }),
};

/** Fired on window when the match list changes, so the Matches badge can refresh. */
export const MATCHES_CHANGED_EVENT = 'coy:matches-changed';
