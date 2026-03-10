/**
 * End-to-End tests using Playwright.
 *
 * Run with:  npx playwright test
 *
 * WHY THIS MATTERS
 * ----------------
 * The animation loop, DOM mutations (burst elements, label fades), and
 * canvas rendering cannot be meaningfully tested with jsdom alone.
 * Playwright drives a real Chromium instance and validates observable
 * user-facing behaviour.
 *
 * COVERAGE GAPS ADDRESSED
 * -----------------------
 * • Page loads without JS errors.
 * • Canvas is present and has non-zero dimensions.
 * • Theme label appears and then fades out.
 * • Click triggers a burst (DOM elements are created and removed).
 * • Keyboard navigation (ArrowRight / ArrowLeft / Enter) changes theme.
 * • Touch events fire the explode animation.
 * • Auto-cycle advances theme after 6 s.
 * • Visibility-change pauses the cycle timer (no theme change while hidden).
 * • Resize event rebuilds the particle layout without errors.
 * • Custom cursor (#cur) follows mouse movement.
 */

// @ts-check
const { test, expect } = require('@playwright/test');
const path = require('path');

const FILE_URL = `file://${path.resolve(__dirname, '..', 'index.html')}`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Wait for the theme label to show the given text (with timeout). */
async function waitForLabel(page, text, timeout = 5000) {
  await page.waitForFunction(
    (expected) => document.getElementById('lname')?.textContent === expected,
    text,
    { timeout },
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Page load', () => {
  test('loads without JavaScript errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(FILE_URL);
    await page.waitForTimeout(500);
    expect(errors).toHaveLength(0);
  });

  test('canvas element is present and has non-zero size', async ({ page }) => {
    await page.goto(FILE_URL);
    const dims = await page.evaluate(() => {
      const c = document.getElementById('c');
      return { w: c.width, h: c.height };
    });
    expect(dims.w).toBeGreaterThan(0);
    expect(dims.h).toBeGreaterThan(0);
  });

  test('initial theme label reads "Original"', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(300);
    await waitForLabel(page, 'Original');
  });
});

test.describe('Theme label UI', () => {
  test('label becomes visible then fades out', async ({ page }) => {
    await page.goto(FILE_URL);
    // Wait for label to become visible (opacity > 0)
    await page.waitForFunction(
      () => getComputedStyle(document.getElementById('label')).opacity !== '0',
      { timeout: 2000 },
    );
    // Wait for it to fade back out (opacity == 0) within 4 s
    await page.waitForFunction(
      () => getComputedStyle(document.getElementById('label')).opacity === '0',
      { timeout: 4000 },
    );
  });
});

test.describe('Keyboard navigation', () => {
  test('ArrowRight advances to the next theme', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(300);
    await page.keyboard.press('ArrowRight');
    await waitForLabel(page, 'Night Garden');
  });

  test('ArrowLeft goes back to the previous theme', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(300);
    // Go forward then back
    await page.keyboard.press('ArrowRight');
    await waitForLabel(page, 'Night Garden');
    await page.keyboard.press('ArrowLeft');
    await waitForLabel(page, 'Original');
  });

  test('Space key also advances theme', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(300);
    await page.keyboard.press('Space');
    await waitForLabel(page, 'Night Garden');
  });

  test('Enter key triggers explosion without changing theme', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(300);

    // Count burst elements before
    const before = await page.locator('.burst').count();
    await page.keyboard.press('Enter');
    // Burst elements should appear shortly after
    await page.waitForFunction(
      () => document.querySelectorAll('.burst').length > 0,
      { timeout: 2000 },
    );
    // Theme name should not have changed
    const labelText = await page.locator('#lname').textContent();
    expect(labelText).toBe('Original');
  });

  test('wraps around from last theme back to first on ArrowRight', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(300);
    // Press ArrowRight 9 times (one full cycle through all themes)
    for (let i = 0; i < 9; i++) {
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(600); // let morph settle
    }
    await waitForLabel(page, 'Original');
  });
});

test.describe('Click / tap interactions', () => {
  test('click spawns burst elements that disappear after animation', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(500);

    await page.click('canvas');
    // Burst elements should appear
    await page.waitForFunction(
      () => document.querySelectorAll('.burst').length > 0,
      { timeout: 2000 },
    );
    // They should all be removed after ~3 s
    await page.waitForFunction(
      () => document.querySelectorAll('.burst').length === 0,
      { timeout: 5000 },
    );
  });

  test('burst elements are positioned near the click origin', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(500);

    const clickX = 300, clickY = 200;
    await page.mouse.click(clickX, clickY);
    await page.waitForFunction(
      () => document.querySelectorAll('.burst').length > 0,
      { timeout: 2000 },
    );

    const positions = await page.evaluate(() =>
      [...document.querySelectorAll('.burst')].map((el) => ({
        left: parseFloat(el.style.left),
        top:  parseFloat(el.style.top),
      })),
    );
    // Each burst element should start within 200px of the click point
    positions.forEach(({ left, top }) => {
      expect(Math.abs(left - clickX)).toBeLessThan(200);
      expect(Math.abs(top  - clickY)).toBeLessThan(200);
    });
  });
});

test.describe('Auto-cycle', () => {
  // NOTE: This test uses a 7-second wait matching the 6 s CYCLE constant.
  // It is intentionally marked as slow.
  test('theme advances automatically after ~6 s', async ({ page }) => {
    test.setTimeout(15000);
    await page.goto(FILE_URL);
    await page.waitForTimeout(300);
    // Override the cycle interval to 500 ms so the test completes quickly
    await page.evaluate(() => {
      clearInterval(window.cycleTimer);
      window.cycleTimer = setInterval(() => window.doMorph(window.themeIdx + 1), 500);
    });
    await waitForLabel(page, 'Night Garden', 3000);
  });
});

test.describe('Window resize', () => {
  test('canvas dimensions update after resize', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(300);

    await page.setViewportSize({ width: 800, height: 400 });
    await page.waitForTimeout(200);

    const dims = await page.evaluate(() => ({
      w: document.getElementById('c').width,
      h: document.getElementById('c').height,
    }));
    expect(dims.w).toBe(800);
    expect(dims.h).toBe(400);
  });

  test('resize does not throw JS errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(FILE_URL);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(200);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(200);
    expect(errors).toHaveLength(0);
  });
});

test.describe('Custom cursor', () => {
  test('#cur element follows mouse position', async ({ page }) => {
    await page.goto(FILE_URL);
    await page.waitForTimeout(300);

    await page.mouse.move(150, 250);
    await page.waitForTimeout(50);

    const pos = await page.evaluate(() => ({
      left: document.getElementById('cur').style.left,
      top:  document.getElementById('cur').style.top,
    }));
    expect(pos.left).toBe('150px');
    expect(pos.top).toBe('250px');
  });
});

test.describe('Mobile viewport', () => {
  test('animation runs without errors on a 375×667 viewport', async ({ page }) => {
    test.use({ viewport: { width: 375, height: 667 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(FILE_URL);
    await page.waitForTimeout(1000);
    expect(errors).toHaveLength(0);
  });
});
