import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { DiscoverService } from '../src/server/discover-service';
import { HttpError } from '../src/server/errors';
import { CURRENT_USER_ID, LIKED_CURRENT_USER, PASSED_ON_CURRENT_USER, SEED_PROFILES, createSeedDatabase } from '../src/server/seed';
import { JsonFileStore } from '../src/server/store';
import { PUBLIC_PROFILE_KEYS, setup, tinyDatabase } from './helpers';

const ME = CURRENT_USER_ID;

function assertHttpError(fn: () => unknown, status: number, code: string) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof HttpError, `expected HttpError, got ${String(err)}`);
    assert.equal(err.status, status);
    assert.equal(err.code, code);
    return true;
  });
}

describe('getFeed', () => {
  test('returns every other profile, never the viewer', (t) => {
    const { service } = setup(t);
    const feed = service.getFeed(ME, { limit: 50 });
    assert.equal(feed.profiles.length, SEED_PROFILES.length);
    assert.equal(feed.hasMore, false);
    assert.ok(!feed.profiles.some((p) => p.id === ME));
  });

  test('pages with limit and reports hasMore', (t) => {
    const { service } = setup(t);
    const first = service.getFeed(ME, { limit: 5 });
    assert.equal(first.profiles.length, 5);
    assert.equal(first.hasMore, true);
    assert.equal(service.getFeed(ME).profiles.length, 10, 'default limit is 10');
  });

  test('rejects out-of-range limits', (t) => {
    const { service } = setup(t);
    assertHttpError(() => service.getFeed(ME, { limit: 0 }), 400, 'invalid_limit');
    assertHttpError(() => service.getFeed(ME, { limit: 51 }), 400, 'invalid_limit');
    assertHttpError(() => service.getFeed(ME, { limit: 2.5 }), 400, 'invalid_limit');
  });

  test('never includes a profile once it has been swiped, liked or passed', (t) => {
    const { service } = setup(t);
    const [a, b] = service.getFeed(ME).profiles;
    service.swipe(ME, a.id, 'like');
    service.swipe(ME, b.id, 'pass');
    const ids = service.getFeed(ME, { limit: 50 }).profiles.map((p) => p.id);
    assert.ok(!ids.includes(a.id));
    assert.ok(!ids.includes(b.id));
    assert.equal(ids.length, SEED_PROFILES.length - 2);
  });

  test('order is stable between requests', (t) => {
    const { service } = setup(t);
    const ids = () => service.getFeed(ME, { limit: 50 }).profiles.map((p) => p.id);
    assert.deepEqual(ids(), ids());
  });

  test('swiping the head of the feed simply reveals the next profile', (t) => {
    const { service } = setup(t);
    const before = service.getFeed(ME, { limit: 50 }).profiles.map((p) => p.id);
    service.swipe(ME, before[0], 'pass');
    const after = service.getFeed(ME, { limit: 50 }).profiles.map((p) => p.id);
    assert.deepEqual(after, before.slice(1));
  });

  test('empty once everything is swiped', (t) => {
    const { service } = setup(t);
    for (const p of service.getFeed(ME, { limit: 50 }).profiles) service.swipe(ME, p.id, 'pass');
    assert.deepEqual(service.getFeed(ME), { profiles: [], hasMore: false });
  });

  test('unknown viewer is a 404', (t) => {
    const { service } = setup(t);
    assertHttpError(() => service.getFeed('ghost'), 404, 'user_not_found');
  });
});

describe('swipe and matching', () => {
  test('liking someone who already liked you creates a match', (t) => {
    const { service } = setup(t, tinyDatabase);
    const result = service.swipe(ME, 'liker', 'like');
    assert.equal(result.matched, true);
    assert.ok(result.matched);
    assert.equal(result.match.profile.id, 'liker');
    assert.equal(result.match.matchedAt, '2026-01-01T12:00:00.000Z');
    assert.deepEqual(service.getMatches(ME).map((m) => m.profile.id), ['liker']);
  });

  test('a one-sided like does not match', (t) => {
    const { service } = setup(t, tinyDatabase);
    assert.deepEqual(service.swipe(ME, 'stranger', 'like'), { matched: false });
    assert.deepEqual(service.getMatches(ME), []);
  });

  test('liking someone who passed on you does not match', (t) => {
    const { service } = setup(t, tinyDatabase);
    assert.deepEqual(service.swipe(ME, 'passer', 'like'), { matched: false });
    assert.deepEqual(service.getMatches(ME), []);
  });

  test('passing never matches, even on someone who liked you', (t) => {
    const { service } = setup(t, tinyDatabase);
    assert.deepEqual(service.swipe(ME, 'liker', 'pass'), { matched: false });
    assert.deepEqual(service.getMatches(ME), []);
  });

  test('a match becomes visible to both people', (t) => {
    const { service } = setup(t, tinyDatabase);
    service.swipe(ME, 'liker', 'like');
    assert.deepEqual(service.getMatches('liker').map((m) => m.profile.id), [ME]);
  });

  test('a match also forms when the other person likes second', (t) => {
    const { service } = setup(t, tinyDatabase);
    assert.deepEqual(service.swipe(ME, 'stranger', 'like'), { matched: false });
    const result = service.swipe('stranger', ME, 'like');
    assert.equal(result.matched, true);
    assert.deepEqual(service.getMatches(ME).map((m) => m.profile.id), ['stranger']);
  });

  test('swipes are final: a pass cannot be turned into a like (no probing)', (t) => {
    const { service } = setup(t, tinyDatabase);
    service.swipe(ME, 'liker', 'pass');
    assertHttpError(() => service.swipe(ME, 'liker', 'like'), 409, 'already_swiped');
    assert.deepEqual(service.getMatches(ME), []);
  });

  test('repeating the same swipe is idempotent and returns the original outcome', (t) => {
    const { service, store } = setup(t, tinyDatabase);
    const first = service.swipe(ME, 'liker', 'like');
    const again = service.swipe(ME, 'liker', 'like');
    assert.deepEqual(again, first);
    const db = store.read();
    assert.equal(db.swipes.filter((s) => s.fromId === ME && s.toId === 'liker').length, 1);
    assert.equal(db.matches.length, 1);
    assert.deepEqual(service.swipe(ME, 'stranger', 'pass'), service.swipe(ME, 'stranger', 'pass'));
  });

  test('rejects swiping on yourself and on unknown profiles', (t) => {
    const { service } = setup(t, tinyDatabase);
    assertHttpError(() => service.swipe(ME, ME, 'like'), 400, 'cannot_swipe_self');
    assertHttpError(() => service.swipe(ME, 'nobody', 'like'), 404, 'profile_not_found');
  });

  test('a failed swipe writes nothing', (t) => {
    const { service, store } = setup(t, tinyDatabase);
    const before = JSON.stringify(store.read());
    assert.throws(() => service.swipe(ME, 'nobody', 'like'));
    assert.equal(JSON.stringify(store.read()), before);
  });

  test('matches are listed newest first', (t) => {
    const db = tinyDatabase();
    db.swipes.push({ fromId: 'stranger', toId: 'me', action: 'like', createdAt: '2025-12-31T00:00:00.000Z' });
    const { service, tick } = setup(t, () => db);
    service.swipe(ME, 'liker', 'like');
    tick(60_000);
    service.swipe(ME, 'stranger', 'like');
    assert.deepEqual(service.getMatches(ME).map((m) => m.profile.id), ['stranger', 'liker']);
  });
});

describe('privacy: nobody learns who liked them unless it is mutual', () => {
  test('feed order is identical whether or not anyone has liked the viewer', (t) => {
    const withLikes = setup(t).service;
    const withoutLikes = setup(t, () => ({ ...createSeedDatabase(), swipes: [] })).service;
    const ids = (s: DiscoverService) => s.getFeed(ME, { limit: 50 }).profiles.map((p) => p.id);
    assert.deepEqual(ids(withLikes), ids(withoutLikes));
  });

  test('profiles that liked the viewer are indistinguishable in the feed', (t) => {
    const { service } = setup(t);
    const raw = JSON.stringify(service.getFeed(ME, { limit: 50 }));
    for (const p of service.getFeed(ME, { limit: 50 }).profiles) {
      assert.deepEqual(Object.keys(p).sort(), PUBLIC_PROFILE_KEYS);
    }
    assert.doesNotMatch(raw, /liked|likes|swipe|match/i);
  });

  test('every non-matching swipe returns the exact same response', (t) => {
    const { service } = setup(t, tinyDatabase);
    const responses = [
      service.swipe(ME, 'liker', 'pass'), // passed on someone who liked me
      service.swipe(ME, 'passer', 'like'), // liked someone who passed on me
      service.swipe(ME, 'stranger', 'like'), // liked someone who hasn't swiped
      service.swipe(ME, 'other', 'pass'),
    ];
    for (const r of responses) assert.deepEqual(r, { matched: false });
  });

  test('one-sided likes are never exposed through matches', (t) => {
    const { service } = setup(t);
    // Seeded profiles have liked "me", but "me" has not liked anyone back.
    assert.deepEqual(service.getMatches(ME), []);
  });

  test('a hand-edited match without mutual likes is not shown', (t) => {
    const db = tinyDatabase();
    db.matches.push({ id: 'forged', userIds: ['me', 'stranger'], createdAt: '2026-01-01T00:00:00.000Z' });
    const { service } = setup(t, () => db);
    assert.deepEqual(service.getMatches(ME), []);
  });

  test('matched profiles expose only public fields', (t) => {
    const { service } = setup(t, tinyDatabase);
    const result = service.swipe(ME, 'liker', 'like');
    assert.ok(result.matched);
    assert.deepEqual(Object.keys(result.match).sort(), ['id', 'matchedAt', 'profile']);
    assert.deepEqual(Object.keys(result.match.profile).sort(), PUBLIC_PROFILE_KEYS);
  });
});

describe('persistence', () => {
  test('swipes and matches survive a restart (new store on the same file)', (t) => {
    const { file, service } = setup(t, tinyDatabase);
    service.swipe(ME, 'liker', 'like');
    service.swipe(ME, 'stranger', 'pass');

    const restarted = new DiscoverService(new JsonFileStore(file, () => { throw new Error('should not reseed'); }));
    assert.deepEqual(restarted.getMatches(ME).map((m) => m.profile.id), ['liker']);
    const feedIds = restarted.getFeed(ME).profiles.map((p) => p.id);
    assert.ok(!feedIds.includes('liker') && !feedIds.includes('stranger'));
  });

  test('the seed demo produces matches with exactly the profiles that liked the user', (t) => {
    const { service } = setup(t);
    const results = new Map<string, boolean>();
    for (const p of service.getFeed(ME, { limit: 50 }).profiles) {
      results.set(p.id, service.swipe(ME, p.id, 'like').matched);
    }
    const matched = [...results].filter(([, m]) => m).map(([id]) => id).sort();
    assert.deepEqual(matched, [...LIKED_CURRENT_USER].sort());
    for (const id of PASSED_ON_CURRENT_USER) assert.equal(results.get(id), false);
    assert.equal(service.getMatches(ME).length, LIKED_CURRENT_USER.length);
  });
});
