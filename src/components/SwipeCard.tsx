'use client';

import { useEffect, useRef } from 'react';
import type { PublicProfile, SwipeAction } from '@/lib/types';
import { decideSwipe, dragProgress, dragRotation, releaseVelocity } from '@/lib/swipe-physics';
import { CapIcon, CloseIcon, HeartIcon, PinIcon } from './Icons';
import { ProfilePhoto } from './ProfilePhoto';

export const EXIT_MS = 320;
const SETTLE_MS = 380;
const SETTLE_EASE = 'cubic-bezier(.2,1.3,.4,1)'; // a little overshoot, like a card springing back
const EXIT_EASE = 'cubic-bezier(.3,.6,.4,1)';

interface Props {
  profile: PublicProfile;
  /** 0 is the top (interactive) card; 1 and 2 peek out underneath. */
  depth: number;
  /** Set by the deck when this card should fly away: from a drag, a button or a key. */
  exit: SwipeAction | null;
  onDecision: (action: SwipeAction) => void;
  onExitDone: (profileId: string) => void;
  /** 0..1, how close the current drag is to counting as a swipe. */
  onDragProgress: (progress: number) => void;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  samples: { x: number; t: number }[];
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function SwipeCard({ profile, depth, exit, onDecision, onExitDone, onDragProgress }: Props) {
  const cardRef = useRef<HTMLElement>(null);
  const drag = useRef<DragState | null>(null);
  const offset = useRef({ x: 0, y: 0 });
  const hasExited = useRef(false);
  const callbacks = useRef({ onExitDone, onDragProgress });
  useEffect(() => {
    callbacks.current = { onExitDone, onDragProgress };
  });

  const isTop = depth === 0;

  /** Positions the card directly on the DOM: one style write per pointer move, no re-render. */
  function place(x: number, y: number, transition: string) {
    const el = cardRef.current;
    if (!el) return;
    const width = el.offsetWidth;
    el.style.transition = transition;
    el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${dragRotation(x, width)}deg)`;
    const p = dragProgress(x, width);
    el.style.setProperty('--like', String(Math.max(0, p)));
    el.style.setProperty('--pass', String(Math.max(0, -p)));
    callbacks.current.onDragProgress(Math.abs(p));
  }

  function settle() {
    offset.current = { x: 0, y: 0 };
    place(0, 0, prefersReducedMotion() ? 'none' : `transform ${SETTLE_MS}ms ${SETTLE_EASE}`);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLElement>) {
    if (!isTop || exit || drag.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX - offset.current.x,
      startY: e.clientY - offset.current.y / 0.35,
      samples: [{ x: offset.current.x, t: e.timeStamp }],
    };
    e.currentTarget.classList.add('is-dragging');
  }

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const x = e.clientX - d.startX;
    // Vertical movement is damped so the card mostly travels sideways.
    const y = (e.clientY - d.startY) * 0.35;
    offset.current = { x, y };
    d.samples.push({ x, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    place(x, y, 'none');
  }

  function endDrag(e: React.PointerEvent<HTMLElement>, cancelled: boolean) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    e.currentTarget.classList.remove('is-dragging');
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);

    const width = cardRef.current?.offsetWidth ?? 1;
    const decision = cancelled ? null : decideSwipe(offset.current.x, releaseVelocity(d.samples), width);
    if (decision) onDecision(decision);
    else settle();
  }

  // Fly out when the deck says so, from wherever the card is now.
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    if (!exit) {
      // The swipe was rolled back (the save failed), so bring the card home.
      if (hasExited.current) {
        hasExited.current = false;
        settle();
      }
      return;
    }

    hasExited.current = true;
    const dir = exit === 'like' ? 1 : -1;
    const x = dir * (window.innerWidth / 2 + el.offsetWidth * 1.2);
    const y = offset.current.y + 40;
    el.style.setProperty('--like', exit === 'like' ? '1' : '0');
    el.style.setProperty('--pass', exit === 'pass' ? '1' : '0');
    callbacks.current.onDragProgress(1);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      callbacks.current.onExitDone(profile.id);
    };

    if (prefersReducedMotion()) {
      el.style.transition = 'opacity 120ms linear';
      el.style.opacity = '0';
      const t = window.setTimeout(finish, 140);
      return () => window.clearTimeout(t);
    }

    el.style.transition = `transform ${EXIT_MS}ms ${EXIT_EASE}`;
    el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${dir * 26}deg)`;
    const onEnd = (ev: TransitionEvent) => {
      if (ev.target === el && ev.propertyName === 'transform') finish();
    };
    el.addEventListener('transitionend', onEnd);
    const fallback = window.setTimeout(finish, EXIT_MS + 150);
    return () => {
      el.removeEventListener('transitionend', onEnd);
      window.clearTimeout(fallback);
    };
    // Only a change of `exit` should start or undo the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exit]);

  return (
    <article
      ref={cardRef}
      className={`card card--depth-${Math.min(depth, 2)}`}
      aria-hidden={isTop ? undefined : true}
      aria-label={isTop ? `${profile.name}, ${profile.age}` : undefined}
      data-profile-id={profile.id}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => endDrag(e, false)}
      onPointerCancel={(e) => endDrag(e, true)}
      onLostPointerCapture={(e) => endDrag(e, false)}
    >
      <ProfilePhoto src={profile.photoUrl} name={profile.name} className="card__photo" eager={depth < 2} />
      <div className="card__wash" aria-hidden="true" />

      <div className="card__verdict card__verdict--like" aria-hidden="true">
        <HeartIcon filled size={20} /> Like
      </div>
      <div className="card__verdict card__verdict--pass" aria-hidden="true">
        <CloseIcon size={20} /> Pass
      </div>

      <div className="card__info">
        <h2 className="card__name">
          {profile.name}
          <span className="card__age">{profile.age}</span>
        </h2>
        <p className="card__meta">
          <PinIcon size={16} />
          {profile.city}
        </p>
        {profile.college ? (
          <p className="card__meta">
            <CapIcon size={16} />
            {profile.college}
          </p>
        ) : null}
        <p className="card__bio">{profile.bio}</p>
        <ul className="card__interests" aria-label="Interests">
          {profile.interests.map((interest) => (
            <li key={interest}>{interest}</li>
          ))}
        </ul>
      </div>
    </article>
  );
}
