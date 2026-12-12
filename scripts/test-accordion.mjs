import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const origin = process.env.TEST_ORIGIN ?? "http://127.0.0.1:5180";
const executablePath = [
  process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium"
].find(p => p && existsSync(p));
const browser = await chromium.launch({executablePath, headless:true, args:["--disable-gpu"]});
try {
  for (const [width, height] of [[320,740],[390,844],[768,900],[1440,900]]) {
    const page = await browser.newPage({viewport:{width,height}, reducedMotion:"no-preference"});
    const errors = [];
    page.on("pageerror",e => errors.push(e.message));
    await page.goto(origin,{waitUntil:"networkidle"});
    const items = page.locator(".service-list .service-row");
    assert.equal(await items.count(), 3);
    const row = items.nth(1);
    const trigger = row.getByRole("button");
    const panel = row.locator(".service-panel");
    const panelHeight = () => panel.evaluate(el=>el.getBoundingClientRect().height);
    await page.locator(".service-list").evaluate(el => scrollTo({top:scrollY+el.getBoundingClientRect().top-innerHeight*.76,behavior:"instant"}));
    await page.waitForTimeout(100);
    assert.equal(await trigger.getAttribute("aria-controls"),await panel.getAttribute("id"));
    assert.equal(await items.first().getByRole("button").getAttribute("aria-expanded"),"true");
    assert.equal(await trigger.getAttribute("aria-expanded"),"false");
    assert.equal(await row.getByRole("region").count(),0);
    assert.equal(await panelHeight(),0);
    await trigger.evaluate(el=>el.focus({preventScroll:true}));
    await page.keyboard.press("Enter");
    assert.equal(await trigger.getAttribute("aria-expanded"),"true");
    assert.equal(await row.getByRole("region").count(),1);
    await page.waitForTimeout(420);
    const full = await panelHeight();
    assert.ok(full>=32, "panel has full paragraph height");
    await page.keyboard.press("Space");
    assert.equal(await trigger.getAttribute("aria-expanded"),"false");
    assert.equal(await row.getByRole("region").count(),0);
    await page.waitForTimeout(420);
    assert.equal(await panelHeight(),0);

    // Sample actual geometry on animation frames. A full open/close must have
    // intermediate heights (not just a fading paragraph inside a snapped box).
    const sample = () => row.evaluate(async el => {
      const elPanel=el.querySelector(".service-panel"), button=el.querySelector("button");
      const heights=[elPanel.getBoundingClientRect().height];
      button.click();
      const start=performance.now();
      while(performance.now()-start<460) {
        await new Promise(resolve=>requestAnimationFrame(resolve));
        heights.push(elPanel.getBoundingClientRect().height);
      }
      return heights;
    });
    const opened=await sample(), closed=await sample();
    for (const [direction,frames] of [[1,opened],[-1,closed]]) {
      const mid=frames.filter(h=>h>full*.04 && h<full*.96);
      assert.ok(mid.length>=2,"expected several in-between frames");
      assert.ok(frames.every((h,i)=>i===0 || (h-frames[i-1])*direction>=-.1),"smooth monotonic progress");
    }
    assert.equal(opened.at(-1),full);
    assert.equal(closed.at(-1),0);
    const interrupted = await row.evaluate(async el => {
      const p=el.querySelector(".service-panel"), b=el.querySelector("button");
      const read=()=>p.getBoundingClientRect().height;
      b.click();
      const start=performance.now();
      while(performance.now()-start<125)await new Promise(r=>requestAnimationFrame(r));
      const before=read(); b.click();
      await Promise.resolve(); const after=read();
      await new Promise(r=>setTimeout(r,440));
      return [before,after,read(), b.getAttribute("aria-expanded")];
    });
    assert.ok(interrupted[0]>2 && interrupted[0]<full,"interrupted in the middle");
    assert.ok(Math.abs(interrupted[0]-interrupted[1])<2,"no jump on reversal");
    assert.deepEqual(interrupted.slice(2),[0,"false"]);
    await page.emulateMedia({reducedMotion:"reduce"});
    await trigger.click();
    assert.equal(await panelHeight(),full);
    assert.equal(await panel.evaluate(el=>getComputedStyle(el).transitionDuration),"0s");
    assert.equal(await items.first().getByRole("button").getAttribute("aria-expanded"),"true");
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(errors,[]);
    console.log(width+"px: height "+full+"; open/close intermediate frames, reversal, keyboard, safe hidden region, reduced motion OK");
    const selection = () => items.evaluateAll(rows => rows.flatMap((row,i) =>
      row.querySelector("button").getAttribute("aria-expanded") === "true" ? [i] : []));
    const goToProgress = percent => page.locator(".service-list").evaluate((el,n) => {
      const collapsed = [...el.querySelectorAll(".service-trigger")].reduce((sum,b)=>sum+b.offsetHeight,0);
      const span = Math.max(innerHeight*.34,collapsed*.85);
      scrollTo({top:scrollY+el.getBoundingClientRect().top-innerHeight*.76+span*n,behavior:"instant"});
    },percent);
    const expectSelection = async expected => {
      await page.waitForFunction(indices => {
        const expanded = [...document.querySelectorAll(".service-trigger")].flatMap((button,i) =>
          button.getAttribute("aria-expanded") === "true" ? [i] : []);
        return expanded.join(",") === indices.join(",");
      },expected);
      await page.waitForTimeout(430);
      assert.deepEqual(await selection(),expected,"must not change after pushdown settles");
    };
    await page.emulateMedia({reducedMotion:"no-preference"});
    await goToProgress(-.24);
    await page.waitForTimeout(100);
    await goToProgress(.12);
    await expectSelection([0]);
    await page.mouse.move(8,height*.60);
    await page.mouse.wheel(0,Math.round(height*.12));
    await expectSelection([1]);
    await goToProgress(.59);
    await expectSelection([1]);
    await trigger.evaluate(el=>el.focus({preventScroll:true}));
    await page.keyboard.press("Space");
    await expectSelection([]);
    await goToProgress(.61);
    await expectSelection([]);
    await page.setViewportSize({width:width+1,height:height+1});
    await expectSelection([]);
    await page.setViewportSize({width,height});
    await expectSelection([]);
    await goToProgress(.82);
    await expectSelection([2]);
    await goToProgress(.51);
    await expectSelection([1]);
    await goToProgress(.10);
    await expectSelection([0]);
    await page.emulateMedia({reducedMotion:"reduce"});
    await goToProgress(.85);
    await expectSelection([0]);
    await trigger.evaluate(el=>el.click());
    await expectSelection([0,1]);
    console.log(width+"px: stable scroll thresholds, reverse, manual override on resize, and manual-only reduced motion OK");
    await page.close();
  }
} finally {await browser.close()}
