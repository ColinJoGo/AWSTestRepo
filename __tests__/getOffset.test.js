'use strict';

/**
 * Unit tests for getOffset()
 *
 * WHY THIS MATTERS
 * ----------------
 * getOffset() controls how much each particle drifts from its home
 * position in every theme.  Bugs here produce subtle animation glitches
 * (e.g. particles flying off-screen, no movement, wrong direction) that
 * are hard to catch visually during code review.
 *
 * COVERAGE GAPS ADDRESSED
 * -----------------------
 * • Return type always has { dx, dy } (no missing keys).
 * • Amplitude bounds per theme so no particle drifts more than expected.
 * • null (Original) mode returns zero offset — particles sit still.
 * • dna mode produces opposite offsets for even/odd index (the two strands).
 * • fire mode always pushes particles upward (dy ≤ 0).
 */

const { getOffset } = require('../src/animation');

const DUMMY_PARTICLE = { ox: 400, oy: 300 };
const CANVAS_HEIGHT  = 600;

describe('getOffset – return shape', () => {
  const modes = [
    null, 'botanical', 'ocean', 'fire', 'ink',
    'cosmic', 'forest', 'watercolor', 'dna',
  ];

  test.each(modes)('mode=%s always returns { dx, dy }', (mode) => {
    const result = getOffset(DUMMY_PARTICLE, 0, mode, 0, CANVAS_HEIGHT);
    expect(result).toHaveProperty('dx');
    expect(result).toHaveProperty('dy');
    expect(typeof result.dx).toBe('number');
    expect(typeof result.dy).toBe('number');
  });
});

describe('getOffset – null (Original) mode', () => {
  test('returns zero offset so particles sit exactly on their home positions', () => {
    const { dx, dy } = getOffset(DUMMY_PARTICLE, 0, null, 42, CANVAS_HEIGHT);
    expect(dx).toBe(0);
    expect(dy).toBe(0);
  });
});

describe('getOffset – fire mode always rises (dy ≤ 0)', () => {
  // Fire particles should always drift upward; dy is always non-positive.
  test('dy is never positive across many time steps', () => {
    for (let t = 0; t < 20; t += 0.05) {
      const { dy } = getOffset(DUMMY_PARTICLE, 7, 'fire', t, CANVAS_HEIGHT);
      expect(dy).toBeLessThanOrEqual(0);
    }
  });
});

describe('getOffset – amplitude bounds', () => {
  const cases = [
    { mode: 'botanical',  maxAbs: 8  },
    { mode: 'ocean',      maxAbs: 11 },
    { mode: 'fire',       maxAbsDx: 6, maxAbsDy: 18 },
    { mode: 'ink',        maxAbs: 5  },
    { mode: 'cosmic',     maxAbs: 13 },
    { mode: 'forest',     maxAbsDx: 5, maxAbsDy: 10 },
    { mode: 'watercolor', maxAbs: 14 },
  ];

  test.each(cases)('mode=$mode: offsets stay within expected amplitude', ({ mode, maxAbs, maxAbsDx, maxAbsDy }) => {
    const dx_limit = maxAbsDx ?? maxAbs;
    const dy_limit = maxAbsDy ?? maxAbs;
    for (let t = 0; t < 10; t += 0.2) {
      for (let idx = 0; idx < 10; idx++) {
        const { dx, dy } = getOffset(DUMMY_PARTICLE, idx, mode, t, CANVAS_HEIGHT);
        expect(Math.abs(dx)).toBeLessThanOrEqual(dx_limit + 0.001);
        expect(Math.abs(dy)).toBeLessThanOrEqual(dy_limit + 0.001);
      }
    }
  });
});

describe('getOffset – dna mode strand separation', () => {
  // The two DNA strands should be out of phase with each other (dx values
  // should differ for even vs odd index at the same time step).
  test('even and odd indices produce different dx at t=1', () => {
    const even = getOffset(DUMMY_PARTICLE, 0, 'dna', 1, CANVAS_HEIGHT);
    const odd  = getOffset(DUMMY_PARTICLE, 1, 'dna', 1, CANVAS_HEIGHT);
    // They are π apart, so dx values should have opposite signs (or at least differ)
    expect(even.dx).not.toBeCloseTo(odd.dx, 1);
  });

  test('dna dx amplitude is ~26', () => {
    // cos() can reach ±1 so max |dx| == 26
    let maxSeen = 0;
    for (let t = 0; t < 20; t += 0.1) {
      const { dx } = getOffset(DUMMY_PARTICLE, 0, 'dna', t, CANVAS_HEIGHT);
      maxSeen = Math.max(maxSeen, Math.abs(dx));
    }
    expect(maxSeen).toBeGreaterThan(20);
    expect(maxSeen).toBeLessThanOrEqual(26);
  });
});

describe('getOffset – ocean mode uses particle origin for dy variation', () => {
  // dy depends on p.ox, so two particles at different horizontal origins
  // should produce different dy at the same time step.
  test('different p.ox values produce different dy', () => {
    const p1 = { ox: 0,   oy: 300 };
    const p2 = { ox: 400, oy: 300 };
    const r1 = getOffset(p1, 0, 'ocean', 2, CANVAS_HEIGHT);
    const r2 = getOffset(p2, 0, 'ocean', 2, CANVAS_HEIGHT);
    expect(r1.dy).not.toBeCloseTo(r2.dy, 3);
  });
});
