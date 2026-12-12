import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
const origin=process.env.TEST_ORIGIN||"http://127.0.0.1:5180";
const exe=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(x=>x&&existsSync(x));
const b=await chromium.launch({executablePath:exe,headless:true,args:["--disable-gpu","--no-first-run","--disable-extensions"]});
mkdirSync(".qa",{recursive:true});
try {
 for (const [width,height] of [[1440,900],[1366,768],[390,844],[320,740]]) {
  const context=await b.newContext({viewport:{width,height},reducedMotion:"no-preference"});
  const p=await context.newPage(); const errors=[]; const oldBackdrops=[];
  p.on("request",r=>{if(/\/art\/cap-(web|mobile|api|iot|bots)\.webp$/.test(r.url()))oldBackdrops.push(r.url())});p.on("pageerror",e=>errors.push(e.message));p.on("response",r=>{if(r.url().startsWith(origin)&&r.status()>=400)errors.push(r.status()+" "+r.url())});
  await p.goto(origin,{waitUntil:"networkidle"}); await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
  const sample=()=>p.locator(".scan-line").evaluate(el=>{const m=getComputedStyle(el).transform;return m==="none"?0:new DOMMatrix(m).m41});
  const initial=await sample(); await p.mouse.wheel(0,Math.round(height*.20));await p.waitForTimeout(600);
  const middle=await sample();assert.ok(middle>initial+20,JSON.stringify({width,initial,middle}));
  const stageWidth=await p.locator(".stage").evaluate(el=>el.clientWidth);
  assert.ok(middle<stageWidth*.98,"scan must be visible mid-way");
  if(width===1440||width===390)await p.screenshot({path:".qa/scan-"+width+".png"});
  await p.mouse.wheel(0,-240);await p.waitForTimeout(550);const back=await sample();assert.ok(back<middle-15);
  await p.getByRole("button",{name:"Show blueprint"}).click();assert.equal(await p.locator(".stage").getAttribute("data-mode"),"1");
  assert.equal(await p.locator(".scan-film").isVisible(),false);await p.getByRole("button",{name:"Follow scrolling"}).click();
  const rows=p.locator("[data-archive-row]");
  assert.equal(await rows.count(),5);
  const keys=["web","mobile","api","iot","bots"];
  const names=["Web applications","Mobile apps","APIs & integrations","Connected devices","Bots & automation"];
  for(const i of [0,1,2,3,4,3,2,1,0]){
   const key=keys[i];
   const row=rows.nth(i);await row.evaluate(el=>window.scrollTo({top:scrollY+el.getBoundingClientRect().top-innerHeight*.38,behavior:"instant"}));await p.waitForTimeout(200);
   assert.equal(await row.getAttribute("data-current"),"true",width+" archive index "+i+" / "+key);
   assert.equal(await row.locator("h3").innerText(),names[i]);
   const visibleImage=width>680?p.locator("[data-plate][data-active=true] .cap-screen"):row.locator(".archive-inline .cap-screen");
   await visibleImage.evaluate(el=>el.decode());assert.ok(await visibleImage.isVisible());
   assert.equal(await visibleImage.getAttribute("src"),"/art/screen-"+key+".webp");
   if(width>680){const plate=await p.locator(".archive-visual").boundingBox(),text=await row.boundingBox();assert.ok(plate.x+plate.width<=text.x);assert.ok(plate.y>=0 && plate.y<height)}
   else {assert.ok((await visibleImage.getAttribute("alt")).length>10)}
   if([0,1,2,4].includes(i)&&(width===1440||width===390)){await p.waitForTimeout(420);await p.screenshot({path:".qa/capabilities-"+key+"-"+width+".png"})}
  }
  const first = rows.first();
  const firstWindow = width > 680 ? p.locator("[data-plate=web] .cap-scroll") : first.locator(".cap-scroll");
  const offset = () => firstWindow.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
  await (width > 680 ? first : first.locator(".archive-inline")).evaluate((el, progress) => scrollTo({top:scrollY + el.getBoundingClientRect().top - innerHeight * progress, behavior:"instant"}),width > 680 ? .60 : .88);
  await p.waitForTimeout(500);
  const beforeTravel=await offset();
  await p.mouse.wheel(0,Math.round(height*.31));await p.waitForTimeout(700);
  const afterTravel=await offset();
  assert.ok(Math.abs(beforeTravel-afterTravel)>4,JSON.stringify({width,beforeTravel,afterTravel}));
  if(width>680){
    const gallery=p.locator(".archive-visual");
    const tilt=p.locator("[data-plate=web] .cap-tilt");
    const box=await gallery.boundingBox();
    await p.mouse.move(box.x+box.width*.83,box.y+box.height*.28);await p.waitForTimeout(500);
    const leaned=await tilt.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m31);
    assert.ok(Math.abs(leaned)>.04,JSON.stringify({width,leaned}));
    await p.mouse.move(5,5);await p.waitForTimeout(550);
    const neutral=await tilt.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m31);
    assert.ok(Math.abs(neutral)<.006,JSON.stringify({width,neutral}));
  }
  for(const [i,href] of ["karaui.kamisama-v0.my.id",new URL(origin).hostname,"docs.ipaymu.com","demo.home-assistant.io","karaui.kamisama-v0.my.id"].entries()){
    const anchor=rows.nth(i).locator(".cap-source a");
    assert.equal(new URL(await anchor.getAttribute("href"),origin).hostname,href);
  }
  const demo = rows.nth(1).getByRole("link",{name:"Pocket Ledger"});
  assert.equal(await demo.getAttribute("href"),"/demos/pocket-ledger.html");
  assert.match(await rows.nth(1).locator(".cap-source").innerText(),/Interactive demo/);
  if(width===1440){
    const preview=await p.request.get(origin+"/demos/pocket-ledger.html");
    assert.equal(preview.status(),200);
    assert.match(await preview.text(),/Pocket Ledger/i);
  }
  assert.deepEqual(oldBackdrops,[]);
  assert.equal(await p.locator(".cap-render").count(),0);
  await p.emulateMedia({reducedMotion:"reduce"});await p.waitForTimeout(200);
  assert.equal(await p.locator(".scan-film").isVisible(),false);assert.equal(await p.getByRole("button",{name:"Show object"}).getAttribute("aria-pressed"),"true");
  assert.equal(await p.locator(".archive-visual").isVisible(),false); assert.equal(await first.locator(".cap-scroll").evaluate(el=>getComputedStyle(el).transform),"none");
  for(const [i,key] of keys.entries()){const inline=rows.nth(i).locator(".archive-inline .cap-screen");assert.equal(await inline.isVisible(),true);assert.equal(await inline.getAttribute("src"),"/art/screen-"+key+".webp")}
  assert.equal(await p.locator(".scan-film").evaluate(el=>el.style.clipPath),"");
  assert.equal(await p.locator("html").evaluate(el=>el.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({width,height,scanFirst:initial,scanAfterWheel:middle,scanReversed:back,archive:true,interiorMotion:true,desktopHover:width>680,reduced:true}));
  await context.close();
 }
} finally {await b.close()}
