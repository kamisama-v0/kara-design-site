import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright-core';
const origin=process.env.TEST_ORIGIN || 'http://127.0.0.1:5180';
const path=origin+'/from-ground-up/';
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p));
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']});
const active=p=>p.locator('.gu-chapters button[aria-current=step]');
async function at(p,n){
  await p.evaluate(n=>{
    const strip=document.querySelector('.gu-travel');
    const stage=document.querySelector('.gu-stage');
    const page=n<=.50?n/.50:n<=.81?1+(n-.50)/.31:2+(n-.81)/.19; scrollTo(0,(strip.offsetHeight-stage.offsetHeight)*page/3);
  },n);
}
async function assertPhase(p,word){
  await p.waitForFunction(word=>document.querySelector('.gu-chapters button[aria-current=step]')?.textContent?.includes(word),word);
}
mkdirSync('.qa',{recursive:true});
try{
  for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:568}]){
    const p=await browser.newPage({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500,deviceScaleFactor:1});
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    const r=await p.goto(path,{waitUntil:'networkidle'}); assert.equal(r.status(),200);
    assert.equal(await p.title(),'From Ground Up — Kara Design');
    await p.locator('.gu-board[data-render="3d"]').waitFor({timeout:25000});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.ok((await p.locator('.gu-viewport').boundingBox()).height>100);
    await at(p,.12); await assertPhase(p,'Ground');
    const beginning=await p.locator('.gu-canvas').screenshot();
    await at(p,.44); await assertPhase(p,'Frame');
    await at(p,.67); await assertPhase(p,'Shell');
    await at(p,1); await assertPhase(p,'Light');
    const end=await p.locator('.gu-canvas').screenshot();
    assert.notDeepEqual(beginning,end,'construction must change the actual graphics');
    await p.screenshot({path:'.qa/ground-up-'+viewport.width+'-finished.png'});
    await at(p,.44); await assertPhase(p,'Frame');
    await p.getByRole('button',{name:/04 Light/}).focus(); await p.keyboard.press('Enter'); await assertPhase(p,'Light');
    await p.getByRole('button',{name:'Back to ground'}).click(); await assertPhase(p,'Ground');
    assert.deepEqual(errors,[]);
    console.log(viewport.width+': WebGL, forward/reverse scroll and stage controls pass');
    await p.close();
  }
  const p=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}});
  const loads=[];
  p.on('request',r=>loads.push(r.url()));
  await p.goto(path,{waitUntil:'networkidle'});
  await p.getByRole('button',{name:/04 Light/}).click();await assertPhase(p,'Light');
  await p.locator('.gu-still').evaluate(img=>img.decode());
  assert.ok(!loads.some(url=>url.endsWith('house.glb'))); assert.equal(await p.locator('.gu-board').getAttribute('data-render'),'still');
  await p.close();
  const f=await browser.newPage({viewport:{width:800,height:640}});
  await f.route('**/art/ground-up/house.glb',r=>r.abort());
  await f.goto(path,{waitUntil:'networkidle'});
  await f.getByRole('button',{name:/03 Shell/}).click();await assertPhase(f,'Shell');
  await f.locator('.gu-still').evaluate(img=>img.decode());
  assert.equal(await f.locator('.gu-board').getAttribute('data-render'),'still');
  await f.close();
  const main=await browser.newPage();
  const mainRequests=[];
  main.on('request',r=>mainRequests.push(r.url()));
  await main.goto(origin,{waitUntil:'networkidle'});
  await main.getByRole('button',{name:'Explore in 3D'}).waitFor();
  assert.ok(!mainRequests.some(url=>url.endsWith('/house.glb')||url.includes('ground-up-scene')));
  console.log('Reduced motion, asset-failure fallback and homepage isolation pass.');
}finally{await browser.close()}