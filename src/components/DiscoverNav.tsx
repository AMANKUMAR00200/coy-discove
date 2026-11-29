'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MATCHES_CHANGED_EVENT, api } from '@/lib/api-client';

/** Switches between the swipe deck and the Matches list, with a match count. */
export function DiscoverNav() {
  const pathname = usePathname() ?? '';
  const [matchCount, setMatchCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      api
        .getMatches()
        .then(({ matches }) => !cancelled && setMatchCount(matches.length))
        .catch(() => {});
    };
    refresh();
    window.addEventListener(MATCHES_CHANGED_EVENT, refresh);
    return () => {
      cancelled = true;
      window.removeEventListener(MATCHES_CHANGED_EVENT, refresh);
    };
  }, []);

  const onMatches = pathname.startsWith('/discover/matches');
  return (
    <nav className="segmented" aria-label="Discover">
      <Link href="/discover" className="segmented__item" aria-current={onMatches ? undefined : 'page'}>
        For you
      </Link>
      <Link href="/discover/matches" className="segmented__item" aria-current={onMatches ? 'page' : undefined}>
        Matches
        {matchCount ? (
          <span className="segmented__count" aria-label={`${matchCount} matches`}>
            {matchCount}
          </span>
        ) : null}
      </Link>
    </nav>
  );
}
