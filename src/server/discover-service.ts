import { randomUUID } from 'node:crypto';
import type { FeedResponse, Match, PublicProfile, SwipeAction, SwipeResponse } from '../lib/types';
import { badRequest, conflict, notFound } from './errors';
import type { Database, MatchRecord, Store, StoredProfile } from './store';

export const DEFAULT_FEED_LIMIT = 10;
export const MAX_FEED_LIMIT = 50;

/**
 * Discover's business rules. Every method takes the acting user's id, so
 * adding real authentication later only changes where that id comes from.
 *
 * The rule that shapes this class is the same one Coy promises: no one learns
 * who liked them unless the like is mutual. In practice:
 *  - Feed contents and order never depend on who liked the viewer.
 *  - A swipe's response is `{ matched: false }` unless it created a match, so a
 *    pass on someone who liked you looks exactly like any other swipe.
 *  - Swipes are final. A pass can't later become a like, so no one can probe
 *    by swiping again (Coy's "adding is final" rule).
 *  - Profiles are serialized through an allowlist, so internal fields can't
 *    leak by accident.
 */
export class DiscoverService {
  constructor(
    private readonly store: Store,
    private readonly now: () => Date = () => new Date(),
  ) {}

  getFeed(viewerId: string, options: { limit?: number } = {}): FeedResponse {
    const limit = options.limit ?? DEFAULT_FEED_LIMIT;
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_FEED_LIMIT) {
      throw badRequest('invalid_limit', `limit must be an integer between 1 and ${MAX_FEED_LIMIT}`);
    }

    const db = this.store.read();
    assertUserExists(db, viewerId);

    const swiped = new Set(db.swipes.filter((s) => s.fromId === viewerId).map((s) => s.toId));
    const candidates = db.profiles
      .filter((p) => p.id !== viewerId && !swiped.has(p.id))
      .sort((a, b) => compareForFeed(viewerId, a.id, b.id));

    return {
      profiles: candidates.slice(0, limit).map(toPublicProfile),
      hasMore: candidates.length > limit,
    };
  }

  swipe(viewerId: string, profileId: string, action: SwipeAction): SwipeResponse {
    if (profileId === viewerId) {
      throw badRequest('cannot_swipe_self', 'You cannot swipe on your own profile');
    }

    return this.store.update((db) => {
      assertUserExists(db, viewerId);
      const target = db.profiles.find((p) => p.id === profileId);
      if (!target) {
        throw notFound('profile_not_found', 'No profile exists with that id');
      }

      const previous = db.swipes.find((s) => s.fromId === viewerId && s.toId === profileId);
      if (previous) {
        if (previous.action !== action) {
          throw conflict('already_swiped', 'You have already swiped on this profile; swipes are final');
        }
        // Same swipe sent again (a retry or double tap): return the same
        // answer as the first time, and change nothing.
        const existing = findMatch(db, viewerId, profileId);
        return existing ? { matched: true, match: toMatch(existing, target) } : { matched: false };
      }

      const at = this.now().toISOString();
      db.swipes.push({ fromId: viewerId, toId: profileId, action, createdAt: at });

      if (action === 'pass' || !hasLiked(db, profileId, viewerId)) {
        return { matched: false };
      }

      const record: MatchRecord = {
        id: randomUUID(),
        userIds: sortedPair(viewerId, profileId),
        createdAt: at,
      };
      db.matches.push(record);
      return { matched: true, match: toMatch(record, target) };
    });
  }

  getMatches(viewerId: string): Match[] {
    const db = this.store.read();
    assertUserExists(db, viewerId);

    const matches: Match[] = [];
    for (const record of db.matches) {
      if (!record.userIds.includes(viewerId)) continue;
      const otherId = record.userIds[0] === viewerId ? record.userIds[1] : record.userIds[0];
      // Belt and braces: even if the data file were edited by hand, a match
      // is shown only when both likes really exist.
      if (!hasLiked(db, viewerId, otherId) || !hasLiked(db, otherId, viewerId)) continue;
      const profile = db.profiles.find((p) => p.id === otherId);
      if (profile) matches.push(toMatch(record, profile));
    }
    return matches.sort((a, b) => b.matchedAt.localeCompare(a.matchedAt));
  }
}

/** Copies only the fields that are safe to send to clients. */
export function toPublicProfile(p: StoredProfile): PublicProfile {
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    photoUrl: p.photoUrl,
    bio: p.bio,
    city: p.city,
    college: p.college,
    interests: [...p.interests],
  };
}

/**
 * Feed order: a shuffle that is stable for each viewer, driven only by the
 * viewer's id and the profile's id. Putting people who liked you first would
 * give them away to anyone who notices the pattern, so likes are never an
 * input here. A real ranker (distance, shared interests, activity) would
 * replace this hash and must keep the same rule.
 */
export function compareForFeed(viewerId: string, aId: string, bId: string): number {
  const diff = fnv1a(`${viewerId}:${aId}`) - fnv1a(`${viewerId}:${bId}`);
  return diff !== 0 ? diff : aId.localeCompare(bId);
}

function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function hasLiked(db: Database, fromId: string, toId: string): boolean {
  return db.swipes.some((s) => s.fromId === fromId && s.toId === toId && s.action === 'like');
}

function findMatch(db: Database, a: string, b: string): MatchRecord | undefined {
  const [x, y] = sortedPair(a, b);
  return db.matches.find((m) => m.userIds[0] === x && m.userIds[1] === y);
}

function sortedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

function toMatch(record: MatchRecord, other: StoredProfile): Match {
  return { id: record.id, profile: toPublicProfile(other), matchedAt: record.createdAt };
}

function assertUserExists(db: Database, userId: string): void {
  if (!db.profiles.some((p) => p.id === userId)) {
    throw notFound('user_not_found', 'The current user does not exist');
  }
}
