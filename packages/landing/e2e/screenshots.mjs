// e2e/screenshots.mjs — capture the static export with Playwright/Chromium.
// Run `pnpm build` first; screenshots land in screenshots/.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const outDir = 'screenshots';
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
await page.screenshot({ path: join(outDir, 'home.png'), fullPage: false });
await browser.close();
console.log(`ok ${join(outDir, 'home.png')}`);
