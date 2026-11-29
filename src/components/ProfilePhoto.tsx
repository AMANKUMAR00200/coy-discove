'use client';

import { useState } from 'react';
import { initialOf } from '@/lib/format';

const PLACEHOLDER_TONES = [
  ['#3B2A63', '#E8336E'],
  ['#261A3D', '#7C5CFF'],
  ['#5B2245', '#FF8FA3'],
  ['#1F3A5F', '#9A7BFF'],
  ['#47285E', '#F25F8B'],
];

function toneFor(seed: string): string[] {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PLACEHOLDER_TONES[hash % PLACEHOLDER_TONES.length];
}

interface Props {
  src: string;
  name: string;
  className?: string;
  /** Load straight away (the top card) rather than lazily. */
  eager?: boolean;
}

/** A profile photo that falls back to a monogram if the image can't load. */
export function ProfilePhoto({ src, name, className, eager = false }: Props) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    const [from, to] = toneFor(name);
    return (
      <div
        className={`photo-fallback ${className ?? ''}`}
        style={{ backgroundImage: `linear-gradient(150deg, ${from}, ${to})` }}
        role="img"
        aria-label={`${name}'s photo`}
      >
        <span>{initialOf(name)}</span>
      </div>
    );
  }

  return (
    // Plain <img>: placeholder photos come from an external host and need no optimisation.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`${name}'s photo`}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
