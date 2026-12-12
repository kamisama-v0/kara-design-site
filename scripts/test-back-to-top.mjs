import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:5180";
const executablePath = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/chromium",
].find((path) => path && existsSync(path));
if (!executablePath) throw new Error("Set CHROME_PATH to Chrome or Edge.");

mkdirSync(".qa", { recursive: true });
const browser = await chromium.launch({executablePath, headless: true});
try {
  for (const [width, height, colorScheme, reducedMotion] of [
    [1440, 900, "light", "no-preference"],
    [390, 844, "dark", "reduce"],
    [320, 568, "dark", "reduce"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme, reducedMotion });
    await page.goto(origin, { waitUntil: "networkidle" });
    const link = page.locator(".back-top");
    await link.waitFor({state:"attached"});
    assert.equal(await link.evaluate((element) => element.inert), true);
    assert.equal(await link.isVisible(), false);

    const progress = () => link.evaluate((element) => Number(element.style.getPropertyValue("--back-top-progress")));
    const scroll = (fraction) => page.evaluate((fraction) => {
      window.scrollTo({top:(document.documentElement.scrollHeight - innerHeight) * fraction, behavior:"instant"});
    }, fraction);

    await scroll(.4);
    await link.waitFor({state:"visible"});
    const box = await link.boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44);
    assert.ok(box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height);
    assert.equal(await link.getAttribute("aria-label"), "Back to top");
    const first = await progress();
    assert.ok(first > 58 && first < 62);
    await page.screenshot({ path: ".qa/kara-back-top-" + width + "-" + colorScheme + ".png" });

    await scroll(.7);
    await page.waitForFunction(() => Number(document.querySelector(".back-top").style.getPropertyValue("--back-top-progress")) < 35);
    assert.ok(await progress() < first);
    await link.focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => window.scrollY < 2);
    await link.waitFor({state:"hidden"});
    assert.equal(await page.evaluate(() => document.activeElement?.id), "top");

    for (const selector of ["#contact .btn", "#contact .mail", ".footer a:last-child"]) {
      const protectedLink = page.locator(selector);
      await protectedLink.scrollIntoViewIfNeeded();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await protectedLink.evaluate((element) => {
        if (document.querySelector(".back-top").inert) return false;
        const target = element.getBoundingClientRect();
        const button = document.querySelector(".back-top").getBoundingClientRect();
        return button.left < target.right && button.right > target.left
          && button.top < target.bottom && button.bottom > target.top;
      }), false);
    }
    await page.close();
  }
  console.log("Back to top: visibility, progress, hit area, keyboard focus and contact/footer clearance passed.");
} finally {
  await browser.close();
}

