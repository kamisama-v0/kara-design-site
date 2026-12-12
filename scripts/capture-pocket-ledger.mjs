import { saveScreen, portraitVariants } from "./encode-screen-capture.mjs";
import {chromium} from "playwright-core";
import {existsSync,mkdirSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";

const executablePath=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(x=>x&&existsSync(x));
const local=pathToFileURL(resolve("public/demos/pocket-ledger.html")).href;
const url=process.env.TEST_ORIGIN?new URL("/demos/pocket-ledger.html",process.env.TEST_ORIGIN).href:local;
const browser=await chromium.launch({executablePath,headless:true,args:["--disable-gpu","--no-first-run"]});
try{
 const page=await browser.newPage({viewport:{width:416,height:760},deviceScaleFactor:2,reducedMotion:"reduce"});
 const errors=[];page.on("pageerror",error=>errors.push(error.message));
 await page.goto(url);
 assert.match(await page.locator(".balance").textContent(),/12\.480\.000/);
 const initial=await page.locator("#chart-line").getAttribute("d");
 await page.getByRole("button",{name:"30 days"}).focus();await page.keyboard.press("Enter");
 assert.notEqual(await page.locator("#chart-line").getAttribute("d"),initial);
 assert.equal(await page.getByRole("button",{name:"30 days"}).getAttribute("aria-pressed"),"true");
 await page.getByRole("button",{name:"Income"}).click();
 assert.equal(await page.locator(".txn").count(),1);
 assert.match(await page.locator(".txn").innerText(),/Studio payout/);
 await page.getByRole("button",{name:"Expenses"}).click();
 assert.equal(await page.locator(".txn").count(),3);
 await page.getByRole("button",{name:"All",exact:true}).click();
 await page.getByRole("button",{name:"7 days"}).click();
 for(const width of [320,416,768]){
  await page.setViewportSize({width,height:760});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 await page.setViewportSize({width:416,height:760});
 await page.locator("button:focus").evaluateAll(els=>els.forEach(el=>el.blur()));
 await page.evaluate(async()=>{scrollTo(0,0);await document.fonts.ready});
 assert.deepEqual(errors,[]);
 if(!process.argv.includes("--test-only")){
  mkdirSync(".qa",{recursive:true});
  const png=await page.screenshot({path:".qa/pocket-ledger.png"});
  const encoder=await browser.newPage();
  const variants=await saveScreen(encoder,png,"mobile",portraitVariants);
  console.log("Pocket Ledger capture:",variants);
 }
 console.log("Pocket Ledger: chart ranges, transaction filters, keyboard, reduced motion and responsive widths passed");
}finally{await browser.close()}
