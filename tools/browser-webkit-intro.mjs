import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {launchBrowser} from './browser-runtime.mjs';
import {startLocalServer} from './local-server.mjs';
import {projectRoot} from './public-build.mjs';

const out=path.join(projectRoot,'reports/webkit-intro');await fs.mkdir(out,{recursive:true});
const app=await startLocalServer(),browser=await launchBrowser({engine:'webkit'}),results=[];let failure;
try{
  for(const viewport of [{width:390,height:844},{width:320,height:568},{width:844,height:390},{width:820,height:1180}]){
    const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:2}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(app.url,{waitUntil:'networkidle'});
    const state=()=>page.evaluate(()=>({scene:activeScene,y:scrollY,locked:document.documentElement.classList.contains('intro-locked'),position:getComputedStyle(document.body).position,rootOverflow:getComputedStyle(document.documentElement).overflow}));
    // WebKit Playwright exposes native taps but no native multi-step touch swipe or wheel API in mobile mode.
    // Dispatch touch events only for handler verification; native keyboard scrolling is tested separately.
    const touch=(type,x,y)=>page.evaluate(({type,x,y})=>{const points=type==='touchend'?[]:[{identifier:1,target:document.body,clientX:x,clientY:y}],event=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(event,'touches',{value:points});document.body.dispatchEvent(event);return event.defaultPrevented;},{type,x,y});
    const before=await state();assert.equal(before.position,'fixed');assert.equal(before.rootOverflow,'hidden');
    await page.mouse.move(viewport.width*.5,viewport.height*.5);await page.keyboard.press('PageDown');await page.waitForTimeout(150);assert.equal((await state()).y,0);
    await touch('touchstart',180,500);assert.equal(await touch('touchmove',180,200),true);await touch('touchend',0,0);assert.equal((await state()).scene,1);
    await page.locator('#primaryGoBtn').tap();await touch('touchstart',180,500);assert.equal(await touch('touchmove',180,400),true);await touch('touchend',0,0);const queued=await state();assert.equal(queued.scene,2);assert.equal(queued.y,0);
    await page.waitForFunction(()=>activeScene===3,{},{timeout:6500});await page.keyboard.press('PageDown');await page.waitForTimeout(150);const bridge=await state();assert.equal(bridge.y,0);assert.ok(bridge.locked);
    await page.waitForFunction(()=>!document.documentElement.classList.contains('intro-locked'),{},{timeout:6500});const ready=await state();assert.equal(ready.position,'relative');assert.equal(ready.y,0);
    await page.waitForFunction(()=>document.querySelector('#vortex-layer.is-ready'),{},{timeout:10000});await page.screenshot({path:path.join(out,`${viewport.width}x${viewport.height}-hero.png`)});
    await touch('touchstart',180,500);assert.equal(await touch('touchmove',180,200),false);await touch('touchend',0,0);await page.keyboard.press('PageDown');await page.waitForTimeout(250);const after=await state();assert.ok(after.y>30,'Native keyboard scroll should resume in workspace');assert.deepEqual(errors,[]);results.push({viewport,before,queued,bridge,ready,after,pageErrors:errors});await context.close();
  }
}catch(error){failure=String(error.stack||error);console.error(failure);process.exitCode=1;}
finally{
  const report={pass:!failure,method:'Playwright WebKit on Windows with mobile viewport; native tap/keyboard plus synthetic DOM touch-handler checks. Not real iOS native swipes or Safari browser chrome.',browserVersion:browser.version(),sourceSha256:createHash('sha256').update(await fs.readFile(path.join(projectRoot,'index.html'))).digest('hex'),results,physicalDeviceVerified:false,safariVerified:false,error:failure||null,references:['https://playwright.dev/docs/browsers','https://bugs.webkit.org/show_bug.cgi?id=240859']};await fs.writeFile(path.join(out,'summary.json'),JSON.stringify(report,null,2)+'\n');await browser.close();await app.close();console.log(`${report.pass?'PASS':'FAIL'}: WebKit intro evidence in ${out}`);
}
