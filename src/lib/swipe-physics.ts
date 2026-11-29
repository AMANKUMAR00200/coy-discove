import type { SwipeAction } from './types';

/** How far to drag, as a share of card width, before a release counts as a swipe. */
export const DISTANCE_RATIO = 0.28;
/** Lower bound on that distance, so small screens don't get a hair trigger. */
export const MIN_DISTANCE_PX = 80;
/** A quick flick (px/ms) counts even when it is shorter than the distance threshold. */
export const FLICK_VELOCITY = 0.6;
/** ...as long as it moved at least this far. */
export const FLICK_MIN_DISTANCE_PX = 32;
const MAX_ROTATION_DEG = 18;

export function swipeThreshold(cardWidth: number): number {
  return Math.max(MIN_DISTANCE_PX, cardWidth * DISTANCE_RATIO);
}

/** What a release at horizontal offset `dx` and velocity `vx` means. */
export function decideSwipe(dx: number, vx: number, cardWidth: number): SwipeAction | null {
  const threshold = swipeThreshold(cardWidth);
  if (dx >= threshold || (vx >= FLICK_VELOCITY && dx >= FLICK_MIN_DISTANCE_PX)) return 'like';
  if (dx <= -threshold || (vx <= -FLICK_VELOCITY && dx <= -FLICK_MIN_DISTANCE_PX)) return 'pass';
  return null;
}

/** -1 (fully "pass") to 1 (fully "like"); drives the feedback overlays. */
export function dragProgress(dx: number, cardWidth: number): number {
  return clamp(dx / swipeThreshold(cardWidth), -1, 1);
}

/** Tilt in degrees, like a card held at the bottom and pulled sideways. */
export function dragRotation(dx: number, cardWidth: number): number {
  if (cardWidth <= 0) return 0;
  return clamp((dx / cardWidth) * MAX_ROTATION_DEG, -MAX_ROTATION_DEG, MAX_ROTATION_DEG);
}

/** Horizontal velocity in px/ms from recent pointer samples (newest last). */
export function releaseVelocity(samples: ReadonlyArray<{ x: number; t: number }>, windowMs = 100): number {
  if (samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  let first = samples[samples.length - 2];
  for (let i = samples.length - 2; i >= 0; i--) {
    if (last.t - samples[i].t > windowMs) break;
    first = samples[i];
  }
  const dt = last.t - first.t;
  return dt > 0 ? (last.x - first.x) / dt : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
