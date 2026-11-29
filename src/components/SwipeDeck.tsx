'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError, MATCHES_CHANGED_EVENT, api } from '@/lib/api-client';
import type { Match, PublicProfile, SwipeAction } from '@/lib/types';
import { CloseIcon, HeartIcon } from './Icons';
import { MatchModal } from './MatchModal';
import { SwipeCard } from './SwipeCard';

const PAGE_SIZE = 10;
/** Fetch the next page when this few cards are left. */
const REFILL_AT = 3;
const VISIBLE_CARDS = 3;
const IS_DEV = process.env.NODE_ENV !== 'production';

type Status = 'loading' | 'ready' | 'error';

export function SwipeDeck() {
  const [queue, setQueue] = useState<PublicProfile[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [hasMore, setHasMore] = useState(false);
  const [exiting, setExiting] = useState<{ id: string; action: SwipeAction } | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [loadKey, setLoadKey] = useState(0);

  const deckRef = useRef<HTMLDivElement>(null);
  /** Swiped in this session, so a stale page never brings a card back. */
  const swipedIds = useRef(new Set<string>());
  /** Cards whose save failed while they were still flying out. */
  const failedIds = useRef(new Set<string>());
  const exitingId = useRef<string | null>(null);
  const fetchingMore = useRef(false);

  // First page (and again after a retry or a demo reset).
  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    api
      .getFeed(PAGE_SIZE)
      .then((feed) => {
        if (cancelled) return;
        setQueue(feed.profiles);
        setHasMore(feed.hasMore);
        setStatus('ready');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
    };
  }, [loadKey]);

  // Top up the deck before it runs out.
  useEffect(() => {
    if (status !== 'ready' || !hasMore || queue.length > REFILL_AT || fetchingMore.current) return;
    fetchingMore.current = true;
    api
      .getFeed(PAGE_SIZE)
      .then((feed) => {
        setQueue((current) => {
          const present = new Set(current.map((p) => p.id));
          const fresh = feed.profiles.filter((p) => !present.has(p.id) && !swipedIds.current.has(p.id));
          return [...current, ...fresh];
        });
        setHasMore(feed.hasMore);
      })
      .catch(() => {
        /* The next swipe will try again. */
      })
      .finally(() => {
        fetchingMore.current = false;
      });
  }, [status, hasMore, queue.length]);

  // Error notices clear themselves.
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const top = queue[0];

  const swipe = useCallback(
    (action: SwipeAction) => {
      if (!top || exiting || match) return;
      const profile = top;
      swipedIds.current.add(profile.id);
      exitingId.current = profile.id;
      setExiting({ id: profile.id, action });
      setNotice(null);
      setAnnouncement(action === 'like' ? `You liked ${profile.name}.` : `You passed on ${profile.name}.`);

      // Save while the card animates. The UI moves on straight away and rolls
      // back only if the save fails.
      api
        .swipe(profile.id, action)
        .then((result) => {
          if (result.matched) {
            setMatch(result.match);
            window.dispatchEvent(new Event(MATCHES_CHANGED_EVENT));
          }
        })
        .catch((err: unknown) => {
          // 409: this swipe already exists (say, from another tab), so the card stays gone.
          if (err instanceof ApiClientError && err.status === 409) return;
          swipedIds.current.delete(profile.id);
          if (exitingId.current === profile.id) {
            failedIds.current.add(profile.id);
          } else {
            setQueue((current) => (current.some((p) => p.id === profile.id) ? current : [profile, ...current]));
          }
          setNotice(`Your swipe on ${profile.name} wasn't saved. Check your connection and try again.`);
          setAnnouncement(`Your swipe on ${profile.name} wasn't saved.`);
        });
    },
    [top, exiting, match],
  );

  const handleExitDone = useCallback((profileId: string) => {
    const failed = failedIds.current.delete(profileId);
    exitingId.current = null;
    setExiting(null);
    deckRef.current?.style.setProperty('--p', '0');
    // On failure the card stays on top and springs back into place.
    if (!failed) setQueue((current) => current.filter((p) => p.id !== profileId));
  }, []);

  const handleDragProgress = useCallback((progress: number) => {
    deckRef.current?.style.setProperty('--p', progress.toFixed(3));
  }, []);

  // Arrow keys on desktop.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        swipe('like');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        swipe('pass');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [swipe]);

  async function resetDemo() {
    await api.resetDemo().catch(() => {});
    swipedIds.current.clear();
    failedIds.current.clear();
    setQueue([]);
    setLoadKey((k) => k + 1);
    window.dispatchEvent(new Event(MATCHES_CHANGED_EVENT));
  }

  let body: React.ReactNode;
  if (status === 'loading') {
    body = (
      <div className="deck__state" aria-busy="true">
        <div className="skeleton-card" />
      </div>
    );
  } else if (status === 'error') {
    body = (
      <div className="deck__state empty">
        <h1 className="empty__title">Discover couldn't load</h1>
        <p className="empty__text">Check your connection, then try again.</p>
        <button type="button" className="btn btn--primary" onClick={() => setLoadKey((k) => k + 1)}>
          Try again
        </button>
      </div>
    );
  } else if (!top) {
    body = (
      <div className="deck__state empty">
        <div className="empty__art" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <h1 className="empty__title">You've seen everyone for now</h1>
        <p className="empty__text">New people show up here as they join. Anyone you liked can only see it if they like you too.</p>
        <Link href="/discover/matches" className="btn btn--primary">
          See your matches
        </Link>
        {IS_DEV ? (
          <button type="button" className="btn btn--ghost" onClick={resetDemo}>
            Reset demo data
          </button>
        ) : null}
      </div>
    );
  } else {
    body = (
      <>
        <div className="deck" ref={deckRef}>
          {/* Rendered in queue order and stacked with z-index, so DOM nodes never
              move and in-flight transitions are never interrupted. */}
          {queue.slice(0, VISIBLE_CARDS).map((profile, index) => (
            <SwipeCard
              key={profile.id}
              profile={profile}
              depth={index}
              exit={exiting?.id === profile.id ? exiting.action : null}
              onDecision={swipe}
              onExitDone={handleExitDone}
              onDragProgress={handleDragProgress}
            />
          ))}
        </div>
        <div className="actions">
          <button
            type="button"
            className="action action--pass"
            onClick={() => swipe('pass')}
            aria-label={`Pass on ${top.name}`}
          >
            <CloseIcon size={30} />
          </button>
          <button
            type="button"
            className="action action--like"
            onClick={() => swipe('like')}
            aria-label={`Like ${top.name}`}
          >
            <HeartIcon size={30} filled />
          </button>
        </div>
        <p className="deck__hint">Drag the card, or press ← to pass and → to like</p>
      </>
    );
  }

  return (
    <section className="discover" aria-label="Discover people">
      {body}
      {notice ? (
        <p className="notice" role="alert">
          {notice}
        </p>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {match ? <MatchModal match={match} onClose={() => setMatch(null)} /> : null}
    </section>
  );
}
