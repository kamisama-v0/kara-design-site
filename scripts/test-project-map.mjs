import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {existsSync,mkdirSync} from "node:fs";
const {CHROME_PATH,TEST_ORIGIN="http://127.0.0.1:5180"}=process.env;
const executablePath=[CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(x=>x&&existsSync(x));
const browser=await chromium.launch({executablePath,args:["--no-first-run"]});
mkdirSync(".qa",{recursive:true});
try {
  for (const [width,height,theme] of [[1440,950,"light"],[390,844,"dark"],[320,700,"light"]]) {
    const p=await browser.newPage({viewport:{width,height},colorScheme:theme,hasTouch:width<600,reducedMotion:"reduce"});
    const errs=[],req=[];p.on("pageerror",e=>errs.push(String(e)));p.on("request",r=>req.push(r.url()));
    await p.goto(TEST_ORIGIN+"/");
    const launcher=p.getByRole("link",{name:"Explore the project map"});
    await launcher.waitFor();
    assert.equal(await p.locator(".km-board").count(),0,"homepage has no map");
    assert.ok(!req.some(s=>/\/assets\/projectMap-/.test(s)),"homepage does not load map bundle");
    await launcher.click();
    await p.waitForURL("**/project-map/");
    await p.getByRole("heading",{level:1,name:"The work, mapped."}).waitFor();
    const map=p.locator("#project-map");
    const board=map.locator(".km-board");
    await board.waitFor();
    await p.getByRole("button",{name:"Dark mode"}).waitFor();
    await p.evaluate(()=>document.fonts.ready);
    await board.screenshot({path:".qa/project-map-"+width+".png"});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await p.locator("html").getAttribute("data-theme"),theme);
    assert.equal(await map.getByRole("heading",{name:"Kara UI",exact:true}).count(),1);
    const client=map.getByRole("button",{name:"Client work"});
    if (width<600) await client.tap(); else {await client.focus();await p.keyboard.press("Enter");}
    assert.equal(await map.getByRole("heading",{name:"Norzein Akbar",exact:true}).count(),1);
    assert.equal(await map.getByRole("link",{name:"Visit the website"}).getAttribute("href"),"https://norzein-akbar.netlify.app/");
    assert.equal(await map.locator('[data-pin="ui"]').getAttribute("data-muted"),"true");
    if (width>=600) await map.locator('[data-pin="kls"] rect').click();
    else await map.getByRole("button",{name:/03 KLS Bali/}).tap();
    assert.equal(await map.getByRole("link",{name:"Find the archive"}).getAttribute("href"),"/#kls-title");
    await map.getByRole("link",{name:"Find the archive"}).click();
    await p.waitForURL("**/#kls-title");
    await p.locator("#kls-title").waitFor();
    await p.waitForFunction(()=>document.querySelector("#kls-title").getBoundingClientRect().top<innerHeight);
    await p.goBack();
    await p.waitForURL("**/project-map/");
    await map.getByRole("button",{name:"Kara lab"}).click();
    await map.getByRole("button",{name:/04 From Ground Up/}).click();
    assert.equal(await map.getByRole("heading",{name:"From Ground Up",exact:true}).count(),1);
    assert.ok(!req.some(s=>s.endsWith("house.glb")));
    await map.getByRole("link",{name:"Open the 3D study"}).click();
    await p.waitForURL("**/from-ground-up/");
    await p.getByRole("heading",{level:1,name:/From/}).waitFor();
    await p.goto(TEST_ORIGIN+"/project-map/");
    await p.getByRole("link",{name:"Back to Selected Work"}).click();
    await p.waitForURL("**/#work");
    await p.getByRole("heading",{name:"Selected work."}).waitFor();
    assert.deepEqual(errs,[]);
    console.log(width,theme,"deep link, client filters, pins, existing archive, real 3D route, no overflow");
    await p.close();
  }
} finally {await browser.close();}
