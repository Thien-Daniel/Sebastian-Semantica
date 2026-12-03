import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {launchBrowser} from './browser-runtime.mjs';
import {startLocalServer} from './local-server.mjs';
import {projectRoot} from './public-build.mjs';

const out=path.join(projectRoot,'reports/browser-ui');await fs.mkdir(out,{recursive:true});
const app=await startLocalServer(),browser=await launchBrowser(),results=[];
let failure;
try{
  for(const viewport of [{width:1440,height:960},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
    const mobile=viewport.width<768||(viewport.width<=1023&&viewport.height<=520),context=await browser.newContext({viewport}),page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    // Observe the real WAAPI callbacks rather than estimating arrival with wall-clock sleeps.
    await page.addInitScript(()=>{
      window.__arrivalEvidence=[];const animate=Element.prototype.animate;
      Element.prototype.animate=function(...args){const animation=animate.apply(this,args);if(this.classList.contains('nav-spark')){
        const index=[...this.parentElement.children].indexOf(this);
        animation.addEventListener('finish',()=>requestAnimationFrame(()=>{
          const link=document.querySelectorAll('#quickNav .quick-nav-links > a')[index];
          window.__arrivalEvidence.push({index,time:performance.now(),assembled:link.classList.contains('is-assembled'),halo:!!link.querySelector('.tab-impact'),opacity:getComputedStyle(link).opacity});
        }));
      }return animation;};
    });
    await page.goto(app.url,{waitUntil:'networkidle'});await page.locator('#intro-skip').click();
    await page.waitForFunction(()=>!document.documentElement.classList.contains('intro-locked')&&document.querySelector('#main-content').style.display!=='none');
    await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';window.scrollTo({top:innerHeight*.8,behavior:'instant'});});
    if(!mobile)await page.waitForFunction(()=>window.__arrivalEvidence.length===6,{},{timeout:10000});else await page.waitForTimeout(350);
    const arrivals=await page.evaluate(()=>window.__arrivalEvidence);if(mobile)assert.deepEqual(arrivals,[]);else{assert.deepEqual(arrivals.map(a=>a.index),[0,1,2,3,4,5]);assert.ok(arrivals.every(a=>a.assembled&&a.halo&&Number(a.opacity)===1),JSON.stringify(arrivals));}
    await page.waitForFunction(()=>!document.querySelector('.nav-spark-layer,.tab-impact'));
    const nav=await page.locator('#quickNav').boundingBox();if(mobile){assert.equal(nav,null);assert.equal(await page.locator('#quickNav').getAttribute('aria-hidden'),'true');assert.equal(await page.locator('.nav-spark,.tab-impact').count(),0);}else{assert.ok(nav&&nav.x>=0&&nav.x+nav.width<=viewport.width+1);assert.equal(await page.locator('#quickNav').getAttribute('aria-hidden'),'false');}
    const aside=await page.evaluate(()=>Object.fromEntries(['navTop','navList','navOverlay','scrollRuler'].map(id=>[id,getComputedStyle(document.getElementById(id)).display])));
    if(mobile)assert.ok(Object.values(aside).every(display=>display==='none'));
    await page.screenshot({path:path.join(out,`${viewport.width}x${viewport.height}-navigation.png`)});
    // A jump across several tabs must retain the selected destination, including reverse clicks.
    for(const id of ['demo','options','demo']){
      if(mobile)await page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),id);else await page.locator(`#quickNav .quick-nav-links > a[href="#${id}"]`).click();
      await page.waitForFunction(id=>Math.abs(scrollY-Math.min(document.documentElement.scrollHeight-innerHeight,Math.max(0,document.getElementById(id).getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(document.getElementById(id)).scrollMarginTop))))<4,id,{timeout:8000});
      if(!mobile)assert.equal(await page.locator(`#quickNav .quick-nav-links > a[href="#${id}"]`).getAttribute('aria-current'),'location');
    }
    await page.locator('#demo-model-chip').click();const row=page.locator('#demo-menu [role=option]').filter({hasText:'Heavy Thinking'});await row.hover();
    const menu=await page.locator('#demo-menu').boundingBox(),marker=await page.locator('#demo-menu > .menu-liquid').boundingBox();assert.ok(marker.x>=menu.x-1&&marker.x+marker.width<=menu.x+menu.width+1);assert.ok(marker.y>=menu.y-1&&marker.y+marker.height<=menu.y+menu.height+1);
    await page.screenshot({path:path.join(out,`${viewport.width}x${viewport.height}-menu.png`)});
    const before=await page.evaluate(()=>scrollY);await page.mouse.wheel(0,180);await page.waitForTimeout(300);const after=await page.evaluate(()=>scrollY);assert.ok(after>before,'Wheel over model menu must continue scrolling the page');
    // Repeat over the answer body, which previously captured wheel scrolling.
    await page.keyboard.press('Escape');await page.locator('#demo-plain').scrollIntoViewIfNeeded();const answer=await page.locator('#demo-plain').boundingBox();await page.mouse.move(answer.x+answer.width/2,answer.y+Math.min(30,answer.height/2));const beforeAnswer=await page.evaluate(()=>scrollY);await page.mouse.wheel(0,160);await page.waitForTimeout(300);assert.ok(await page.evaluate(()=>scrollY)>beforeAnswer);
    assert.deepEqual(errors,[]);results.push({viewport,mobile,arrivals,aside,nav,menu,marker,wheelMenu:{before,after},pageErrors:errors});await context.close();
  }
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),page=await context.newPage();await page.goto(app.url,{waitUntil:'networkidle'});await page.locator('#intro-skip').click();await page.evaluate(()=>scrollTo({top:900,behavior:'instant'}));assert.equal(await page.locator('#quickNav').getAttribute('aria-hidden'),'true');assert.equal(await page.locator('.nav-spark,.tab-impact').count(),0);await context.close();
}catch(error){failure=String(error.stack||error);console.error(failure);process.exitCode=1;}
finally{
  const report={pass:!failure,method:'Actual headless Chrome over local HTTP; browser layout, WAAPI completion, native wheel and accessibility state',browserVersion:browser.version(),sourceSha256:createHash('sha256').update(await fs.readFile(path.join(projectRoot,'index.html'))).digest('hex'),results,reducedMotionChecked:!failure,error:failure||null,physicalDeviceVerified:false,fpsGpuVerified:false};
  await fs.writeFile(path.join(out,'summary.json'),JSON.stringify(report,null,2)+'\n');await browser.close();await app.close();console.log(`${report.pass?'PASS':'FAIL'}: browser evidence in ${out}`);
}
