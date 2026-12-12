import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
const path=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(x=>x&&existsSync(x));
const origin=process.env.TEST_ORIGIN||"http://127.0.0.1:5180";
const browser=await chromium.launch({executablePath:path,headless:true});
mkdirSync(".qa",{recursive:true});
try{
 for(const [width,height] of [[1440,900],[390,844],[320,690]]){
  const phone=width<700;
  const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,reducedMotion:phone?"reduce":"no-preference"});
  page.setDefaultTimeout(6000);
  const errors=[], images=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{const url=new URL(r.url());if(url.pathname.startsWith("/art/kls/"))images.push(url.pathname)});
  await page.goto(origin+"/#work");
  const card=page.getByRole("button",{name:"Open KLS Bali Estate screenshots"});
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  assert.deepEqual(images,[]);
  const start=await page.evaluate(()=>scrollY);
  if(phone) await card.tap();else await card.click();
  const dialog=page.getByRole("dialog",{name:"KLS Bali Estate"});
  const close=dialog.getByRole("button",{name:"Close KLS archive"});
  const picker=dialog.getByRole("complementary",{name:"Archived pages"});
  const stage=dialog.getByRole("region",{name:"Full-page screenshot"});
  const plate=stage.locator("img");
  await plate.evaluate(node=>node.decode());
  assert.equal(await close.evaluate(node=>node===document.activeElement),true);
  assert.equal(await page.locator(".kls-copy").textContent().then(s=>s.includes("Previous build")),true);
  assert.equal(await dialog.evaluate(el=>el.matches(":modal")),true);
  assert.deepEqual(images,["/art/kls/architecture.webp"]);
  const [idx,preview,modal]=await Promise.all([picker.boundingBox(),stage.boundingBox(),dialog.boundingBox()]);
  assert.ok(modal.x>=0&&modal.x+modal.width<=width&&modal.y>=0&&modal.y+modal.height<=height+1,JSON.stringify({width,modal}));
  assert.ok(phone?idx.y<preview.y:preview.x<idx.x);
  assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
  const modalY=await page.evaluate(()=>scrollY); await stage.hover();
  if(!phone){await page.mouse.wheel(0,230);await page.waitForFunction(()=>document.querySelector(".kls-preview-scroll").scrollTop>=180);}
  else await stage.evaluate(el=>el.scrollTop=180);
  {const actual=await page.evaluate(()=>scrollY); assert.ok(Math.abs(actual-modalY)<=3,JSON.stringify({width,start,modalY,actual}));}

  const cases=[["Property homepage","properties"],["Design","design"],["Cleaning","cleaning"],["Property landing","landing"],["Architecture","architecture"]];
  for(const [name,key] of cases){
   const b=picker.getByRole("button",{name,exact:true});
   if(phone) await b.tap();else await b.click();
   assert.equal(await b.getAttribute("aria-pressed"),"true");
   assert.equal(await stage.evaluate(el=>el.scrollTop),0);
   await plate.evaluate(img=>img.decode());
   assert.ok((await plate.getAttribute("src")).endsWith("/"+key+".webp"));
  }
  assert.equal(new Set(images).size,5);
  assert.match(await dialog.getByRole("link",{name:"Original screenshots on GitHub"}).getAttribute("href"),/^https:\/\/github\.com\//);
  await dialog.screenshot({path:".qa/kls-archive-"+width+".png",animations:"disabled"});
  if(phone) await close.tap(); else await page.keyboard.press("Escape");
  await page.waitForFunction(()=>!document.querySelector(".kls-dialog").open);
  assert.equal(await card.evaluate(node=>node===document.activeElement),true);
  const textCTA=page.getByRole("button",{name:"Browse archived screens"});
  await textCTA.click();
  await dialog.waitFor();
  if(!phone) await page.mouse.click(4,4); else await close.tap();
  await page.waitForFunction(()=>!document.querySelector(".kls-dialog").open);
  assert.deepEqual(errors,[]);
  console.log(width+"px: 5 original screenshots, layout, internal scroll, no page drift, modal controls, lazy loading and focus passed");
  await page.close();
 }
}finally{await browser.close()}
