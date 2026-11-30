# Coy Discover

A swipe-based **Discover** tab for [Coy](https://getcoy.com), built as a standalone Next.js app. You see one profile at a time and swipe right to like or left to pass. A match happens only when both people like each other, and nobody ever learns who liked them unless it's mutual.

- **Frontend:** Next.js (App Router) and React 19, mobile first, with no UI libraries. Gestures and animations are hand-written with Pointer Events and CSS transforms.
- **Backend:** Next.js route handlers in TypeScript.
- **Data:** a JSON file (`data/db.json`), created from the seed on first run.
- **Tests:** 48 `node:test` tests covering the domain logic, HTTP routes, seed data, privacy rules and gesture maths.

## Run it

Requires **Node.js 22 or newer**.

```bash
npm install
npm run dev        # http://localhost:3000/discover
npm test           # 48 tests
npm run reset      # reseed the demo data (or use "Reset demo data" on the empty screen)
```

The app opens on **Home**, a blank placeholder for Coy's existing experience. **Discover** has two views: **For you** (the deck) and **Matches**.

### A 30-second demo
1. Open **Discover**. Drag the first card right, or press **→**.
2. Pass on the second card with the **✕** button, or **←**.
3. Like the third card (Neha). She has already liked you, so **It's a match!** appears.
4. Open **Matches** and reload the page: the match is still there, and swiped cards never return.
5. Swipe through the rest to reach the empty state.

Nine of the 32 seeded profiles have already liked you and three have passed on you (`LIKED_CURRENT_USER` and `PASSED_ON_CURRENT_USER` in `src/server/seed.ts`). Placeholder photos come from randomuser.me. If they can't load, the card shows a monogram instead.

### screenshots
<img width="739" height="1600" alt="cop3" src="https://github.com/user-attachments/assets/a7068cf6-7ec2-4fa9-8feb-8fa576aa97f9" />

<img width="739" height="1600" alt="image" src="https://github.com/user-attachments/assets/2a92dc08-11cd-40af-bb9c-fc99c7934df6" />

 <img width="739" height="1600" alt="image" src="https://github.com/user-attachments/assets/e90792d7-26ca-4304-b63d-ef80695b1cfe" />


## How it meets the brief

| Requirement | Where |
| --- | --- |
| 30+ mock profiles with name, age, photo, bio, city/college and interests | `src/server/seed.ts` (32 profiles, all 18+) |
| Some profiles have already liked the user | 9 seeded inbound likes, plus 3 inbound passes so a like can also fail to match |
| One card at a time, drag on mobile, buttons on desktop | `SwipeCard.tsx` (Pointer Events, so mouse, touch and pen all work), plus buttons and ← / → keys |
| Smooth animations and clear feedback | Drag tilt and a coloured rim with a **Like** or **Pass** badge that grows as you drag. Cards fly out, the next card rises, and a short drag springs back |
| A swiped profile never appears again | Excluded on the server (`getFeed`) and tracked on the client too, so a stale page can't bring one back |
| Clear empty state | "You've seen everyone for now", with a link to Matches |
| Match only when mutual, with an "It's a match!" screen | `DiscoverService.swipe`, `MatchModal.tsx` |
| Matches view | `/discover/matches` |
| Never reveal one-sided likes | See [Privacy](#privacy-the-core-promise) |
| `GET /feed`, `POST /swipe`, `GET /matches` | `src/app/api/*/route.ts`, also served at the bare paths through rewrites |
| Persists across reloads | Every write goes to `data/db.json` |

## API

All endpoints act as the single logged-in user (`getSessionUserId` in `src/server/container.ts`), return JSON, and send `Cache-Control: no-store`. They live under `/api`. `next.config.mjs` also rewrites `/feed`, `/swipe` and `/matches` to them, so the paths named in the brief work as written.

### `GET /api/feed?limit=10`

Profiles you haven't swiped on, in a stable order. `limit` is 1–50 (default 10).

```json
{
  "profiles": [
    { "id": "p31", "name": "Neha", "age": 24, "photoUrl": "https://…", "bio": "…", "city": "Bengaluru", "college": null, "interests": ["Kayaking", "Ceramics"] }
  ],
  "hasMore": true
}
```

### `POST /api/swipe`

```json
{ "profileId": "p31", "action": "like" }
```

Returns `{ "matched": false }`, or this when the like completed a match:

```json
{ "matched": true, "match": { "id": "…", "profile": { … }, "matchedAt": "2026-11-29T08:30:00.000Z" } }
```

Sending the same swipe again (a retry or double tap) returns the original answer and changes nothing. Trying to change a decision returns `409`, because swipes are final.

### `GET /api/matches`

```json
{ "matches": [{ "id": "…", "profile": { … }, "matchedAt": "…" }] }
```

Newest first.

### Errors

Errors look like `{ "error": { "code": "…", "message": "…" } }`.

| Status | Code |
| --- | --- |
| 400 | `invalid_json`, `invalid_body`, `invalid_profile_id`, `invalid_action`, `invalid_limit`, `cannot_swipe_self` |
| 404 | `profile_not_found` |
| 409 | `already_swiped` |
| 500 | `internal_error`, with details logged on the server and never sent to the client |

```bash
curl localhost:3000/feed?limit=2
curl -X POST localhost:3000/swipe -H 'Content-Type: application/json' -d '{"profileId":"p31","action":"like"}'
curl localhost:3000/matches
```

`POST /api/dev/reset` reseeds the data. It exists only in development and returns 404 in a production build.

## Privacy: the core promise

Coy promises that if your crush doesn't like you back, nobody ever knows. Discover keeps that promise. The obvious leak is an API field like `likedYou`; the subtler leaks are side channels. Each rule below is enforced in `DiscoverService` and covered by tests in `tests/discover-service.test.ts`.

1. **The feed doesn't depend on who liked you, in content or in order.** It's tempting to show people who liked you first, but then the top of anyone's deck would reveal their admirers. The feed is a stable per-user shuffle (an FNV-1a hash of viewer id and profile id), and incoming likes are never an input. A test runs the feed with and without seeded likes and checks the order is identical. I also confirmed that test fails if likers are boosted.
2. **Every swipe that doesn't match gets the same answer.** Passing on someone who liked you, liking someone who passed on you, and liking someone who hasn't seen you all return `{ "matched": false }`.
3. **Swipes are final.** This mirrors Coy's own rule that adding is final. If a pass could become a like, you could pass and re-like to probe. Changing a decision returns `409`. Repeating the same decision is idempotent, so network retries are safe.
4. **People who passed on you still appear in your feed.** Hiding them sounds kind, but in a small community (one college, one office) a friend's absence from your deck would itself tell you something.
5. **Profiles go out through an allowlist** (`toPublicProfile`), so a new internal field can't leak by accident. Tests check the exact key set of every profile the API returns.
6. **Matches are checked twice.** A match is created only at the moment of the second like, and `getMatches` re-checks that both likes exist. Even a hand-edited data file can't show a one-sided like.
7. **Matches carry only `matchedAt`.** They never say when the other person liked you or how long they waited.
8. **No counts.** Nothing reports how many people liked you. That echoes Coy's own rule against counts that could give someone away.

**Known limit, and my first next step:** with unlimited likes, someone could like everyone just to find out who already likes them. Coy's 3-slot limit exists partly to prevent this. A production Discover should cap likes per day (and rate-limit `POST /swipe`), so liking has to be a real choice.

## Architecture

```
src/
  app/
    layout.tsx              App shell: header, tab bar (Home | Discover)
    page.tsx                Home (blank placeholder)
    discover/
      layout.tsx            "For you" / "Matches" switcher with match count
      page.tsx              Swipe deck
      matches/page.tsx      Matches list
    api/
      feed/route.ts         GET  /api/feed
      swipe/route.ts        POST /api/swipe
      matches/route.ts      GET  /api/matches
      dev/reset/route.ts    POST /api/dev/reset (dev only)
  components/               SwipeDeck, SwipeCard, MatchModal, MatchesList, TabBar, ...
  lib/                      Shared types, API client, gesture maths, formatting
  server/
    discover-service.ts     All business rules (feed, swipe, matching, privacy)
    store.ts                Store interface + JSON file implementation
    seed.ts                 32 profiles + inbound likes/passes
    http.ts                 Request validation, error-to-response mapping
    container.ts            Wiring + session (single user)
tests/                      node:test suites
```

- **Thin routes, testable core.** Route handlers parse input, call `DiscoverService`, and serialise the result. The service holds every rule and knows nothing about HTTP. It also takes an injectable clock, which keeps tests deterministic.
- **Swipes are directed edges.** `{ fromId, toId, action, createdAt }`. Seeded "they liked you" data uses the same table, so the matching logic has no special cases. Matches are stored as sorted id pairs with the time they formed.
- **Storage.** `JsonFileStore` reads and writes synchronously, so inside one Node process each read-modify-write runs to completion before the next one starts: effectively a transaction. Writes go to a temp file that is renamed over the old one, so a crash can't leave half a file. A corrupt file raises a clear error rather than silently reseeding over your data. For real traffic, implement `Store` on Postgres or SQLite with a unique index on `(from_id, to_id)` and do the "insert swipe, then check for a reciprocal like" step in one transaction.
- **Optimistic UI.** A card leaves the moment you decide, and the save runs while it animates. If the save fails, the card comes back to the top with a message. That holds even when the failure arrives after the card has already gone. Gesture handling writes transforms straight to the DOM, so dragging never re-renders React.
- **Accessibility.** Buttons have labels ("Like Neha"), and each swipe is announced through a polite live region. The match dialog moves focus to "Keep swiping", traps focus and closes on Escape. Focus rings are visible and `prefers-reduced-motion` is respected.

## Tests

```bash
npm test
```

- **Domain:** feed exclusion and paging, stable order, matching in both directions, final and idempotent swipes, error cases, and that a failed swipe writes nothing.
- **Privacy:** feed order is identical with and without likes, non-match responses are identical, one-sided likes and forged matches never appear, and profiles carry only allowlisted fields.
- **Persistence:** a fresh store on the same file sees earlier swipes and matches.
- **HTTP:** status codes, validation, the no-store header, and the dev reset being hidden in production.
- **UI logic:** swipe thresholds, flick velocity, clamping, and relative times.

Beyond the automated tests, these flows were checked in Chromium at phone and desktop sizes: mouse drag, touch drag, snap-back, buttons, arrow keys, the match dialog's focus and Escape, persistence across reloads, paging through all 32 profiles with no repeats, the empty state, rollback after a failed save, a slow network and reduced motion.

## What I'd do next

- A daily like cap and rate limiting (see the known limit above).
- Real auth: only `getSessionUserId` changes.
- A database-backed `Store`, so the app can run on serverless hosts. Their filesystems are read-only, so the JSON file only works with a persistent disk.
- Gender and age preferences, and ranking by shared interests and distance, under the same rule that incoming likes are never an input.
- Unmatch, block and report.
# coy-discove
