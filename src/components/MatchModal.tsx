'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { Match } from '@/lib/types';
import { HeartIcon, LockIcon } from './Icons';
import { ProfilePhoto } from './ProfilePhoto';

interface Props {
  match: Match;
  onClose: () => void;
}

/** The "It's a match!" moment, shown only when a like turns out to be mutual. */
export function MatchModal({ match, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const { profile } = match;
  // Read through a ref so a parent re-render doesn't re-run the focus logic.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    primaryRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      // Keep focus inside the dialog.
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, []);

  return (
    <div className="match" role="dialog" aria-modal="true" aria-labelledby="match-title" aria-describedby="match-text" ref={dialogRef}>
      <div className="match__glow" aria-hidden="true" />
      <div className="match__body">
        <div className="match__portrait">
          <span className="match__ring" aria-hidden="true" />
          <span className="match__ring match__ring--late" aria-hidden="true" />
          <ProfilePhoto src={profile.photoUrl} name={profile.name} className="match__photo" eager />
          <span className="match__seal" aria-hidden="true">
            <HeartIcon size={26} filled />
          </span>
        </div>

        <h2 id="match-title" className="match__title">
          It&rsquo;s a match!
        </h2>
        <p id="match-text" className="match__text">
          You and {profile.name} liked each other.
        </p>
        <p className="match__private">
          <LockIcon size={16} />
          Only the two of you can see this.
        </p>

        <div className="match__actions">
          <button type="button" className="btn btn--light" ref={primaryRef} onClick={onClose}>
            Keep swiping
          </button>
          <Link href="/discover/matches" className="btn btn--outline-light" onClick={onClose}>
            See your matches
          </Link>
        </div>
      </div>
    </div>
  );
}
