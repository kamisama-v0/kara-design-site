import assert from "node:assert/strict";
import {existsSync, mkdirSync} from "node:fs";
import {chromium} from "playwright-core";

const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:5180";
const exe = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/chromium"].find(p => p && existsSync(p));
if (!exe) throw Error("Set CHROME_PATH to Chrome or Edge.");
mkdirSync(".qa", {recursive:true});
const browser = await chromium.launch({executablePath:exe, headless:true, args:["--disable-gpu", "--no-first-run"]});
try {
  const ctx = await browser.newContext({colorScheme:"dark", reducedMotion:"reduce", viewport:{width:1440,height:950}});
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*.js", route => route.abort());
  await page.goto(origin);
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  assert.equal(await page.locator("html").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(25, 26, 23)");
  await page.unroute("**/*.js");
  await page.reload({waitUntil:"networkidle"});
  const toggle = page.getByRole("button", {name:"Dark mode"});
  const theme = async expected => {
    assert.equal(await page.locator("html").getAttribute("data-theme"), expected);
    assert.equal(await toggle.getAttribute("aria-pressed"), String(expected === "dark"));
    assert.equal(await page.locator("html").evaluate(el => getComputedStyle(el).colorScheme), expected);
  };
  await theme("dark");
  assert.equal(await page.locator(".contact-stock").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(34, 39, 28)");
  await page.screenshot({path:".qa/kara-theme-dark-1440.png"});
  for (const width of [320,390,681,700,768,1440]) {
    await page.setViewportSize({width,height:950});
    const metrics = await page.evaluate(() => {
      const head = document.querySelector(".head-inner").getBoundingClientRect();
      const btn = document.querySelector(".theme-toggle").getBoundingClientRect();
      const rightmost = Math.max(...[...document.querySelector(".head-inner").children].map(x => x.getBoundingClientRect().right));
      return {headRight:head.right, rightmost, btnW:btn.width, btnH:btn.height, docW:document.documentElement.scrollWidth};
    });
    assert.ok(metrics.rightmost <= metrics.headRight + 1 && metrics.docW <= width && metrics.btnW >= 44 && metrics.btnH >= 44, JSON.stringify({width,metrics}));
    if (width === 390) await page.screenshot({path:".qa/kara-theme-dark-390.png"});
  }
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await page.screenshot({path:".qa/kara-theme-dark-contact.png"});
  await toggle.focus();
  assert.equal(await toggle.evaluate(el => getComputedStyle(el).outlineColor), "rgb(195, 244, 90)");
  await page.keyboard.press("Space");
  await theme("light");
  await page.reload({waitUntil:"networkidle"});
  await theme("light");
  assert.equal(await page.evaluate(() => localStorage.getItem("kara-color-theme")), "light");
  assert.equal(await page.locator(".contact-stock").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(195, 244, 90)");
  await page.screenshot({path:".qa/kara-theme-light-1440.png"});
  await page.setViewportSize({width:320,height:760});
  await page.getByRole("button",{name:"Open menu"}).click();
  await page.getByRole("navigation",{name:"Mobile navigation"}).getByRole("link",{name:"Services"}).click();
  assert.match(page.url(), /#services$/);
  await toggle.click();
  await theme("dark");
  await page.reload({waitUntil:"networkidle"});
  await theme("dark");
  const fresh = await browser.newContext({colorScheme:"light", reducedMotion:"reduce"});
  const other = await fresh.newPage();
  await other.goto(origin, {waitUntil:"networkidle"});
  assert.equal(await other.locator("html").getAttribute("data-theme"), "light");
  await other.emulateMedia({colorScheme:"dark"});
  await other.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  assert.deepEqual(errors, []);
  console.log("OK: prepaint dark theme, system initialization and live changes, keyboard, explicit storage over system, contact colors, mobile menu, and widths 320–1440.");
} finally {
  await browser.close();
}
