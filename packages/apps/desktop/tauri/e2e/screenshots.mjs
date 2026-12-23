// e2e/screenshots.mjs — capture the static export with Playwright/Chromium.
//
// Usage:
//   pnpm build                                   # refresh packages/apps/desktop/tauri/out
//   python3 -m http.server 3400 -d out &          # or any static server
//   pnpm e2e:screenshots                          # BASE_URL to override
//
// Output: screenshots/<device>/<NN>-<name>.png
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const base = process.env.BASE_URL ?? "http://localhost:3400/";
const outDir = "screenshots";

const devices = [
  {
    folder: "desktop",
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  },
  {
    folder: "mobile",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
  },
];

const themes = ["light", "dark"];

const browser = await chromium.launch();
for (const device of devices) {
  for (const [index, theme] of themes.entries()) {
    const name = `${String(index + 1).padStart(2, "0")}-${theme}`;
    const dir = join(outDir, device.folder);
    mkdirSync(dir, { recursive: true });

    const context = await browser.newContext({
      viewport: device.viewport,
      deviceScaleFactor: device.deviceScaleFactor,
      isMobile: device.isMobile ?? false,
    });
    const page = await context.newPage();
    await page.addInitScript(
      (value) => window.localStorage.setItem("openchat.theme", value),
      theme,
    );
    await page.goto(base, { waitUntil: "networkidle" });
    // Wait out the hydration loading gate.
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(dir, `${name}.png`) });
    await context.close();
    console.log(`ok ${join(dir, `${name}.png`)}`);
  }
}
await browser.close();
