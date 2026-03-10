'use strict';

/**
 * Unit tests for particle physics helpers:
 *   • repulsionDelta()  – cursor-repulsion force
 *   • stepBackground()  – background colour interpolation
 *   • pulseParticle()   – per-frame size/alpha animation
 *   • wrapThemeIndex()  – safe modular theme navigation
 *
 * WHY THIS MATTERS
 * ----------------
 * These helpers run every animation frame.  Off-by-one errors in
 * wrapThemeIndex() cause crashes; wrong repulsion signs make particles
 * fly toward the cursor instead of away; a stepBackground() that
 * overshoots produces strobing colour flashes.
 */

const {
  repulsionDelta,
  stepBackground,
  pulseParticle,
  wrapThemeIndex,
  THEMES,
  REPEL_RADIUS,
  REPEL_FORCE,
} = require('../src/animation');

// ---------------------------------------------------------------------------
// wrapThemeIndex
// ---------------------------------------------------------------------------

describe('wrapThemeIndex', () => {
  const N = THEMES.length; // 9

  test('index 0 stays 0', () => expect(wrapThemeIndex(0)).toBe(0));
  test('index N wraps to 0', () => expect(wrapThemeIndex(N)).toBe(0));
  test('index N+1 wraps to 1', () => expect(wrapThemeIndex(N + 1)).toBe(1));
  test('index -1 wraps to N-1', () => expect(wrapThemeIndex(-1)).toBe(N - 1));
  test('index -(N) wraps to 0', () => expect(wrapThemeIndex(-N)).toBe(0));
  test('index -(N+1) wraps to N-1', () => expect(wrapThemeIndex(-(N + 1))).toBe(N - 1));
  test('always returns a value in [0, N)', () => {
    for (let i = -20; i <= 20; i++) {
      const result = wrapThemeIndex(i);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThan(N);
    }
  });
});

// ---------------------------------------------------------------------------
// stepBackground
// ---------------------------------------------------------------------------

describe('stepBackground', () => {
  test('moves current toward target by 4% each call', () => {
    const current = [0, 0, 0];
    const target  = [100, 100, 100];
    stepBackground(current, target);
    expect(current[0]).toBeCloseTo(4);
    expect(current[1]).toBeCloseTo(4);
    expect(current[2]).toBeCloseTo(4);
  });

  test('each call reduces the gap by (1 - alpha)', () => {
    const current = [0, 0, 0];
    const target  = [200, 0, 0];
    stepBackground(current, target, 0.1);
    expect(current[0]).toBeCloseTo(20);  // 0 + (200-0)*0.1
  });

  test('never overshoots the target', () => {
    const current = [99, 0, 0];
    const target  = [100, 0, 0];
    for (let i = 0; i < 100; i++) {
      stepBackground(current, target);
      expect(current[0]).toBeLessThanOrEqual(100);
    }
  });

  test('converges to target after many frames', () => {
    const current = [0, 10, 26];
    const target  = [26, 4, 0];
    for (let i = 0; i < 500; i++) stepBackground(current, target);
    expect(current[0]).toBeCloseTo(26, 0);
    expect(current[1]).toBeCloseTo(4, 0);
    expect(current[2]).toBeCloseTo(0, 0);
  });

  test('supports custom alpha', () => {
    const current = [0, 0, 0];
    stepBackground(current, [100, 100, 100], 0.5);
    expect(current[0]).toBeCloseTo(50);
  });
});

// ---------------------------------------------------------------------------
// pulseParticle
// ---------------------------------------------------------------------------

describe('pulseParticle', () => {
  const baseParticle = { size: 4, phase: 0 };

  test('returns size and alpha', () => {
    const result = pulseParticle(baseParticle, 0);
    expect(result).toHaveProperty('size');
    expect(result).toHaveProperty('alpha');
  });

  test('size oscillates around base*0.86 to base*1.0', () => {
    // sin range [-1,1]  →  size = base*(0.86 ± 0.14)
    for (let t = 0; t < 20; t += 0.1) {
      const { size } = pulseParticle(baseParticle, t);
      expect(size).toBeGreaterThanOrEqual(baseParticle.size * (0.86 - 0.14) - 0.001);
      expect(size).toBeLessThanOrEqual(baseParticle.size * (0.86 + 0.14) + 0.001);
    }
  });

  test('alpha stays in [0.56, 1.0]', () => {
    // 0.78 ± 0.22
    for (let t = 0; t < 20; t += 0.1) {
      const { alpha } = pulseParticle(baseParticle, t);
      expect(alpha).toBeGreaterThanOrEqual(0.56 - 0.001);
      expect(alpha).toBeLessThanOrEqual(1.00 + 0.001);
    }
  });

  test('phase shifts the oscillation start point', () => {
    const p1 = { size: 3, phase: 0 };
    const p2 = { size: 3, phase: Math.PI }; // opposite phase
    const r1 = pulseParticle(p1, 0);
    const r2 = pulseParticle(p2, 0);
    // Both should have different size values
    expect(r1.size).not.toBeCloseTo(r2.size, 3);
  });
});

// ---------------------------------------------------------------------------
// repulsionDelta
// ---------------------------------------------------------------------------

describe('repulsionDelta', () => {
  test('returns zero delta when cursor is far away', () => {
    const p      = { x: 0,   y: 0 };
    const cursor = { x: 500, y: 500 };
    const { dvx, dvy } = repulsionDelta(p, cursor);
    expect(dvx).toBe(0);
    expect(dvy).toBe(0);
  });

  test('returns non-zero delta when cursor is within radius', () => {
    const p      = { x: 50, y: 50 };
    const cursor = { x: 60, y: 50 };   // 10px apart — well inside 90px radius
    const { dvx, dvy } = repulsionDelta(p, cursor);
    expect(Math.abs(dvx) + Math.abs(dvy)).toBeGreaterThan(0);
  });

  test('pushes particle AWAY from cursor (sign check)', () => {
    // Particle is to the right of cursor → dvx should be positive
    const p      = { x: 100, y: 0 };
    const cursor = { x: 80,  y: 0 };
    const { dvx } = repulsionDelta(p, cursor);
    expect(dvx).toBeGreaterThan(0);

    // Particle is to the left of cursor → dvx should be negative
    const p2      = { x: 60, y: 0 };
    const { dvx: dvx2 } = repulsionDelta(p2, cursor);
    expect(dvx2).toBeLessThan(0);
  });

  test('force is zero exactly at the repulsion radius boundary', () => {
    const radius = 90;
    const p      = { x: radius, y: 0 };
    const cursor = { x: 0, y: 0 };
    // d == radius → (1 - d/radius) == 0 → force == 0
    const { dvx, dvy } = repulsionDelta(p, cursor, radius);
    expect(dvx).toBeCloseTo(0, 5);
    expect(dvy).toBeCloseTo(0, 5);
  });

  test('force increases as cursor gets closer', () => {
    const cursor = { x: 0, y: 0 };
    const far    = repulsionDelta({ x: 80, y: 0 }, cursor);
    const close  = repulsionDelta({ x: 20, y: 0 }, cursor);
    expect(close.dvx).toBeGreaterThan(far.dvx);
  });

  test('handles zero distance gracefully (d2 <= 1 guard)', () => {
    // Cursor exactly on particle — should return zero, not NaN
    const p      = { x: 0, y: 0 };
    const cursor = { x: 0, y: 0 };
    const { dvx, dvy } = repulsionDelta(p, cursor);
    expect(dvx).toBe(0);
    expect(dvy).toBe(0);
  });

  test('respects custom radius parameter', () => {
    const p      = { x: 30, y: 0 };
    const cursor = { x: 0,  y: 0 };
    // With radius=20 the particle is outside → no force
    const outside = repulsionDelta(p, cursor, 20);
    expect(outside.dvx).toBe(0);
    // With radius=50 the particle is inside → has force
    const inside = repulsionDelta(p, cursor, 50);
    expect(inside.dvx).toBeGreaterThan(0);
  });
});
