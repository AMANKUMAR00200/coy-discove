import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CURRENT_USER_ID, LIKED_CURRENT_USER, PASSED_ON_CURRENT_USER, SEED_PROFILES, createSeedDatabase } from '../src/server/seed';

test('seeds at least 30 complete, unique, adult profiles', () => {
  assert.ok(SEED_PROFILES.length >= 30);
  const ids = new Set(SEED_PROFILES.map((p) => p.id));
  assert.equal(ids.size, SEED_PROFILES.length, 'ids are unique');
  assert.ok(!ids.has(CURRENT_USER_ID));
  for (const p of SEED_PROFILES) {
    assert.ok(p.age >= 18, `${p.name} must be an adult`);
    assert.ok(p.name && p.bio && p.city && p.photoUrl.startsWith('https://'), `${p.id} is complete`);
    assert.ok(p.interests.length >= 2, `${p.id} has interests`);
  }
});

test('some seeded profiles already like the current user, so demos can match', () => {
  const db = createSeedDatabase();
  const likers = db.swipes.filter((s) => s.toId === CURRENT_USER_ID && s.action === 'like').map((s) => s.fromId);
  assert.ok(likers.length >= 5);
  assert.deepEqual(likers.sort(), [...LIKED_CURRENT_USER].sort());
  const known = new Set(SEED_PROFILES.map((p) => p.id));
  for (const id of [...LIKED_CURRENT_USER, ...PASSED_ON_CURRENT_USER]) assert.ok(known.has(id));
  assert.ok(!LIKED_CURRENT_USER.some((id) => PASSED_ON_CURRENT_USER.includes(id)));
});

test('the seed starts with no swipes by the current user and no matches', () => {
  const db = createSeedDatabase();
  assert.equal(db.swipes.filter((s) => s.fromId === CURRENT_USER_ID).length, 0);
  assert.deepEqual(db.matches, []);
});

test('createSeedDatabase returns independent copies', () => {
  const a = createSeedDatabase();
  a.profiles[1].interests.push('mutated');
  assert.ok(!createSeedDatabase().profiles[1].interests.includes('mutated'));
});
