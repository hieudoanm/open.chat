// e2e/screenshots.mjs — capture the static export with Playwright/Chromium.
//
// The production export uses basePath `/open.chat`, so serve `out/` under that
// path, e.g.:
//   mkdir -p /tmp/www && ln -sfn "$PWD/out" /tmp/www/open.chat
//   python3 -m http.server 3500 -d /tmp/www &
//   pnpm e2e:screenshots            # BASE_URL to override
//
// Output: screenshots/<device>/<NN>-<theme>.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.BASE_URL ?? 'http://localhost:3500/open.chat/';
const outDir = 'screenshots';

const devices = [
  {
    folder: 'desktop',
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  },
  {
    folder: 'mobile',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
  },
];

const themes = [
  { name: 'light', value: 'open-chat-light' },
  { name: 'dark', value: 'open-chat-dark' },
];

const browser = await chromium.launch();
for (const device of devices) {
  for (const [index, theme] of themes.entries()) {
    const name = `${String(index + 1).padStart(2, '0')}-${theme.name}`;
    const dir = join(outDir, device.folder);
    mkdirSync(dir, { recursive: true });

    const context = await browser.newContext({
      viewport: device.viewport,
      deviceScaleFactor: device.deviceScaleFactor,
      isMobile: device.isMobile ?? false,
    });
    const page = await context.newPage();
    await page.addInitScript(
      (value) => window.localStorage.setItem('open-chat-theme', value),
      theme.value
    );
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(dir, `${name}.png`) });
    await context.close();
    console.log(`ok ${join(dir, `${name}.png`)}`);
  }
}
await browser.close();
