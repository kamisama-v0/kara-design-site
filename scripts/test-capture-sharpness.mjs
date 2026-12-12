import assert from "node:assert/strict";
import {existsSync,mkdirSync} from "node:fs";
import {chromium} from "playwright-core";

const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:5180";
const executablePath = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/chromium"].find(x=>x&&existsSync(x));
const browser = await chromium.launch({executablePath, headless:true});
mkdirSync(".qa", {recursive:true});
try {
  for (const [width, dpr] of [[1440,1],[1440,2],[390,3],[320,2],[680,2]]) {
    const page = await browser.newPage({viewport:{width,height:900},deviceScaleFactor:dpr,colorScheme:"dark"});
    try {
      await page.goto(origin);
      const mobile = width <= 680;
      for (const key of ["web","mobile","api","iot","bots"]) {
        const row = page.locator('[data-archive-row="'+key+'"]');
        await row.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        const view = page.locator((mobile?".archive-inline ":".archive-visual ")+'.cap-plate[data-screen-key="'+key+'"]');
        if (!mobile) await page.waitForFunction(key=>document.querySelector('[data-plate="'+key+'"]').dataset.active==="true",key);
        const img=view.locator(".cap-screen");
        const data=await img.evaluate(async el=>{
          await el.decode();
          const url = el.currentSrc;
          const response=await fetch(url);
          const bitmap=await createImageBitmap(await response.blob());
          const output={url,width:bitmap.width,css:el.getBoundingClientRect().width,pageWidth:document.documentElement.scrollWidth,overflow:getComputedStyle(el).filter};
          bitmap.close();
          return output;
        });
        assert.equal(data.pageWidth,width);
        assert.equal(data.overflow,"none");
        assert.ok(data.width>=Math.min(data.css*dpr,key==="mobile"?832:1320)*.96, JSON.stringify({width,dpr,key,data}));
        if(width===1440&&key==="web") assert.equal(data.url.includes("-hd.webp"),dpr===2);
        if(mobile&&key==="mobile"){
          assert.ok(data.css>=Math.min(width*.36,210),JSON.stringify({width,dpr,key,data}));
          if(width===390) await view.screenshot({path:".qa/kara-mobile-sharp-390.png",scale:"css"});
        }
        console.log(width+" @"+dpr+"x "+key+": "+Math.round(data.css)+" CSS px / "+data.width+" image px");
      }
    }finally{await page.close()}
  }
}finally{await browser.close()}
