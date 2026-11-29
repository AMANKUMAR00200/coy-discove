import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { initialOf, timeAgo } from '../src/lib/format';
import { decideSwipe, dragProgress, dragRotation, releaseVelocity, swipeThreshold } from '../src/lib/swipe-physics';

describe('swipe physics', () => {
  const W = 360; // threshold = max(80, 0.28 * 360) = 100.8px

  test('threshold scales with card width but never drops below 80px', () => {
    assert.equal(swipeThreshold(200), 80);
    assert.ok(Math.abs(swipeThreshold(W) - 100.8) < 1e-9);
  });

  test('dragging past the threshold decides the swipe', () => {
    assert.equal(decideSwipe(120, 0, W), 'like');
    assert.equal(decideSwipe(-120, 0, W), 'pass');
  });

  test('short, slow drags snap back', () => {
    assert.equal(decideSwipe(60, 0.1, W), null);
    assert.equal(decideSwipe(-60, -0.1, W), null);
  });

  test('a quick flick counts even when short', () => {
    assert.equal(decideSwipe(40, 0.9, W), 'like');
    assert.equal(decideSwipe(-40, -0.9, W), 'pass');
  });

  test('a flick in the opposite direction to the drag does not count', () => {
    assert.equal(decideSwipe(40, -0.9, W), null);
    assert.equal(decideSwipe(10, 2, W), null, 'too small a movement to be deliberate');
  });

  test('progress and rotation are clamped', () => {
    assert.equal(dragProgress(1000, W), 1);
    assert.equal(dragProgress(-1000, W), -1);
    assert.equal(dragProgress(0, W), 0);
    assert.equal(dragRotation(10_000, W), 18);
    assert.equal(dragRotation(-10_000, W), -18);
    assert.equal(dragRotation(50, 0), 0);
  });

  test('release velocity uses only the last ~100ms of movement', () => {
    const samples = [
      { x: 0, t: 0 },
      { x: 10, t: 300 }, // slow start...
      { x: 30, t: 320 },
      { x: 90, t: 360 }, // ...fast finish
    ];
    assert.equal(releaseVelocity(samples), (90 - 10) / (360 - 300));
    assert.equal(releaseVelocity([{ x: 0, t: 0 }]), 0);
  });
});

describe('formatting', () => {
  const now = new Date('2026-03-12T12:00:00Z');
  test('timeAgo', () => {
    assert.equal(timeAgo('2026-03-12T11:59:30Z', now), 'just now');
    assert.equal(timeAgo('2026-03-12T11:55:00Z', now), '5 min ago');
    assert.equal(timeAgo('2026-03-12T09:00:00Z', now), '3 hr ago');
    assert.equal(timeAgo('2026-03-11T09:00:00Z', now), 'yesterday');
    assert.equal(timeAgo('2026-03-09T09:00:00Z', now), '3 days ago');
    assert.equal(timeAgo('2026-03-13T12:00:00Z', now), 'just now', 'clock skew never shows negative time');
  });

  test('initialOf', () => {
    assert.equal(initialOf('neha'), 'N');
    assert.equal(initialOf('  '), '?');
  });
});
