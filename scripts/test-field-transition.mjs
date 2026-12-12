import assert from "node:assert/strict";
import {existsSync, mkdirSync} from "node:fs";
import {chromium} from "playwright-core";

const origin=process.env.TEST_ORIGIN||"http://127.0.0.1:5180";
const executablePath=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(s=>s&&existsSync(s));
const browser=await chromium.launch({executablePath,args:["--no-first-run"]});
mkdirSync(".qa",{recursive:true});
try {
  const cases=[
    {viewport:{width:1440,height:900},colorScheme:"light",reducedMotion:"no-preference"},
    {viewport:{width:390,height:844},colorScheme:"dark",reducedMotion:"no-preference",hasTouch:true,isMobile:true},
    {viewport:{width:390,height:844},colorScheme:"light",reducedMotion:"reduce"}
  ];
  for (const options of cases) {
    const ctx=await browser.newContext(options);
    await ctx.addInitScript(()=>{
      addEventListener("pagehide",()=>{if(location.pathname==="/")sessionStorage.setItem("test-field-last-y",String(scrollY))});
      window.__fieldFrames=[];
      window.__mobileFieldFrames=[];
      let sample=()=>{if (document.documentElement.hasAttribute("data-field-mobile-arrival")) {
        const board=document.querySelector(".gu-board");
        if (board) window.__mobileFieldFrames.push(getComputedStyle(board).transform);
      }
      if (window.__mobileFieldFrames.length<50) requestAnimationFrame(sample);};
      requestAnimationFrame(sample);
      addEventListener("pagereveal",({viewTransition})=>{
        if (!viewTransition) return;
        viewTransition.ready.then(()=>{
          const root=document.documentElement;
          const frame=(now)=>{
            if (!root.matches(":active-view-transition")) return;
            const group=getComputedStyle(root,"::view-transition-group(field-plate)");
            window.__fieldFrames.push({now,group:group.animationName,transform:group.transform,
              old:getComputedStyle(root,"::view-transition-old(field-plate)").animationName,
              incoming:getComputedStyle(root,"::view-transition-new(field-plate)").animationName});
            requestAnimationFrame(frame);
          };
          requestAnimationFrame(frame);
        }).catch(()=>{});
      });
    });
    const p=await ctx.newPage();
    const errors=[];
    p.on("pageerror",e=>errors.push(String(e)));
    await p.goto(origin);
    const showcase=p.locator("#from-ground-up-study");
    await showcase.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await showcase.locator("img").evaluate(img=>img.decode());
    const prior=await p.evaluate(()=>scrollY);
    const launch=showcase.getByRole("link",{name:"Open the 3D study"});
    if (options.hasTouch) await showcase.locator(".ground-study-plate").tap();
    else { await launch.focus(); await p.keyboard.press("Enter"); }
    await p.waitForURL("**/from-ground-up/");
    await p.getByRole("heading",{level:1,name:/From/}).waitFor();
    const active=options.reducedMotion!=="reduce";
    if (options.hasTouch) {
      await p.waitForFunction(()=>window.__mobileFieldFrames.length>1);
      await p.screenshot({path:".qa/field-transition-390.png",animations:"allow"});
      await p.waitForFunction(()=>!document.documentElement.hasAttribute("data-field-mobile-arrival"));
      const frames=await p.evaluate(()=>window.__mobileFieldFrames);
      assert.ok(new Set(frames).size>3,"mobile board follows a GSAP path");
      assert.equal(await p.locator(".gu-board").evaluate(el=>getComputedStyle(el).transform),"none");
    } else if (active) {
      await p.waitForFunction(()=>window.__fieldFrames.some(f=>f.old==="field-plate-out"&&f.incoming==="field-plate-in"&&f.group!=="none"),null,{timeout:2500}).catch(async e=>{console.log(await p.evaluate(()=>window.__fieldFrames.slice(0,12)));throw e});
      await p.screenshot({path:".qa/field-transition-"+options.viewport.width+".png",animations:"allow"});
      await p.waitForFunction(()=>!document.documentElement.matches(":active-view-transition"));
      const frames=await p.evaluate(()=>window.__fieldFrames);
      assert.ok(new Set(frames.map(f=>f.transform)).size>3,"board traverses multiple positions");
    } else {
      assert.equal(await p.evaluate(()=>window.__fieldFrames.length+window.__mobileFieldFrames.length),0,"reduced motion skips route animation");
    }
    assert.equal(await p.locator("html").getAttribute("data-field-transition"),null);
    assert.equal(await p.locator("html").getAttribute("data-theme"),options.colorScheme);
    await p.goBack({waitUntil:"commit"});
    await p.waitForURL(origin+"/");
    await showcase.locator("img").waitFor();
    const beforeBack=await p.evaluate(()=>Number(sessionStorage.getItem("test-field-last-y")));
    try { await p.waitForFunction(expected=>Math.abs(scrollY-expected)<100,beforeBack || prior,{timeout:3500}); } catch(e) { console.log({prior,beforeBack,actual:await p.evaluate(()=>scrollY),navigation:await p.evaluate(()=>performance.getEntriesByType("navigation")[0].type)}); throw e; }
    assert.ok(await p.evaluate(()=>!document.documentElement.hasAttribute("data-field-transition")));
    assert.deepEqual(errors,[]);
    await ctx.close();
    console.log(options.viewport.width,options.colorScheme,options.reducedMotion,"matches expected transition and history");
  }
  const page=await browser.newPage();
  await page.goto(origin+"/from-ground-up/");
  assert.equal(await page.locator("html").getAttribute("data-field-transition"),null);
  await page.getByRole("heading",{level:1,name:/From/}).waitFor();
  console.log("direct entry stays instant");
} finally { await browser.close(); }
