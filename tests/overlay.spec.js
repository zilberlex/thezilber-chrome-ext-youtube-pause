const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { expect, test } = require('@playwright/test');

const projectRoot = path.resolve(__dirname, '..');

async function expectDialogFadeOut(page, dialog, close = () => {}) {
  await close();
  await page.waitForTimeout(50);
  const closingOpacity = await dialog.evaluate((element) => Number(getComputedStyle(element).opacity));
  expect(closingOpacity).toBeGreaterThan(0);
  expect(closingOpacity).toBeLessThan(1);
  await expect(dialog).toBeHidden();
}

test('renders a dark YouTube-style pause timer', async ({ page }) => {
  const [baseCss, themeCss, overlayScript] = await Promise.all([
    readFile(path.join(projectRoot, 'overlay-base.css'), 'utf8'),
    readFile(path.join(projectRoot, 'overlay.css'), 'utf8'),
    readFile(path.join(projectRoot, 'overlay.js'), 'utf8'),
  ]);

  await page.setContent(`
    <!doctype html>
    <html dark>
      <body>
        <header>YouTube</header>
        <main>
          <div class="video-placeholder"></div>
          <h1>Example video</h1>
          <video></video>
        </main>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; background: #0f0f0f; color: #f1f1f1; font: 16px Roboto, Arial, sans-serif; }
          header { height: 56px; padding: 18px 24px; background: #0f0f0f; font-weight: 700; }
          main { width: 960px; margin: 28px auto; }
          .video-placeholder { height: 430px; background: linear-gradient(135deg, #252525, #101010); border-radius: 12px; }
          h1 { margin-top: 16px; font-size: 20px; }
        </style>
      </body>
    </html>
  `);
  expect(await page.evaluate(() => CSS.supports('transition-behavior', 'allow-discrete'))).toBe(true);

  await page.addScriptTag({
    content: `
      globalThis.__overlayMessageListeners = [];
      globalThis.chrome = {
        runtime: {
          onMessage: {
            addListener(listener) {
              globalThis.__overlayMessageListeners.push(listener);
            },
          },
        },
        storage: {
          local: {
            set: async () => {},
          },
        },
      };
    `,
  });
  await page.addScriptTag({ content: overlayScript });
  await page.evaluate(() => {
    globalThis.__videoPauseCount = 0;
    document.querySelector('video').pause = () => {
      globalThis.__videoPauseCount += 1;
    };
  });
  await page.evaluate((css) => {
    for (const listener of globalThis.__overlayMessageListeners) {
      listener({
        type: 'open-timer',
        delay: { minutes: 5, seconds: 0 },
        css,
      });
    }
  }, `${baseCss}\n${themeCss}`);

  const dialog = page.locator('.yt-pause-dialog');
  const startButton = page.getByRole('button', { name: 'Start timer' });

  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('opacity', '1');
  await expect(startButton).toHaveCSS('background-color', 'rgb(255, 0, 0)');
  await expect(dialog).toHaveCSS('background-color', 'rgba(15, 15, 15, 0.84)');
  await expect(page).toHaveScreenshot('overlay-dark.png');

  await expectDialogFadeOut(page, dialog, () => page.mouse.click(20, 700));
  await page.evaluate((css) => {
    for (const listener of globalThis.__overlayMessageListeners) {
      listener({
        type: 'open-timer',
        delay: { minutes: 5, seconds: 0 },
        css,
      });
    }
  }, `${baseCss}\n${themeCss}`);
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(50);
  expect(await dialog.evaluate((element) => Number(getComputedStyle(element).opacity))).toBeLessThan(1);
  await expect(dialog).toHaveCSS('opacity', '1');

  await expectDialogFadeOut(page, dialog, () =>
    page.getByRole('button', { name: 'Cancel', exact: true }).click(),
  );
  await page.evaluate((css) => {
    for (const listener of globalThis.__overlayMessageListeners) {
      listener({
        type: 'open-timer',
        delay: { minutes: 5, seconds: 0 },
        css,
      });
    }
  }, `${baseCss}\n${themeCss}`);
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('opacity', '1');

  await expectDialogFadeOut(page, dialog, () => page.keyboard.press('Escape'));
  await page.evaluate((css) => {
    for (const listener of globalThis.__overlayMessageListeners) {
      listener({
        type: 'open-timer',
        delay: { minutes: 5, seconds: 0 },
        css,
      });
    }
  }, `${baseCss}\n${themeCss}`);
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.evaluate((css) => {
    for (const listener of globalThis.__overlayMessageListeners) {
      listener({
        type: 'open-timer',
        delay: { minutes: 5, seconds: 0 },
        css,
      });
    }
  }, `${baseCss}\n${themeCss}`);
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('opacity', '1');
  await expectDialogFadeOut(page, dialog, () => page.keyboard.press('Escape'));

  await page.evaluate((css) => {
    for (const listener of globalThis.__overlayMessageListeners) {
      listener({
        type: 'open-timer',
        delay: { minutes: 5, seconds: 0 },
        css,
      });
    }
  }, `${baseCss}\n${themeCss}`);
  await expect(dialog).toBeVisible();

  await startButton.hover();
  await expect(startButton).toHaveCSS('background-color', 'rgb(204, 0, 0)');

  await page.locator('.yt-pause-minutes').fill('0');
  await page.locator('.yt-pause-seconds').fill('10');
  await startButton.click();

  const badge = page.locator('.yt-pause-badge');
  const dismissLabel = page.locator('.yt-pause-badge-dismiss');

  await expect(badge).toBeVisible();
  await expect(badge).toHaveAttribute('aria-label', 'Cancel pause timer');
  await badge.hover();
  await expect(dismissLabel).toHaveCSS('opacity', '1');
  await expect(page).toHaveScreenshot('countdown-dismiss.png');
  await badge.click();
  await expect(badge).toHaveClass(/yt-pause-badge-exiting/);
  await page.waitForTimeout(1100);
  await expect(badge).toBeHidden();
  await expect.poll(() => page.evaluate(() => globalThis.__videoPauseCount)).toBe(0);

  await page.evaluate((css) => {
    for (const listener of globalThis.__overlayMessageListeners) {
      listener({
        type: 'open-timer',
        delay: { minutes: 0, seconds: 1 },
        css,
      });
    }
  }, `${baseCss}\n${themeCss}`);
  await page.getByRole('button', { name: 'Start timer' }).click();

  await expect.poll(() => page.evaluate(() => globalThis.__videoPauseCount)).toBe(1);
  await expect(badge).toHaveClass(/yt-pause-badge-exiting/);
  await page.waitForTimeout(1100);
  await expect(badge).toBeHidden();
});
