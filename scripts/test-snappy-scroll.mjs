import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {chromium} from "playwright-core";

const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:5180";
const executablePath = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/chromium", "/usr/bin/google-chrome"].find(x=>x&&existsSync(x));
const browser = await chromium.launch({executablePath,headless:true});
const near = (actual, expected, tolerance = 2) => assert.ok(Math.abs(actual-expected)<=tolerance, JSON.stringify({actual,expected}));
const fire = (page, deltaY, extras = {}, selector = "main") => page.evaluate(({deltaY, extras, selector}) =>
  !document.querySelector(selector).dispatchEvent(new WheelEvent("wheel",{deltaY,bubbles:true,cancelable:true,...extras})),{deltaY,extras,selector});
const y = page => page.evaluate(()=>scrollY);
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(origin);
  await page.locator("main").waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(350);
  await page.mouse.move(60,340);
  await page.mouse.wheel(0,300);
  await page.waitForFunction(()=>scrollY>5);
  assert.ok(await y(page) < 297, "wheel must ease rather than jump");
  await page.waitForFunction(()=>scrollY>=298);
  near(await y(page),300);

  // Reverse mid-glide and check that leftover downward travel does not accumulate.
  const reversal = await page.evaluate(async()=>{
    const wheel = deltaY => document.querySelector("main").dispatchEvent(new WheelEvent("wheel",{deltaY,bubbles:true,cancelable:true}));
    scrollTo({top:550,behavior:"instant"});
    wheel(260);
    await new Promise(resolve=>setTimeout(resolve,65));
    const turn = scrollY;
    wheel(-155);
    await new Promise(resolve=>setTimeout(resolve,340));
    return {turn, end:scrollY};
  });
  assert.ok(reversal.turn>550&&reversal.turn<808);
  near(reversal.end,reversal.turn-155);

  const burst = await page.evaluate(async()=>{
    scrollTo({top:400,behavior:"instant"});
    const el=document.querySelector("main");
    for(let i=0;i<3;i++){
      el.dispatchEvent(new WheelEvent("wheel",{deltaY:140,bubbles:true,cancelable:true}));
      await new Promise(resolve=>setTimeout(resolve,24));
    }
    await new Promise(resolve=>setTimeout(resolve,340));
    return scrollY;
  });
  near(burst,820);

  assert.equal(await fire(page,160,{ctrlKey:true}),false);
  assert.equal(await fire(page,5,{deltaX:90}),false);
  await page.evaluate(()=>{
    const box=document.createElement("div");
    box.id="nested-scroll-fixture";
    box.style.cssText="position:fixed;top:0;width:80px;height:50px;overflow:auto";
    box.innerHTML='<div style="height:500px"></div>';
    document.body.append(box);
  });
  assert.equal(await fire(page,100,{},"#nested-scroll-fixture > div"),false);

  assert.equal(await fire(page,460),true);
  await page.keyboard.press("Home");
  await page.waitForFunction(()=>scrollY<=1,null,{timeout:3000});
  await page.waitForTimeout(300);
  near(await y(page),0);

  const nav=page.getByRole("navigation",{name:"Main navigation"});
  await nav.getByRole("link",{name:"Services"}).click();
  await page.waitForFunction(()=>location.hash==="#services"&&Math.abs(document.querySelector("#services").getBoundingClientRect().top-18)<3);
  await page.locator(".back-top").focus(); await page.keyboard.press("Enter");
  await page.waitForFunction(()=>scrollY<=1,null,{timeout:3000});
  await page.goto(origin+"/#capabilities");
  await page.waitForFunction(()=>Math.abs(document.querySelector("#capabilities").getBoundingClientRect().top-18)<3);

  await page.emulateMedia({reducedMotion:"reduce"});
  await page.waitForTimeout(100);
  assert.equal(await fire(page,180),false,"reduced motion keeps wheel native");
  await page.close();

  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await phone.goto(origin);
  await phone.locator("main").waitFor();
  assert.equal(await fire(phone,180),false,"touch profile keeps scroll native");
  const cdp=await phone.context().newCDPSession(phone);
  const touch = (type, y) => cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x:12,y}]});
  await touch("touchStart",690);
  for (let at=655; at>=360; at-=35) {
    await touch("touchMove",at);
    await phone.waitForTimeout(30);
  }
  await touch("touchEnd",0);
  await phone.waitForFunction(()=>scrollY>100,null,{timeout:3000});
  assert.ok(await y(phone)>100,"touch gesture still scrolls the document");
  await phone.close();
  console.log("GSAP wheel trajectory, reversals, bursts, native controls, anchors, back-to-top, reduced motion and touch passed.");
}finally{await browser.close()}
