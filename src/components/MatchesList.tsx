'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { timeAgo } from '@/lib/format';
import type { Match } from '@/lib/types';
import { ProfilePhoto } from './ProfilePhoto';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; matches: Match[] };

export function MatchesList() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .getMatches()
      .then(({ matches }) => !cancelled && setState({ status: 'ready', matches }))
      .catch(() => !cancelled && setState({ status: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (state.status === 'loading') {
    return (
      <div className="matches" aria-busy="true">
        <div className="skeleton-row" />
        <div className="skeleton-row" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="empty">
        <h1 className="empty__title">Matches couldn't load</h1>
        <p className="empty__text">Check your connection, then try again.</p>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            setState({ status: 'loading' });
            setAttempt((a) => a + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  if (state.matches.length === 0) {
    return (
      <div className="empty">
        <div className="empty__art" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <h1 className="empty__title">No matches yet</h1>
        <p className="empty__text">
          When someone you liked likes you back, they show up here. Until then, your likes stay private.
        </p>
        <Link href="/discover" className="btn btn--primary">
          Back to For you
        </Link>
      </div>
    );
  }

  return (
    <section className="matches" aria-labelledby="matches-title">
      <h1 id="matches-title" className="matches__title">
        Your matches
      </h1>
      <p className="matches__lede">People who liked you back. Nobody else appears here.</p>
      <ul className="matches__list">
        {state.matches.map((m) => (
          <li key={m.id} className="match-row">
            <ProfilePhoto src={m.profile.photoUrl} name={m.profile.name} className="match-row__photo" />
            <div className="match-row__text">
              <p className="match-row__name">
                {m.profile.name}, {m.profile.age}
              </p>
              <p className="match-row__meta">{m.profile.college ? `${m.profile.college}, ${m.profile.city}` : m.profile.city}</p>
            </div>
            <time className="match-row__time" dateTime={m.matchedAt}>
              {timeAgo(m.matchedAt)}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}
