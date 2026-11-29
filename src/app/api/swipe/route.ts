import { getDiscoverService, getSessionUserId } from '@/server/container';
import { json, parseSwipeRequest, withErrorHandling } from '@/server/http';

export const dynamic = 'force-dynamic';

/**
 * POST /api/swipe with body { profileId, action: "like" | "pass" }.
 * Returns { matched: false } or { matched: true, match }.
 */
export const POST = withErrorHandling(async (request) => {
  const userId = getSessionUserId(request);
  const { profileId, action } = await parseSwipeRequest(request);
  return json(getDiscoverService().swipe(userId, profileId, action));
});
