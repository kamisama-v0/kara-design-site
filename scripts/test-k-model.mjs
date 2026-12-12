import assert from "node:assert/strict";
import {existsSync,mkdirSync} from "node:fs";
import {chromium} from "playwright-core";
const origin=process.env.TEST_ORIGIN||"http://127.0.0.1:5180";
const executablePath=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(x=>x&&existsSync(x));
assert.ok(executablePath);
const b=await chromium.launch({executablePath,headless:true,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-first-run","--disable-extensions"]});
mkdirSync(".qa",{recursive:true});
const opt={waitUntil:"networkidle"};
const ready=p=>p.locator('.model-view[data-state="ready"]').waitFor({timeout:35000});
const turn=p=>p.getByRole("button",{name:"Explore in 3D"});
async function diff(p,a,c){
 return await p.evaluate(async ([first,second])=>{
   const decode=async str=>{const img=new Image();img.src="data:image/png;base64,"+str;await img.decode();return img};
   const z=document.createElement("canvas");const [one,two]=await Promise.all([decode(first),decode(second)]);z.width=one.width;z.height=one.height;
   const ctx=z.getContext("2d");const read=image=>{ctx.drawImage(image,0,0);return ctx.getImageData(0,0,z.width,z.height).data};
   const x=read(one),y=read(two);let changed=0;
   for(let i=0;i<x.length;i+=4){if(Math.max(Math.abs(x[i]-y[i]),Math.abs(x[i+1]-y[i+1]),Math.abs(x[i+2]-y[i+2]))>12)changed++}
   return changed/(x.length/4);
 },[a.toString("base64"),c.toString("base64")]);
}
async function dragTouch(c,x,y,dx,dy){
 await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
 for(let n=1;n<=9;n++){await c.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+dx*n/9,y:y+dy*n/9}]});await new Promise(ok=>setTimeout(ok,25))}
 await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await new Promise(ok=>setTimeout(ok,150));
}
try {
 for(const [width,height] of [[1440,900],[390,844],[320,740]]){
   const mobile=width<650,ctx=await b.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:"no-preference"});
   const p=await ctx.newPage(), req=[],errors=[];
   p.on("request",r=>req.push(r.url()));p.on("pageerror",e=>errors.push(e.message));
   await p.goto(origin,opt);assert.ok(!req.some(u=>u.includes("kara-k.glb")||u.includes("/k-model-scene-")),"3D should not load with the poster");
   await turn(p).click();await ready(p);assert.ok(req.some(u=>u.endsWith("/art/kara-k.glb")));
   const canvas=p.locator(".model-view canvas");const angle=async()=>Number(await canvas.getAttribute("data-orbit-yaw"));
   const first=await angle();const box=await canvas.boundingBox();const x=box.x+box.width*.5,y=box.y+box.height*.48;
   if(!mobile){
      const hoverYaw=async()=>Number(await canvas.getAttribute('data-hover-yaw'));
      await p.screenshot({path:".qa/k-model-desktop.png"});
      const clip={x:Math.floor(box.x+box.width*.16),y:Math.floor(box.y+box.height*.2),width:Math.floor(box.width*.68),height:Math.floor(box.height*.6)};
      const original=await p.screenshot({clip});
      await p.mouse.move(box.x+box.width*.85,y);
      await p.waitForFunction(()=>Number(document.querySelector(".model-view canvas").dataset.hoverYaw)>.09);
      const swayed=await p.screenshot({clip});const swayRatio=await diff(p,original,swayed);
      assert.ok(swayRatio>.03,"hover should change the GLB image: "+swayRatio);
      assert.ok(Math.abs(await angle()-first)<.004,"hover must not change the manual orbit base angle");
      await p.mouse.move(box.x-10,y);
      await p.waitForFunction(()=>document.querySelector(".model-view canvas").dataset.hoverYaw==="0.00000");
      assert.ok(await diff(p,original,await p.screenshot({clip}))<.01,"pointerleave returns to the original angle");
      const rendersAfterSettle=await canvas.evaluate(async el=>{
        let changes=0;
        const watch=new MutationObserver(records=>{changes+=records.length});
        watch.observe(el,{attributes:true,attributeFilter:["data-hover-yaw"]});
        await new Promise(ok=>setTimeout(ok,240));watch.disconnect();
        return changes;
      });
      assert.equal(rendersAfterSettle,0,"3D should stop rendering when the spring settles");
      console.log(width+"px: mouse hover changed "+(100*swayRatio).toFixed(1)+"% of central image and returned to rest");
      await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+box.width*.24,y+10,{steps:13});await p.mouse.up();await p.waitForTimeout(180);
      const changed=await p.screenshot({clip});const ratio=await diff(p,original,changed);
      assert.ok(ratio>.04,"rendered GLB pixels should change on orbit: "+ratio);
      assert.ok(Math.abs(await angle()-first)>.45);
      await p.screenshot({path:".qa/k-model-turned.png"});
      await canvas.focus();await p.keyboard.press("Home");await p.waitForTimeout(80);assert.ok(Math.abs(await angle()-first)<.01);
      await p.keyboard.press("ArrowRight");await p.waitForTimeout(100);assert.ok(await angle()>first+.1);
      const manual=await angle();
      await p.mouse.move(box.x+box.width*.16,y);
      await p.waitForFunction(()=>Number(document.querySelector(".model-view canvas").dataset.hoverYaw)<-.075);
      assert.ok(await hoverYaw()<-.075);assert.equal(await angle(),manual);
      await p.emulateMedia({reducedMotion:"reduce"});
      await p.waitForFunction(()=>document.querySelector(".model-view canvas").dataset.hoverYaw==="0.00000");
      await p.mouse.move(box.x+box.width*.82,y);await p.waitForTimeout(240);
      assert.equal(await hoverYaw(),0);assert.equal(await angle(),manual);
      await p.emulateMedia({reducedMotion:"no-preference"});
      console.log(width+"px: real drag changed "+(100*ratio).toFixed(1)+"% of central image; keyboard and reset passed");
   }else{
      await p.screenshot({path:".qa/k-model-"+width+".png"});
      const session=await ctx.newCDPSession(p);
      await dragTouch(session,x,y,box.width*.22,0);assert.ok(Math.abs(await angle()-first)>.3);
      const scroll=await p.evaluate(()=>scrollY);
      await dragTouch(session,x,y,0,-92);assert.ok((await p.evaluate(()=>scrollY))>scroll+20,"touch scroll must remain native");
      console.log(width+"px: touch orbit and native vertical page scroll passed");
   }
   await p.getByRole("button",{name:"Show blueprint"}).click();assert.equal(await canvas.count(),0);
   await turn(p).click();await ready(p);await p.getByRole("button",{name:"Reset 3D view"}).click();
   await p.emulateMedia({reducedMotion:"reduce"});const stationary=await angle();await p.waitForTimeout(300);assert.equal(await angle(),stationary);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.deepEqual(errors,[]);await ctx.close();
 }
 for(const failure of ["unsupported","404"]){
   const ctx=await b.newContext({viewport:{width:1000,height:760}});
   if(failure==="unsupported")await ctx.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...args){return name==="webgl2"?null:original.call(this,name,...args)}});
   if(failure==="404")await ctx.route("**/art/kara-k.glb",r=>r.fulfill({status:404,body:"Not found"}));
   const p=await ctx.newPage(); await p.goto(origin,opt);await turn(p).click();await p.locator('.model-view[data-state="fallback"]').waitFor();
   assert.ok(await p.getByText("3D unavailable. Showing the still image.").isVisible());assert.ok(await p.locator(".picture img").isVisible());
   if(failure==="404"){
     await ctx.unroute("**/art/kara-k.glb");await p.getByRole("button",{name:"Retry"}).click();await ready(p);
   }
   await p.getByRole("button",{name:"Show object"}).click();assert.equal(await p.locator(".stage").getAttribute("data-mode"),"0");
   console.log(failure+" fallback: OK");await ctx.close();
 }
}finally{await b.close()}

