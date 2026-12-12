import { chromium } from "playwright-core";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
const repo="https://api.github.com/repos/zTzyrant/zTzyrant/contents/images/Projects/KLS?ref=main";
const hrefs = {
  architecture:"Architecture Design Buy & rent a Bali Property-min.png",
  design:"Design Buy & rent a Bali Property-min.png",
  cleaning:"Home KLS Cleaning-min.png",
  properties:"Home KLS Properties-min.png",
  landing:"Landing KLS Properties-min.png"
};
const executablePath=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(x=>x&&existsSync(x));
if(!executablePath) throw Error("Set CHROME_PATH.");
const listing=await fetch(repo,{signal:AbortSignal.timeout(15000)});
if(!listing.ok) throw Error("Archive metadata: "+listing.status);
const entries=await listing.json();
const browser=await chromium.launch({executablePath,headless:true});
try{
 const canvasPage=await browser.newPage();
 mkdirSync("public/art/kls",{recursive:true});
 for(const [key,name] of Object.entries(hrefs)){
  const entry=entries.find(x=>x.name===name&&x.type==="file"&&x.size<20e6);
  if(!entry||new URL(entry.download_url).hostname!=="raw.githubusercontent.com") throw Error("Missing verified public source: "+name);
  const res=await fetch(entry.download_url,{signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error("Image download: "+res.status);
  const raw=Buffer.from(await res.arrayBuffer());
  if(raw.subarray(0,8).toString("hex")!=="89504e470d0a1a0a") throw Error("Expected PNG: "+name);
  const image=await canvasPage.evaluate(async source=>{
    const img=new Image();img.src="data:image/png;base64,"+source;await img.decode();
    const canvas=document.createElement("canvas");
    canvas.width=Math.min(img.naturalWidth,1440);
    canvas.height=Math.round(img.naturalHeight/img.naturalWidth*canvas.width);
    const ctx=canvas.getContext("2d");ctx.imageSmoothingQuality="high";ctx.drawImage(img,0,0,canvas.width,canvas.height);
    let url; for (const quality of [.91,.88,.85,.82,.79,.76]) { url=canvas.toDataURL("image/webp",quality); if ((url.length-23)*.75<=580000) break; }
    return {raw:[img.naturalWidth,img.naturalHeight],width:canvas.width,height:canvas.height,data:url.split(",")[1]};
  },raw.toString("base64"));
  const out=Buffer.from(image.data,"base64");
  if(out.toString("ascii",8,12)!=="WEBP"||out.length>700000)throw Error("Invalid or oversized archive preview: "+name+" "+out.length);
  writeFileSync("public/art/kls/"+key+".webp",out);
  console.log(JSON.stringify({key,sha:entry.sha,bytes:out.length,raw:image.raw,width:image.width,height:image.height}));
 }
}finally{await browser.close()}
