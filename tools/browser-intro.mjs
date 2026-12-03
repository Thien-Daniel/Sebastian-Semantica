import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {launchBrowser} from './browser-runtime.mjs';
import {startLocalServer} from './local-server.mjs';
import {projectRoot} from './public-build.mjs';

const out=path.join(projectRoot,'reports/mobile-intro');await fs.mkdir(out,{recursive:true});
const app=await startLocalServer(),browser=await launchBrowser(),results=[];let failure;
try{
  for(const viewport of [{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
    const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:2}),page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[];
    page.on('pageerror',error=>errors.push(error.message));await page.goto(app.url,{waitUntil:'networkidle'});
    const states=[],state=async label=>{const snapshot=await page.evaluate(()=>({scene:activeScene,y:scrollY,locked:document.documentElement.classList.contains('intro-locked'),rootOverflow:getComputedStyle(document.documentElement).overflow,bodyPosition:getComputedStyle(document.body).position,bodyHeight:document.body.clientHeight,viewportHeight:innerHeight,quickNavVisible:document.querySelector('#quickNav')?.classList.contains('on')}));states.push({label,...snapshot});return snapshot;};
    const gesture=async(from,to,{hold=false}={})=>{
      const x=viewport.width*.5;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:viewport.height*from}]});
      for(let i=1;i<=7;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:viewport.height*(from+(to-from)*i/7)}]});await page.waitForTimeout(30);}
      if(!hold)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(100);
    };
    const initial=await state('scene-1-initial');assert.equal(initial.bodyPosition,'fixed');assert.equal(initial.rootOverflow,'hidden');
    await gesture(.72,.24);await gesture(.25,.7);const first=await state('scene-1-after-native-swipes');assert.equal(first.scene,1);assert.equal(first.y,0);assert.ok(first.locked);
    await page.locator('#primaryGoBtn').tap();await page.waitForFunction(()=>activeScene===2);await state('scene-2');
    // Request entry during the scene-2 title animation; the gesture must queue once without scrolling.
    await gesture(.72,.28);const queued=await state('scene-2-early-upward-swipe');assert.equal(queued.y,0);assert.ok(queued.locked);
    await page.waitForFunction(()=>activeScene===3,{},{timeout:6500});const bridge=await state('workspace-bridge');assert.ok(bridge.locked);assert.equal(bridge.y,0);
    // Native panning and its inertia must remain blocked while the letters are arriving.
    await gesture(.72,.2,{hold:true});await page.waitForTimeout(3500);const held=await state('bridge-finished-finger-still-down');assert.ok(held.locked);assert.equal(held.y,0);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForFunction(()=>!document.documentElement.classList.contains('intro-locked'));
    const ready=await state('workspace-ready');assert.equal(ready.y,0);assert.equal(ready.bodyPosition,'relative');assert.equal(ready.quickNavVisible,false);
    await page.waitForFunction(()=>document.querySelector('#vortex-layer.is-ready')&&document.getElementById('vortex').width>1,{},{timeout:10000});await page.screenshot({path:path.join(out,`${viewport.width}x${viewport.height}-hero.png`)});
    await gesture(.72,.2);const scrolled=await state('workspace-native-swipe');assert.ok(scrolled.y>30,'Workspace should scroll after unlock');
    assert.deepEqual(errors,[]);results.push({viewport,states,pageErrors:errors});await context.close();
  }
  // Skip must release the same lock from either intro scene without a delayed re-entry.
  for(const scene of [1,2]){
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage();await page.goto(app.url,{waitUntil:'networkidle'});if(scene===2)await page.locator('#primaryGoBtn').tap();await page.locator('#intro-skip').tap();await page.waitForFunction(()=>activeScene===3&&!document.documentElement.classList.contains('intro-locked'));assert.equal(await page.evaluate(()=>scrollY),0);await context.close();
  }
}catch(error){failure=String(error.stack||error);console.error(failure);process.exitCode=1;}
finally{
  const report={pass:!failure,method:'Real headless Chrome mobile emulation with CDP native touch gestures, not synthetic DOM touch events',browserVersion:browser.version(),sourceSha256:createHash('sha256').update(await fs.readFile(path.join(projectRoot,'index.html'))).digest('hex'),results,skipBothScenesChecked:!failure,physicalDeviceVerified:false,safariVerified:false,error:failure||null};await fs.writeFile(path.join(out,'summary.json'),JSON.stringify(report,null,2)+'\n');await browser.close();await app.close();console.log(`${report.pass?'PASS':'FAIL'}: mobile intro evidence in ${out}`);
}
