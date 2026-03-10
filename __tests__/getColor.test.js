'use strict';

/**
 * Unit tests for getColor()
 *
 * WHY THIS MATTERS
 * ----------------
 * getColor() is called once per particle per animation frame (~60 fps × N
 * particles).  A wrong colour string silently makes ctx.fillStyle a no-op
 * in most browsers, so visual regressions are invisible to code review.
 * These tests pin the output format for every theme and catch breakage
 * caused by copy-paste errors or refactoring.
 *
 * COVERAGE GAPS ADDRESSED
 * -----------------------
 * • All 9 theme modes, including null (Original).
 * • CSS format correctness (hsl() vs rgb()).
 * • Numeric value ranges (hue 0-360, lightness/saturation 0-100).
 * • ink mode cycles through the 5-entry palette correctly.
 * • dna mode alternates between two hue bases per particle parity.
 */

const { getColor, INK_PALETTE } = require('../src/animation');

// Helper: extract the first numeric argument from an hsl() string
function parseHsl(str) {
  const m = str.match(/^hsl\(([^,]+),([^,]+)%,([^)]+)%\)$/);
  if (!m) return null;
  return { h: parseFloat(m[1]), s: parseFloat(m[2]), l: parseFloat(m[3]) };
}

// Helper: extract rgb values
function parseRgb(str) {
  const m = str.match(/^rgb\((\d+),(\d+),(\d+)\)$/);
  if (!m) return null;
  return { r: parseInt(m[1]), g: parseInt(m[2]), b: parseInt(m[3]) };
}

describe('getColor – output format', () => {
  const modes = [
    'botanical', 'ocean', 'fire', 'cosmic', 'forest', 'watercolor', 'dna',
  ];

  test.each(modes)('mode=%s returns a valid hsl() string', (mode) => {
    const result = getColor(mode, 0, 0);
    expect(result).toMatch(/^hsl\(/);
    const parsed = parseHsl(result);
    expect(parsed).not.toBeNull();
    expect(parsed.h).toBeGreaterThanOrEqual(0);
    expect(parsed.h).toBeLessThanOrEqual(360);
    expect(parsed.s).toBeGreaterThanOrEqual(0);
    expect(parsed.s).toBeLessThanOrEqual(100);
    expect(parsed.l).toBeGreaterThanOrEqual(0);
    expect(parsed.l).toBeLessThanOrEqual(100);
  });

  test('mode=ink returns a valid rgb() string', () => {
    const result = getColor('ink', 0, 0);
    expect(result).toMatch(/^rgb\(/);
    const parsed = parseRgb(result);
    expect(parsed).not.toBeNull();
    expect(parsed.r).toBeLessThanOrEqual(255);
    expect(parsed.g).toBeLessThanOrEqual(255);
    expect(parsed.b).toBeLessThanOrEqual(255);
  });

  test('mode=null (Original) returns a valid rgb() string', () => {
    const result = getColor(null, 0, 0);
    expect(result).toMatch(/^rgb\(/);
    const parsed = parseRgb(result);
    expect(parsed).not.toBeNull();
  });
});

describe('getColor – ink palette cycling', () => {
  // The ink palette has 5 entries; idx should cycle modulo 5.
  test('cycles through all 5 palette entries', () => {
    const seen = new Set();
    for (let i = 0; i < INK_PALETTE.length; i++) {
      seen.add(getColor('ink', i, 0));
    }
    expect(seen.size).toBe(INK_PALETTE.length);
  });

  test('idx 5 wraps back to the same colour as idx 0', () => {
    expect(getColor('ink', 5, 0)).toBe(getColor('ink', 0, 0));
  });
});

describe('getColor – dna strand alternation', () => {
  test('even-index particle uses hue 174 base', () => {
    const result = getColor('dna', 0, 0);
    const parsed = parseHsl(result);
    expect(parsed.h).toBe(174);
  });

  test('odd-index particle uses hue 306 base', () => {
    const result = getColor('dna', 1, 0);
    const parsed = parseHsl(result);
    expect(parsed.h).toBe(306);
  });
});

describe('getColor – botanical hue range', () => {
  // Hue = 100 + sin(...)*50  →  range [50, 150]
  test('stays within expected hue range [50, 150]', () => {
    for (let t = 0; t < 10; t += 0.1) {
      for (let idx = 0; idx < 20; idx++) {
        const { h } = parseHsl(getColor('botanical', idx, t));
        expect(h).toBeGreaterThanOrEqual(50);
        expect(h).toBeLessThanOrEqual(150);
      }
    }
  });
});

describe('getColor – cosmic hue wraps within 0-360', () => {
  test('hue never exceeds 360', () => {
    for (let t = 0; t < 100; t += 1) {
      const { h } = parseHsl(getColor('cosmic', 100, t));
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(360);
    }
  });
});

describe('getColor – Original (default) brightness range', () => {
  // b = 200 + round(sin(...)*30)  →  range [170, 230]
  test('r channel is in range [170, 230]', () => {
    for (let t = 0; t < 10; t += 0.3) {
      const { r } = parseRgb(getColor(null, 0, t));
      expect(r).toBeGreaterThanOrEqual(170);
      expect(r).toBeLessThanOrEqual(230);
    }
  });

  test('r > g > b (slight warm-white tint)', () => {
    const { r, g, b } = parseRgb(getColor(null, 0, 0));
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
  });
});
