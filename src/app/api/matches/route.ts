import { getDiscoverService, getSessionUserId } from '@/server/container';
import { json, withErrorHandling } from '@/server/http';

export const dynamic = 'force-dynamic';

/** GET /api/matches: the user's mutual matches, newest first. */
export const GET = withErrorHandling((request) => {
  const userId = getSessionUserId(request);
  return json({ matches: getDiscoverService().getMatches(userId) });
});
