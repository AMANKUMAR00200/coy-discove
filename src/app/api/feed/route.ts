import { getDiscoverService, getSessionUserId } from '@/server/container';
import { json, parseLimit, withErrorHandling } from '@/server/http';

export const dynamic = 'force-dynamic';

/** GET /api/feed?limit=10: profiles the user has not swiped on yet. */
export const GET = withErrorHandling((request) => {
  const userId = getSessionUserId(request);
  const limit = parseLimit(new URL(request.url));
  return json(getDiscoverService().getFeed(userId, { limit }));
});
