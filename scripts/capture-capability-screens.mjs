import { saveScreen, landscapeVariants } from "./encode-screen-capture.mjs";
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";

const executablePath=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(x=>x&&existsSync(x));
if(!executablePath) throw new Error("Set CHROME_PATH to Chrome or Edge.");
const kara="https://karaui.kamisama-v0.my.id";
const jobs={
  web:{url:kara+"/components/blocks/dashboard-shell", expects:"Dashboard Shell", width:1040,height:680, preview:true, clip:{x:190,y:144,width:660,height:432}},
  api:{url:"https://docs.ipaymu.com/en",expects:"IPAYMU API V2 DOCUMENTATION",width:1056,height:645},
  bots:{url:kara+"/components/agents/chat-app",expects:"Chat App",width:1040,height:655,preview:true},
};
const browser=await chromium.launch({executablePath,headless:true,args:["--disable-gpu","--no-first-run"]});
mkdirSync(".qa",{recursive:true});
try{
 const encoder=await browser.newPage();
 const keys=process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(jobs);
 await Promise.all(keys.map(async key=>{
   if(!Object.hasOwn(jobs,key)) throw new Error("Unknown capture "+key);
   const job=jobs[key];
   const p=await browser.newPage({viewport:{width:job.width,height:job.height},isMobile:!!job.mobile,hasTouch:!!job.mobile,reducedMotion:"reduce",deviceScaleFactor:2,colorScheme:"light"});
   try{
     const response=await p.goto(job.url,{waitUntil:"domcontentloaded",timeout:22000});
     if(!response?.ok()||(await p.locator("body").innerText()).includes(job.expects)===false) throw new Error("Missing expected public content for "+key);
     if(job.preview){
       const iframe=p.locator("iframe[src*='/preview/']").first();
       await iframe.waitFor({state:"attached",timeout:7000});
       const preview=new URL(await iframe.getAttribute("src"),job.url);
       if(preview.origin!==kara) throw new Error("Unexpected preview origin");
       const result=await p.goto(preview.href,{waitUntil:"domcontentloaded",timeout:20000});
       if(!result?.ok()) throw new Error("Missing demo "+preview.href);
     }
     await p.evaluate(()=>document.fonts.ready);
     await p.waitForTimeout(780);
     const png=await p.screenshot({path:".qa/screen-"+key+".png",type:"png",animations:"disabled",caret:"hide",clip:job.clip});
     const variants=await saveScreen(encoder,png,key,landscapeVariants);
     console.log(JSON.stringify({key,url:p.url(),variants}));
   } finally{await p.close()}
 }));
} finally {await browser.close()}
