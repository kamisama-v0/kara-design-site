import assert from "node:assert/strict";
import {existsSync,writeFileSync} from "node:fs";
import {chromium} from "playwright-core";
const path=(process.env.TEST_ORIGIN||"http://127.0.0.1:5180")+"/from-ground-up/";
const executablePath=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(p=>p&&existsSync(p));
const b=await chromium.launch({executablePath,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-first-run"]});
async function go(p,n,crew,family){
 await p.evaluate(n=>{const s=document.querySelector(".gu-travel"),v=document.querySelector(".gu-stage");const page=n<=.50?n/.50:n<=.81?1+(n-.50)/.31:2+(n-.81)/.19;scrollTo(0,(s.offsetHeight-v.offsetHeight)*page/3)},n);
 await p.waitForFunction(([n,c,f])=>{const d=document.querySelector("canvas")?.dataset;return d&&Math.abs(Number(d.houseProgress)-n)<.006&&d.crew===String(c)&&d.family===String(f)},[n,crew,family]);
}
try{
 if(!process.argv.includes("--posters-only")) for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const p=await b.newPage({viewport,deviceScaleFactor:1});
  await p.goto(path,{waitUntil:"networkidle"});
  await go(p,0,0,0);
  await go(p,.19,2,0);
  const canvas=p.locator(".gu-canvas");
  assert.equal(await canvas.getAttribute("data-crew-pose"),"planning");
  await p.screenshot({path:".qa/ground-up-planning-"+viewport.width+".png"});
  await go(p,.44,2,0);
  const frozen=await canvas.getAttribute("data-house-progress");
  const members=await canvas.getAttribute("data-house-members");
  const before=await canvas.screenshot();
  await p.waitForFunction(()=>document.querySelector("canvas")?.dataset.crewPose==="shy");
  const idle=await canvas.screenshot();
  assert.notDeepEqual(before,idle,"idle gesture must change the real render");
  assert.equal(await canvas.getAttribute("data-house-progress"),frozen);
  assert.equal(await canvas.getAttribute("data-house-members"),members);
  await p.waitForFunction(()=>document.querySelector("canvas")?.dataset.crewGaze==="viewer");
  await p.screenshot({path:".qa/ground-up-crew-glance-"+viewport.width+".png"});
  await p.waitForFunction(()=>document.querySelector("canvas")?.dataset.crewGaze==="house");
  await p.screenshot({path:".qa/ground-up-shy-"+viewport.width+".png"});
  await go(p,.76,2,0);await go(p,.84,0,0);
  await go(p,1,0,3);await p.screenshot({path:".qa/ground-up-family-"+viewport.width+".png"});
  await p.waitForFunction(()=>document.querySelector("canvas")?.dataset.familyGaze==="viewer");
  await p.screenshot({path:".qa/ground-up-family-glance-"+viewport.width+".png"});
  await p.waitForFunction(()=>document.querySelector("canvas")?.dataset.familyGaze==="house");
  await go(p,.44,2,0);await go(p,0,0,0);
  console.log(viewport.width+": two builders leave before exactly three family figures; reverse sequence passed");
  await p.close();
 }
 if(process.argv.includes("--posters")||process.argv.includes("--posters-only")){
  const p=await b.newPage({viewport:{width:1120,height:780},deviceScaleFactor:1});
  await p.goto(path,{waitUntil:"networkidle"});
  await p.addStyleTag({content:`
   html,body,.gu-board{background:transparent!important} .gu-board{border-color:transparent!important}
   .gu-header,.gu-title,.gu-story,.gu-controls,.gu-board-top,.gu-board-bottom,.gu-footer{visibility:hidden!important}
   .gu-viewport{position:fixed!important;inset:0 auto auto 0!important;width:1080px!important;height:720px!important}
   .gu-viewport:before,.gu-viewport:after{display:none!important}
  `});
  for(const [n,c,f,key] of [[.16,2,0,"01-site"],[.44,2,0,"02-frame"],[.76,2,0,"03-envelope"],[1,0,3,"04-complete"]]){
   await go(p,n,c,f);
   const png=await p.locator(".gu-viewport").screenshot({omitBackground:true});
   const data=await p.evaluate(async encoded=>{
    const im=new Image();im.src="data:image/png;base64,"+encoded;await im.decode();
    const canvas=document.createElement("canvas");canvas.width=im.width;canvas.height=im.height;const ctx=canvas.getContext("2d");
    ctx.drawImage(im,0,0);return canvas.toDataURL("image/webp",.89).split(",")[1];
   },png.toString("base64"));
   writeFileSync("public/art/ground-up/figures-"+key+".webp",Buffer.from(data,"base64"));
  }
  await p.close();
 }
}finally{await b.close()}