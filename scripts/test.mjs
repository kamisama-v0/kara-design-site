import assert from "node:assert/strict";
import {existsSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {chromium} from "playwright-core";
const origin=process.env.TEST_ORIGIN||"http://127.0.0.1:5180";
const exe=[process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/chromium","/usr/bin/google-chrome"].find(x=>x&&existsSync(x));
if(!exe)throw Error("Set CHROME_PATH ke executable Chrome atau Edge.");
mkdirSync(".qa",{recursive:true});
const b=await chromium.launch({executablePath:exe,headless:true,args:["--disable-gpu","--no-first-run","--disable-extensions"]});
try {
 const ctx=await b.newContext({permissions:["clipboard-read","clipboard-write"]}); const page=await ctx.newPage(); const errors=[];
 page.on("pageerror",e=>errors.push(e.message)); page.on("response",r=>{if(r.url().startsWith(origin)&&r.status()>=400)errors.push(r.status()+" "+r.url())});
 const health=await ctx.request.get(origin+"/healthz"); assert.equal(health.status(),200);assert.equal((await health.json()).service,"kara-showcase");
 for(const w of [320,390,768,1440,1920]){
  await page.setViewportSize({width:w,height:900}); const resp=await page.goto(origin,{waitUntil:"networkidle"});assert.equal(resp.status(),200); assert.equal(await page.locator("html").getAttribute("lang"),"en");assert.equal(await page.locator(".studio-motto[lang=fr]").count(),1); await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800);
  const meta=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,w:innerWidth,h:document.querySelector(".picture img")?.naturalWidth,grid:getComputedStyle(document.querySelector(".work-grid")).display,font:document.fonts.check("600 16px Manrope"),tail:getComputedStyle(document.querySelector(".specimen")).position})); assert.ok(meta.sw<=meta.w,JSON.stringify({w,meta}));assert.ok(meta.h>=1000);assert.equal(meta.grid,"grid");assert.equal(meta.tail,"relative");assert.equal(meta.font,true);
  if(w===1440||w===390)await page.screenshot({path:join(".qa","viewport-"+w+".png")});
  await page.getByRole("button",{name:"Show blueprint"}).click();assert.equal(await page.getByRole("button",{name:"Show blueprint"}).getAttribute("aria-pressed"),"true");assert.equal(await page.locator(".blueprint").getAttribute("aria-hidden"),"false");await page.getByRole("button",{name:"Show object"}).click();
  if(w<=390){let menu=page.getByRole("button",{name:"Open menu"});await menu.click();assert.equal(await page.getByRole("button",{name:"Close menu"}).getAttribute("aria-expanded"),"true");await page.keyboard.press("Escape");assert.equal(await menu.getAttribute("aria-expanded"),"false");await menu.click();await page.locator("#phone-menu").getByRole("link",{name:"Services"}).click();assert.ok(page.url().endsWith("#services"));assert.equal(await menu.getAttribute("aria-expanded"),"false");}
  else {await page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Services"}).click();assert.ok(page.url().endsWith("#services"))}
  const detail=page.getByRole("button",{name:/Product interfaces/});await detail.click();assert.equal(await detail.getAttribute("aria-expanded"),"true");await detail.click();assert.equal(await detail.getAttribute("aria-expanded"),"false");
  assert.equal(await page.getByRole("heading",{name:"KLS Bali Estate"}).count(),1);assert.equal(await page.getByRole("heading",{name:"Promo Tourism System"}).count(),0);assert.equal(await page.getByRole("heading",{name:"OPS-Core"}).count(),0);
  const cta=page.getByRole("link",{name:"Email your brief"});assert.equal(await cta.getAttribute("href"),"mailto:ztzyrant@gmail.com?subject=Kara%20Design%20project%20brief");
  assert.equal(await page.getByRole("link",{name:"Try the Model Selector"}).getAttribute("href"),"https://karaui.kamisama-v0.my.id/components/agents/model-selector");
  const studio=page.locator("#studio");
  assert.equal(await studio.getByRole("link",{name:"Explore Kara UI",exact:true}).getAttribute("href"),"https://karaui.kamisama-v0.my.id/");
  assert.equal(await studio.getByRole("link",{name:"View on GitHub",exact:true}).getAttribute("href"),"https://github.com/kamisama-v0/Karaui");
  assert.equal(await page.getByRole("link",{name:"Visit the website"}).getAttribute("href"),"https://norzein-akbar.netlify.app/");
  console.log(w+"px: OK");
 }
 await page.getByRole("button",{name:"Copy the Kara UI install command"}).click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),"npx shadcn@latest add @karaui/model-selector");
 await page.emulateMedia({reducedMotion:"reduce"}); assert.equal(await page.locator(".hero h1").evaluate(x=>getComputedStyle(x).animationName),"none");
 assert.deepEqual(errors,[]);console.log("OK: viewport, font, images, Nest health, navigation, figure controls, accordion, real clipboard, reduced motion, project links, and email URI. No email was sent.");
}finally{await b.close()}
