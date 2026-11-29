import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { POST as resetRoute } from '../src/app/api/dev/reset/route';
import { GET as feedRoute } from '../src/app/api/feed/route';
import { GET as matchesRoute } from '../src/app/api/matches/route';
import { POST as swipeRoute } from '../src/app/api/swipe/route';
import type { FeedResponse, MatchesResponse, SwipeResponse } from '../src/lib/types';
import { LIKED_CURRENT_USER } from '../src/server/seed';
import { PUBLIC_PROFILE_KEYS, tempDataFile } from './helpers';

const BASE = 'http://localhost:3000';

const getFeed = (query = '') => feedRoute(new Request(`${BASE}/api/feed${query}`));
const getMatches = () => matchesRoute(new Request(`${BASE}/api/matches`));
const postSwipe = (body: unknown, raw = false) =>
  swipeRoute(
    new Request(`${BASE}/api/swipe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: raw ? (body as string) : JSON.stringify(body),
    }),
  );

describe('API routes', () => {
  beforeEach((t) => {
    process.env.COY_DATA_FILE = tempDataFile(t as unknown as { after: (fn: () => void) => void });
  });

  test('GET /feed returns a page of public profiles, uncached', async () => {
    const res = await getFeed('?limit=3');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const body = (await res.json()) as FeedResponse;
    assert.equal(body.profiles.length, 3);
    assert.equal(body.hasMore, true);
    for (const p of body.profiles) assert.deepEqual(Object.keys(p).sort(), PUBLIC_PROFILE_KEYS);
  });

  test('GET /feed validates limit', async () => {
    for (const q of ['?limit=abc', '?limit=-1', '?limit=0', '?limit=500']) {
      const res = await getFeed(q);
      assert.equal(res.status, 400, q);
      assert.equal(((await res.json()) as { error: { code: string } }).error.code, 'invalid_limit');
    }
  });

  test('POST /swipe like on a liker matches; GET /matches lists it; feed drops it', async () => {
    const likerId = LIKED_CURRENT_USER[0];
    const res = await postSwipe({ profileId: likerId, action: 'like' });
    assert.equal(res.status, 200);
    const body = (await res.json()) as SwipeResponse;
    assert.ok(body.matched);
    assert.equal(body.match.profile.id, likerId);

    const matches = (await (await getMatches()).json()) as MatchesResponse;
    assert.deepEqual(matches.matches.map((m) => m.profile.id), [likerId]);

    const feed = (await (await getFeed('?limit=50')).json()) as FeedResponse;
    assert.ok(!feed.profiles.some((p) => p.id === likerId));
  });

  test('POST /swipe pass returns matched:false', async () => {
    const res = await postSwipe({ profileId: LIKED_CURRENT_USER[0], action: 'pass' });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { matched: false });
  });

  test('POST /swipe validates the body', async () => {
    const cases: Array<[unknown, boolean, number, string]> = [
      ['{not json', true, 400, 'invalid_json'],
      [[1, 2], false, 400, 'invalid_body'],
      [{ action: 'like' }, false, 400, 'invalid_profile_id'],
      [{ profileId: '', action: 'like' }, false, 400, 'invalid_profile_id'],
      [{ profileId: 'p01', action: 'superlike' }, false, 400, 'invalid_action'],
      [{ profileId: 'me', action: 'like' }, false, 400, 'cannot_swipe_self'],
      [{ profileId: 'nope', action: 'like' }, false, 404, 'profile_not_found'],
    ];
    for (const [body, raw, status, code] of cases) {
      const res = await postSwipe(body, raw);
      assert.equal(res.status, status, JSON.stringify(body));
      assert.equal(((await res.json()) as { error: { code: string } }).error.code, code);
    }
  });

  test('POST /swipe changing a decision is a 409', async () => {
    await postSwipe({ profileId: 'p01', action: 'pass' });
    const res = await postSwipe({ profileId: 'p01', action: 'like' });
    assert.equal(res.status, 409);
    assert.equal(((await res.json()) as { error: { code: string } }).error.code, 'already_swiped');
  });

  test('state persists between requests (it is on disk, not in memory)', async () => {
    await postSwipe({ profileId: LIKED_CURRENT_USER[0], action: 'like' });
    await postSwipe({ profileId: 'p01', action: 'pass' });
    const feed = (await (await getFeed('?limit=50')).json()) as FeedResponse;
    assert.equal(feed.profiles.length, 30);
    assert.equal(((await (await getMatches()).json()) as MatchesResponse).matches.length, 1);
  });

  test('POST /dev/reset reseeds in development and is hidden in production', async () => {
    await postSwipe({ profileId: 'p01', action: 'pass' });
    const env = process.env as Record<string, string | undefined>;
    const original = env.NODE_ENV;
    try {
      env.NODE_ENV = 'production';
      assert.equal((await resetRoute(new Request(`${BASE}/api/dev/reset`, { method: 'POST' }))).status, 404);
      env.NODE_ENV = 'development';
      assert.equal((await resetRoute(new Request(`${BASE}/api/dev/reset`, { method: 'POST' }))).status, 200);
    } finally {
      env.NODE_ENV = original;
    }
    const feed = (await (await getFeed('?limit=50')).json()) as FeedResponse;
    assert.equal(feed.profiles.length, 32);
  });
});
