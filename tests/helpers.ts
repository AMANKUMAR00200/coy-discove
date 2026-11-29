import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DiscoverService } from '../src/server/discover-service';
import { createSeedDatabase } from '../src/server/seed';
import { JsonFileStore, type Database } from '../src/server/store';

/** A temp data file that is deleted after the test. */
export function tempDataFile(t: { after: (fn: () => void) => void }): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coy-discover-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, 'db.json');
}

export interface Fixture {
  file: string;
  store: JsonFileStore;
  service: DiscoverService;
  /** Advances the fake clock. */
  tick: (ms?: number) => void;
}

export function setup(
  t: { after: (fn: () => void) => void },
  initial: () => Database = () => createSeedDatabase(new Date('2026-01-01T00:00:00Z')),
): Fixture {
  const file = tempDataFile(t);
  const store = new JsonFileStore(file, initial);
  let now = new Date('2026-01-01T12:00:00Z').getTime();
  const service = new DiscoverService(store, () => new Date(now));
  return { file, store, service, tick: (ms = 1000) => (now += ms) };
}

/** A tiny database whose relationships are easy to read in a test. */
export function tinyDatabase(): Database {
  const profile = (id: string) => ({
    id,
    name: id.toUpperCase(),
    age: 21,
    photoUrl: `https://example.com/${id}.jpg`,
    bio: `bio of ${id}`,
    city: 'Pune',
    college: null,
    interests: ['Chai'],
  });
  return {
    version: 1,
    profiles: ['me', 'liker', 'passer', 'stranger', 'other'].map(profile),
    swipes: [
      { fromId: 'liker', toId: 'me', action: 'like', createdAt: '2025-12-31T00:00:00.000Z' },
      { fromId: 'passer', toId: 'me', action: 'pass', createdAt: '2025-12-31T00:00:00.000Z' },
      // Swipes between other people must never affect "me".
      { fromId: 'other', toId: 'stranger', action: 'like', createdAt: '2025-12-31T00:00:00.000Z' },
    ],
    matches: [],
  };
}

export const PUBLIC_PROFILE_KEYS = ['age', 'bio', 'city', 'college', 'id', 'interests', 'name', 'photoUrl'];
