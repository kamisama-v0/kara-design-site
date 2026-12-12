import { chromium } from "playwright-core";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const exe = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium"].find(x=>x&&existsSync(x));
if(!exe)throw new Error("Set CHROME_PATH to a Chrome/Chromium executable.");
const browser=await chromium.launch({executablePath:exe,headless:true,args:["--disable-gpu","--no-first-run"]});
try{
 const page=await browser.newPage();
 for(const key of process.argv.slice(2).length ? process.argv.slice(2) : ["web","mobile","api","iot","bots"]){
  if(!["web","mobile","api","iot","bots"].includes(key))throw new Error("Unknown capability "+key);
  const input=readFileSync(".qa/cap-"+key+".png");
  const output=await page.evaluate(async source=>{
    const sourceImage=new Image();sourceImage.src=source;await sourceImage.decode();
    const c=document.createElement("canvas");c.width=sourceImage.naturalWidth;c.height=sourceImage.naturalHeight;
    c.getContext("2d").drawImage(sourceImage,0,0);
    let data;
    for(const q of [.90,.85,.79,.72,.65,.58]){
      data=c.toDataURL("image/webp",q);
      if(data.length*.75<=110000) break;
    }
    return {data,width:c.width,height:c.height};
  },"data:image/png;base64,"+input.toString("base64"));
  const bytes=Buffer.from(output.data.split(",")[1],"base64");
  if(!output.data.startsWith("data:image/webp")||bytes.length>110000)throw new Error("Invalid or oversized WebP: "+key);
  writeFileSync("public/art/cap-"+key+".webp",bytes);
  console.log(key,output.width,output.height,bytes.length);
 }
}finally{await browser.close()}
