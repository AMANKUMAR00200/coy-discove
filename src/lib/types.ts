/**
 * Types shared by the API routes and the UI. Everything here is safe to send
 * to the client: none of it can say who has liked the current user.
 */

export type SwipeAction = 'like' | 'pass';

export const SWIPE_ACTIONS: readonly SwipeAction[] = ['like', 'pass'];

/** The only profile shape that ever leaves the server. */
export interface PublicProfile {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  bio: string;
  city: string;
  college: string | null;
  interests: string[];
}

export interface FeedResponse {
  profiles: PublicProfile[];
  /** True when more unswiped profiles exist beyond this page. */
  hasMore: boolean;
}

export interface SwipeRequest {
  profileId: string;
  action: SwipeAction;
}

export interface Match {
  id: string;
  profile: PublicProfile;
  /** When the match was formed, meaning when the second like happened. */
  matchedAt: string;
}

/**
 * A pass, a one-sided like and a like on someone who passed all return
 * `{ matched: false }`, so the response tells the user nothing more.
 */
export type SwipeResponse = { matched: false } | { matched: true; match: Match };

export interface MatchesResponse {
  matches: Match[];
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}
