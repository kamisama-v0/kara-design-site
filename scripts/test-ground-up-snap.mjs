import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {chromium} from "playwright-core";
const origin=process.env.TEST_ORIGIN||"http://127.0.0.1:5180", url=origin+"/from-ground-up/";
const executablePath=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(s=>s&&existsSync(s));
const browser=await chromium.launch({executablePath,args:process.env.TEST_SOFTWARE?["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-first-run"]:["--no-first-run"]});
async function phase(p,word,progress){await p.waitForFunction(([word,progress])=>document.querySelector(".gu-chapters button[aria-current=step]")?.textContent?.includes(word)&&Math.abs(Number(document.querySelector("canvas")?.dataset.houseProgress)-progress)<.00015,[word,progress])}
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 await p.goto(url,{waitUntil:"networkidle"});
 await phase(p,"Ground",0);
 await p.evaluate(()=>{
   const c=document.querySelector("canvas");
   const stage=document.querySelector(".gu-stage");
   const thumb=document.querySelector(".gu-story-layer:nth-child(2)");
   window.snapSamples=[];
   document.addEventListener("wheel",()=>{
     const start=performance.now(), h=stage.offsetHeight;
     function sample(t){
       window.snapSamples.push({ms:t-start,y:scrollY/h,p:Number(c.dataset.houseProgress),members:Number(c.dataset.houseMembers),opacity:Number(thumb.style.opacity)});
       if(t-start<3100)requestAnimationFrame(sample);
     }
     requestAnimationFrame(sample);
   },{once:true,capture:true});
 });
 await p.mouse.move(1000,400);
 await p.mouse.wheel(0,13);
 await p.evaluate(()=>{for(const dy of [7,5,3,1])dispatchEvent(new WheelEvent("wheel",{deltaY:dy,cancelable:true}))});
 await p.waitForFunction(()=>window.snapSamples.some(s=>s.p===.50&&Math.abs(s.y-1)<.005));
 const samples=await p.evaluate(()=>window.snapSamples);
 const intermediate=new Set(samples.filter(s=>s.p>.03&&s.p<.47).map(s=>s.p)).size;
 assert.ok(intermediate>=10,"first snap must render many intermediate construction poses");
 for(const [ms,min,max] of [[410,.12,.27],[825,.28,.40],[1230,.40,.49]]){
   const s=samples.find(x=>x.ms>=ms);
   assert.ok(s&&s.p>=min&&s.p<=max&&Math.abs(s.p-s.y*.5)<.065,"native scroll and rendered build should move together at "+ms+"ms: "+JSON.stringify(s));
 }
 assert.ok(new Set(samples.map(s=>s.members)).size>=6,"the progression must add visible house members");
 assert.ok(samples.some(s=>s.opacity>.08&&s.opacity<.92),"chapter title must visibly blend rather than cut");
 const landed=samples.find(s=>s.p===.50);
 assert.ok(landed&&landed.ms>1390&&landed.ms<2030&&Math.abs(landed.y-1)<.005,"frame should settle around 1.65s on exactly the next page: "+JSON.stringify(landed));
 await p.waitForTimeout(250);
 await phase(p,"Frame",.50);
 const f1=Number(await p.locator("canvas").getAttribute("data-scene-frame"));
 const started=Date.now();
 await p.waitForTimeout(1200);
 const f2=Number(await p.locator("canvas").getAttribute("data-scene-frame"));
 const rate=((f2-f1)*1000/(Date.now()-started)).toFixed(1);
 assert.ok(f2-f1>10,"idle draws must continue without scrolling");
 await timedStep("Shell",.81,2.1);
 await timedStep("Light",1,2.16);
 async function timedStep(word,goal,seconds){
   await p.evaluate(()=>{
     document.addEventListener("wheel",()=>{
       const c=document.querySelector("canvas"), start=performance.now();
       window.stageTrace=[];
       (function sample(now){
          window.stageTrace.push([now-start,Number(c.dataset.houseProgress), Number(c.dataset.crew),Number(c.dataset.family)]);
          if(now-start<2700)requestAnimationFrame(sample);
       })(start);
     },{once:true,capture:true});
   });
   await p.mouse.wheel(0,14);
   await p.waitForFunction(goal=>window.stageTrace?.some(x=>Math.abs(x[1]-goal)<.00015),goal);
   await phase(p,word,goal);
   const trace=await p.evaluate(()=>window.stageTrace);
   const arrived=trace.find(x=>Math.abs(x[1]-goal)<.00015);
   assert.ok(arrived[0]>(seconds-.39)*1000&&arrived[0]<(seconds+.51)*1000,word+" should settle in the new cadence: "+arrived[0]);
   if(word==="Light"){
     const unique=new Set(trace.filter(x=>x[1]>.83&&x[1]<.99).map(x=>x[1]));
     assert.ok(unique.size>=12,"final passage must show many distinct poses, not a jump");
     assert.ok(trace.some(x=>x[1]>.868&&x[1]<.956&&x[2]===0&&x[3]===3),"family should arrive before the end");
   }
   console.log(word+" settles at "+Math.round(arrived[0])+" ms");
   await p.waitForTimeout(230);
 }
 await p.mouse.wheel(0,150);
 await p.waitForFunction(()=>document.querySelector(".gu-footer").getBoundingClientRect().bottom<=innerHeight+2);
 await p.getByRole("button",{name:/04 Light/}).click();await phase(p,"Light",1);
 await p.waitForFunction(()=>Math.abs(scrollY-document.querySelector(".gu-stage").offsetHeight*3)<1);
 await p.waitForTimeout(210);await p.mouse.wheel(0,-13);await phase(p,"Shell",.81);
 await p.waitForFunction(()=>Math.abs(scrollY-document.querySelector(".gu-stage").offsetHeight*2)<3);
 console.log("Desktop: small wheel → next chapter, one chapter per burst, fast reverse and footer release; "+intermediate+" intermediate poses; first snap "+Math.round(landed.ms)+"ms; idle "+rate+" rendered frames/s in headless Chrome");
 const m=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 await m.goto(url,{waitUntil:"networkidle"});await phase(m,"Ground",0);
 const cdp=await m.context().newCDPSession(m), x=185,y=440;
 await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
 for(const dy of [4,12,20,42,62]){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x,y:y-dy}]});await m.waitForTimeout(22)}
 await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 await phase(m,"Frame",.50);
 console.log("Mobile: one short swipe on model snaps to Frame");
 const r=await browser.newPage({reducedMotion:"reduce",viewport:{width:900,height:720}});
 await r.goto(url,{waitUntil:"networkidle"});
 await r.getByRole("button",{name:/02 Frame/}).click();
 assert.equal(await r.locator(".gu-board").getAttribute("data-render"),"still");
 assert.ok(await r.getByRole("button",{name:/02 Frame/}).getAttribute("aria-current"));
 console.log("Reduced motion: stills and immediate chapter buttons");
}finally{await browser.close()}