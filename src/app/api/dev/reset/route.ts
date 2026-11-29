import { getStore } from '@/server/container';
import { json, withErrorHandling } from '@/server/http';
import { notFound } from '@/server/errors';

export const dynamic = 'force-dynamic';

/**
 * POST /api/dev/reset reseeds the demo data so the deck can be replayed.
 * It exists only in development; in a production build it returns 404.
 */
export const POST = withErrorHandling(() => {
  if (process.env.NODE_ENV === 'production') {
    throw notFound('not_found', 'Not found');
  }
  getStore().reset();
  return json({ ok: true });
});
