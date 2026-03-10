/**
 * animation.js
 *
 * Pure / side-effect-free functions extracted from index.html.
 * Keeping business logic separate from DOM wiring makes every
 * function here directly unit-testable without a browser.
 *
 * NOTE: This file is the *proposed* extraction target.  Currently the
 * identical code lives inline inside <script> in index.html.  A
 * follow-up refactor should import these functions from here and
 * remove the duplication.
 */

'use strict';

// ---------------------------------------------------------------------------
// Theme definitions
// ---------------------------------------------------------------------------

const THEMES = [
  { name: 'Original',         mode: null,        bg: [0,  0,  5],  emoji: [] },
  { name: 'Night Garden',     mode: 'botanical',  bg: [0,  26, 6],  emoji: ['🌸','🌻','🍃','🌿'] },
  { name: 'Ocean Drift',      mode: 'ocean',      bg: [0,  10, 26], emoji: ['🐠','🦑','🪧','🐟'] },
  { name: 'Fire & Sparks',    mode: 'fire',       bg: [26, 4,  0],  emoji: ['🔥','✨','⚡','💫'] },
  { name: 'Painted Ink',      mode: 'ink',        bg: [13, 10, 0],  emoji: ['🎨','🖌️','✏️'] },
  { name: 'Cosmic',           mode: 'cosmic',     bg: [5,  0,  26], emoji: ['🌌','🪐','☄️','⭐'] },
  { name: 'Forest Creatures', mode: 'forest',     bg: [0,  26, 0],  emoji: ['🦋','🐝','🐸','🐛'] },
  { name: 'Watercolor',       mode: 'watercolor', bg: [0,  10, 26], emoji: ['💧','❄️','🌊'] },
  { name: 'DNA Helix',        mode: 'dna',        bg: [0,  26, 20], emoji: ['🧬','⚪','🔵','💠'] },
];

const INK_PALETTE = [
  [232, 184, 75],
  [224,  92, 92],
  [ 92, 168, 224],
  [125, 224,  92],
  [224,  92, 180],
];

// ---------------------------------------------------------------------------
// Pure colour helper
// ---------------------------------------------------------------------------

/**
 * Returns a CSS colour string for a particle.
 *
 * @param {string|null} mode  - Theme mode identifier (e.g. 'fire', 'ocean').
 * @param {number}       idx  - Particle index (used to vary hue per particle).
 * @param {number}       t    - Elapsed time in seconds.
 * @returns {string} A valid CSS colour string.
 */
function getColor(mode, idx, t) {
  switch (mode) {
    case 'botanical':
      return `hsl(${100 + Math.sin(t * 0.4 + idx * 0.3) * 50},70%,58%)`;
    case 'ocean':
      return `hsl(${190 + Math.sin(t * 0.3 + idx * 0.2) * 25},80%,62%)`;
    case 'fire':
      return `hsl(${14 + Math.sin(t * 1.4 + idx * 0.4) * 22},100%,${56 + Math.sin(t * 2 + idx) * 8}%)`;
    case 'ink': {
      const rgb = INK_PALETTE[idx % INK_PALETTE.length];
      return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    }
    case 'cosmic':
      return `hsl(${(240 + idx * 6 + t * 14) % 360},88%,72%)`;
    case 'forest':
      return `hsl(${82 + Math.sin(t * 0.3 + idx * 0.4) * 40},65%,54%)`;
    case 'watercolor':
      return `hsl(${195 + Math.sin(t * 0.4 + idx * 0.3) * 55},75%,70%)`;
    case 'dna':
      return idx % 2 === 0
        ? `hsl(174,92%,${56 + Math.sin(t + idx * 0.2) * 8}%)`
        : `hsl(306,86%,${62 + Math.sin(t + idx * 0.15) * 8}%)`;
    default: {
      const b = 200 + Math.round(Math.sin(t * 0.5 + idx * 0.1) * 30);
      return `rgb(${b},${b - 4},${b - 16})`;
    }
  }
}

// ---------------------------------------------------------------------------
// Pure offset helper
// ---------------------------------------------------------------------------

/**
 * Computes per-particle positional offsets that create the illusion of the
 * particles moving in theme-specific patterns (swaying, orbiting, rising…).
 *
 * @param {{ ox: number, oy: number }} p   - Particle with its origin coords.
 * @param {number}                     idx - Particle index.
 * @param {string|null}                mode - Theme mode.
 * @param {number}                     t    - Elapsed time in seconds.
 * @param {number}                     canvasHeight - Height of the canvas.
 * @returns {{ dx: number, dy: number }}
 */
function getOffset(p, idx, mode, t, canvasHeight) {
  let dx = 0, dy = 0;
  switch (mode) {
    case 'botanical':
      dx = Math.sin(t * 0.3 + idx * 0.11) * 8;
      dy = Math.cos(t * 0.25 + idx * 0.09) * 8;
      break;
    case 'ocean':
      dx = Math.sin(t * 0.2 + idx * 0.05) * 11;
      dy = Math.sin(t * 0.5 + p.ox * 0.01) * 9;
      break;
    case 'fire':
      dx = Math.sin(t * 0.8 + idx * 0.2) * 6;
      dy = -Math.abs(Math.sin(t * 1.1 + idx * 0.13)) * 18;
      break;
    case 'ink':
      dx = Math.sin(t * 0.6 + idx * 0.08) * 5;
      dy = Math.cos(t * 0.4 + idx * 0.06) * 5;
      break;
    case 'cosmic': {
      const ang = t * 0.14 + idx * 0.08;
      dx = Math.cos(ang) * 13;
      dy = Math.sin(ang) * 13;
      break;
    }
    case 'forest':
      dy = Math.sin(t * 0.5 + idx * 0.07) * 10;
      dx = Math.sin(t * 0.3 + idx * 0.1) * 5;
      break;
    case 'watercolor':
      dx = Math.sin(t * 0.2 + idx * 0.06) * 14;
      dy = Math.cos(t * 0.18 + idx * 0.08) * 14;
      break;
    case 'dna': {
      const yn = p.oy / (canvasHeight || 1);
      const ang2 = yn * Math.PI * 5 + t * 0.55;
      const offv = (idx % 2) ? Math.PI : 0;
      dx = Math.cos(ang2 + offv) * 26;
      dy = Math.sin(ang2 + offv) * 10;
      break;
    }
    // null / 'Original' — no offset
  }
  return { dx, dy };
}

// ---------------------------------------------------------------------------
// Theme index wrapping
// ---------------------------------------------------------------------------

/**
 * Safely wraps a raw theme index so it always points to a valid entry in
 * THEMES, including negative values.
 *
 * @param {number} raw - Possibly out-of-range index.
 * @returns {number} A valid index in [0, THEMES.length).
 */
function wrapThemeIndex(raw) {
  return ((raw % THEMES.length) + THEMES.length) % THEMES.length;
}

// ---------------------------------------------------------------------------
// Background interpolation
// ---------------------------------------------------------------------------

/**
 * Linearly interpolates each channel of an RGB background colour toward its
 * target by a fixed fraction each frame (0.04).
 *
 * @param {number[]} current - [r, g, b] current values (mutated in-place).
 * @param {number[]} target  - [r, g, b] target values.
 * @param {number}   [alpha=0.04] - Interpolation factor per frame.
 */
function stepBackground(current, target, alpha = 0.04) {
  current[0] += (target[0] - current[0]) * alpha;
  current[1] += (target[1] - current[1]) * alpha;
  current[2] += (target[2] - current[2]) * alpha;
}

// ---------------------------------------------------------------------------
// Particle size / alpha pulse
// ---------------------------------------------------------------------------

/**
 * Computes the pulsed size and alpha for a particle at the current tick.
 *
 * @param {{ size: number, phase: number }} p - Particle.
 * @param {number} t - Elapsed time.
 * @returns {{ size: number, alpha: number }}
 */
function pulseParticle(p, t) {
  return {
    size:  p.size  * (0.86 + Math.sin(t * 1.0 + p.phase) * 0.14),
    alpha: 0.78 + Math.sin(t * 0.7 + p.phase) * 0.22,
  };
}

// ---------------------------------------------------------------------------
// Repulsion physics
// ---------------------------------------------------------------------------

const REPEL_RADIUS  = 90;   // px (desktop); 55 on mobile
const REPEL_FORCE   = 0.40;

/**
 * Applies cursor-repulsion velocity to a single particle.
 * Does NOT mutate the particle; returns the velocity delta.
 *
 * @param {{ x: number, y: number }} p    - Particle world position.
 * @param {{ x: number, y: number }} cursor - Cursor world position.
 * @param {number} [radius=REPEL_RADIUS]
 * @param {number} [force=REPEL_FORCE]
 * @returns {{ dvx: number, dvy: number }}
 */
function repulsionDelta(p, cursor, radius = REPEL_RADIUS, force = REPEL_FORCE) {
  const ddx = p.x - cursor.x;
  const ddy = p.y - cursor.y;
  const d2  = ddx * ddx + ddy * ddy;
  if (d2 < radius * radius && d2 > 1) {
    const d = Math.sqrt(d2);
    const f = (1 - d / radius) * force;
    return { dvx: (ddx / d) * f, dvy: (ddy / d) * f };
  }
  return { dvx: 0, dvy: 0 };
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

module.exports = {
  THEMES,
  INK_PALETTE,
  getColor,
  getOffset,
  wrapThemeIndex,
  stepBackground,
  pulseParticle,
  repulsionDelta,
  REPEL_RADIUS,
  REPEL_FORCE,
};
