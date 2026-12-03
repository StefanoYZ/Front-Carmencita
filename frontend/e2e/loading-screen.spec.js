import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

test.use({ reducedMotion: 'no-preference' });

test.beforeEach(async ({ page, baseURL }) => {
  const previewOrigin = new URL(baseURL).origin;
  await page.route('**/*', (route) => (
    new URL(route.request().url()).origin === previewOrigin ? route.continue() : route.abort()
  ));
});

async function holdApplication(page) {
  let release;
  const ready = new Promise((resolve) => { release = resolve; });
  await page.route('**/assets/*.js', async (route) => {
    await ready;
    await route.continue();
  });
  // Never send these visual tests to a real or unrelated API.
  await page.route('**/api/v1/**', (route) => route.fulfill({ json: [] }));
  return release;
}

for (const path of ['/', '/login']) {
  test(`camioncito visible antes de JavaScript y retirado al cargar ${path}`, async ({ page }, testInfo) => {
    const release = await holdApplication(page);
    try {
      await page.goto(path, { waitUntil: 'commit' });
      const loader = page.getByRole('status', { name: 'Cargando Carmencita Express' });
      await expect(loader).toBeVisible();
      await expect(loader.locator('.public-loader__truck')).toHaveCSS('animation-name', 'public-loader-truck');
      await expect(loader.locator('img')).not.toHaveJSProperty('naturalWidth', 0);
      const positions = await loader.locator('.public-loader__truck').evaluate((truck) => {
        const animation = truck.getAnimations()[0];
        animation.pause();
        animation.currentTime = 100;
        const start = truck.getBoundingClientRect().x;
        animation.currentTime = 1000;
        return { start, end: truck.getBoundingClientRect().x };
      });
      expect(positions.end).toBeGreaterThan(positions.start);
      const bounds = await loader.locator('.public-loader__content').boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize().width);
      // Playwright 1.49's screenshot helper can wait for DOMContentLoaded while
      // the entry module is deliberately held. Capture the painted frame via
      // Chromium directly without releasing the application just for the photo.
      const session = await page.context().newCDPSession(page);
      const screenshot = await session.send('Page.captureScreenshot', { format: 'png' });
      const screenshotPath = testInfo.outputPath('truck-startup.png');
      await writeFile(screenshotPath, Buffer.from(screenshot.data, 'base64'));
      await testInfo.attach('truck-startup', {
        path: screenshotPath, contentType: 'image/png',
      });
      await session.detach();
    } finally {
      release();
    }
    await page.waitForLoadState('load');
    await expect(page.locator('.public-loader')).toHaveCount(0);
    if (path === '/') {
      await expect(page.getByRole('heading', { name: /enviamos lo que/i })).toBeVisible();
    } else {
      await expect(page.getByRole('button', { name: /ingresar/i })).toBeVisible();
    }
  });
}

test('la carga inicial respeta movimiento reducido sin depender de React', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const release = await holdApplication(page);
  try {
    await page.goto('/', { waitUntil: 'commit' });
    const loader = page.getByRole('status', { name: 'Cargando Carmencita Express' });
    await expect(loader).toBeVisible();
    await expect(loader.locator('.public-loader__truck')).toHaveCSS('animation-name', 'none');
    const duration = await loader.evaluate((element) => parseFloat(getComputedStyle(element).transitionDuration));
    // The legacy's global reduced-motion policy uses 0.01 ms with !important.
    expect(duration).toBeLessThanOrEqual(0.00001);
  } finally {
    release();
  }
  await page.waitForLoadState('load');
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('explica cómo continuar en lugar de mostrar una carga interminable', async ({ page }) => {
    await page.goto('/');
    // Text locators intentionally skip <noscript>; query its rendered paragraph.
    const message = page.locator('noscript p');
    await expect(message).toBeVisible();
    await expect(message).toHaveText('Activa JavaScript en tu navegador para usar Carmencita Express.');
    await expect(page.locator('.public-loader')).toBeHidden();
  });
});
