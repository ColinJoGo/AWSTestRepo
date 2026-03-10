'use strict';

/**
 * Unit tests for the THEMES data structure.
 *
 * WHY THIS MATTERS
 * ----------------
 * THEMES is the single source of truth for theme names, modes, background
 * colours, and emoji.  Mistakes here (wrong bg channel range, missing mode
 * key, duplicate name) break the UI silently.  These tests act as a schema
 * contract so future themes are added consistently.
 *
 * COVERAGE GAPS ADDRESSED
 * -----------------------
 * • Every theme has the required keys.
 * • bg arrays are valid 3-channel RGB (values 0-255, integer-ish).
 * • No two themes share the same name or mode string.
 * • mode values are strings from the known set (or null for Original).
 * • emoji arrays contain only non-empty strings.
 */

const { THEMES } = require('../src/animation');

const KNOWN_MODES = new Set([
  null, 'botanical', 'ocean', 'fire', 'ink',
  'cosmic', 'forest', 'watercolor', 'dna',
]);

describe('THEMES – structure', () => {
  test('contains exactly 9 themes', () => {
    expect(THEMES).toHaveLength(9);
  });

  test.each(THEMES.map((th, i) => [i, th]))('theme[%i] (%s) has required keys', (i, theme) => {
    expect(theme).toHaveProperty('name');
    expect(theme).toHaveProperty('mode');
    expect(theme).toHaveProperty('bg');
    expect(theme).toHaveProperty('emoji');
  });
});

describe('THEMES – bg colour validity', () => {
  test.each(THEMES.map((th, i) => [i, th]))('theme[%i] bg is a 3-element array in [0, 255]', (i, theme) => {
    expect(Array.isArray(theme.bg)).toBe(true);
    expect(theme.bg).toHaveLength(3);
    theme.bg.forEach((ch) => {
      expect(ch).toBeGreaterThanOrEqual(0);
      expect(ch).toBeLessThanOrEqual(255);
    });
  });
});

describe('THEMES – uniqueness', () => {
  test('all theme names are unique', () => {
    const names = THEMES.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  test('all non-null mode values are unique', () => {
    const modes = THEMES.map((t) => t.mode).filter(Boolean);
    expect(new Set(modes).size).toBe(modes.length);
  });
});

describe('THEMES – mode values', () => {
  test.each(THEMES.map((th, i) => [i, th]))('theme[%i] mode is from the known set', (i, theme) => {
    expect(KNOWN_MODES.has(theme.mode)).toBe(true);
  });

  test('first theme (Original) has mode=null', () => {
    expect(THEMES[0].mode).toBeNull();
  });
});

describe('THEMES – emoji arrays', () => {
  test.each(THEMES.map((th, i) => [i, th]))('theme[%i] emoji is an array of strings', (i, theme) => {
    expect(Array.isArray(theme.emoji)).toBe(true);
    theme.emoji.forEach((em) => {
      expect(typeof em).toBe('string');
      expect(em.length).toBeGreaterThan(0);
    });
  });

  test('Original theme has no emoji', () => {
    expect(THEMES[0].emoji).toHaveLength(0);
  });

  test('all other themes have at least one emoji', () => {
    THEMES.slice(1).forEach((theme) => {
      expect(theme.emoji.length).toBeGreaterThan(0);
    });
  });
});
