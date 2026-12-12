import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:5180";
const executablePath = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/chromium"].find(x => x && existsSync(x));
assert.ok(executablePath,"Chrome or Edge required");
mkdirSync(".qa",{recursive:true});
const browser = await chromium.launch({ executablePath, args:["--disable-gpu","--no-first-run","--disable-extensions"] });
const sectionIds = ["work","capabilities","services","studio","contact"];
const sectionSelector = id => "#" + id;
const metrics = section => section.evaluate(el => {
  const title = el.querySelector(".chapter-line");
  const spine = el.querySelector(".section-rule, .archive-head");
  const transform = getComputedStyle(title).transform;
  return {
    y: transform === "none" ? 0 : new DOMMatrix(transform).m42,
    rule: spine.style.getPropertyValue("--rule-length"),
    stock: el.querySelector(".contact-stock")?.style.getPropertyValue("--stock-open"),
    viewport: document.documentElement.scrollWidth <= innerWidth
  };
});
const place = (section, ratio) => section.evaluate((el,r) =>
  scrollTo({top:scrollY+el.getBoundingClientRect().top-innerHeight*r,behavior:"instant"}),ratio);
try {
  for (const [width,height] of [[1440,900],[768,940],[390,844],[320,740]]) {
    const ctx = await browser.newContext({viewport:{width,height},reducedMotion:"no-preference"});
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",res=>{if(res.url().startsWith(origin)&&res.status()>=400)errors.push(res.status()+" "+res.url())});
    assert.equal((await page.goto(origin,{waitUntil:"networkidle"})).status(),200);
    await page.evaluate(()=>document.fonts.ready);
    await page.mouse.move(width>>1,height>>1);
    const samples=[];
    for (const id of sectionIds) {
      const el = page.locator(sectionSelector(id));
      await place(el,.99);
      await page.waitForTimeout(320);
      const before = await metrics(el);
      assert.ok(before.y>15 && +before.rule < .08 && before.viewport,JSON.stringify({id,width,before}));
      if (id === "contact") assert.equal(parseFloat(before.stock),8);
      await page.mouse.wheel(0,Math.round(height*.235));
      await page.waitForTimeout(350);
      const middle = await metrics(el);
      assert.ok(+middle.rule > +before.rule + .15 && middle.y < before.y - 5 && middle.viewport,
        JSON.stringify({id,width,before,middle}));
      if ([1440,390].includes(width) && ["services","contact"].includes(id)) {
        await page.screenshot({path:".qa/chapter-"+id+"-"+width+".png"});
      }
      await place(el,.10);
      await page.waitForTimeout(330);
      const done = await metrics(el);
      assert.ok(Math.abs(done.y)<.5 && +done.rule>.98 && done.viewport,JSON.stringify({id,width,done}));
      if (id === "contact") assert.equal(parseFloat(done.stock),100);
      samples.push(id+":"+ (+middle.rule).toFixed(2));
    }
    const card=page.locator(".work-item").first();
    const clipping=()=>card.locator(".ui-art").evaluate(el=>getComputedStyle(el).clipPath);
    await place(card,.93); await page.waitForTimeout(350);
    assert.notEqual(await clipping(),"inset(0%)");
    await card.getByRole("button",{name:"Copy the Kara UI install command"}).focus();
    assert.equal(await clipping(),"none");
    await card.getByRole("button",{name:"Copy the Kara UI install command"}).blur();
    await page.goto("about:blank"); await page.goto(origin+"/#contact",{waitUntil:"networkidle"}); await page.waitForTimeout(650);
    const contact=page.locator("#contact");
    const deep = await metrics(contact); assert.ok(Math.abs(deep.y)<.5,JSON.stringify({width,deep}));
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.waitForTimeout(230);
    for (const id of sectionIds) {
      const staticView=await metrics(page.locator(sectionSelector(id)));
      assert.equal(staticView.y,0);
      assert.equal(staticView.rule,"");
      assert.ok(staticView.viewport);
    }
    assert.equal((await metrics(contact)).stock,"");
    assert.equal(await page.locator(".scan-line").isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log(width+"px: wheel, all five chapter stops, direct link, keyboard focus, reduced motion ("+samples.join(", ")+")");
    await ctx.close();
  }
} finally {
  await browser.close();
}
