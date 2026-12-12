import { saveScreen, landscapeVariants } from "./encode-screen-capture.mjs";
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";
const exe=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(x=>x&&existsSync(x));
if(!exe)throw new Error("Set CHROME_PATH");
const browser=await chromium.launch({executablePath:exe,headless:true,args:["--disable-gpu","--no-first-run"]});
try{
 const page=await browser.newPage({viewport:{width:1080,height:760},deviceScaleFactor:2,locale:"en-US"});
 const target="https://demo.home-assistant.io/#/lovelace/0";
 const response=await page.goto(target,{waitUntil:"domcontentloaded",timeout:25000});
 if(!response?.ok())throw new Error("Home Assistant demo responded "+response?.status());
 await page.locator("hui-root").waitFor({timeout:16000});
 await page.locator("ha-card").first().waitFor({timeout:8000});
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(600);
 console.log((await page.locator("hui-root").innerText()).slice(0,600));
 mkdirSync(".qa",{recursive:true});
 const png=await page.screenshot({path:".qa/screen-iot-raw.png"});
 const encoder=await browser.newPage();
 const variants=await saveScreen(encoder,png,"iot",landscapeVariants);
 console.log("IoT capture:",variants,target);
} finally{await browser.close();}
