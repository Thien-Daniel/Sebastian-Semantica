import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {launchBrowser} from './browser-runtime.mjs';
import {startLocalServer} from './local-server.mjs';
import {projectRoot} from './public-build.mjs';

const out=path.join(projectRoot,'reports/ideographs');await fs.mkdir(out,{recursive:true});
const app=await startLocalServer(),results=[];let failure;
try {
  for(const engine of ['chromium','webkit']){
    const browser=await launchBrowser({engine});
    try{
      const context=await browser.newContext({viewport:{width:1440,height:960}}),page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));await page.route('https://**',r=>r.abort());
      await page.goto(app.url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>document.querySelector('#greetingContainer .char-in'));
      await page.evaluate(async()=>{await document.fonts.load('900 128px "Semantica Intro SC"','你好');clearGreetingTimers();greetingContainer.replaceChildren();displayGreeting({text:'你好',lang:'zh'});clearGreetingTimers();});
      await page.waitForFunction(()=>!document.getElementById('greetingContainer').getAnimations({subtree:true}).some(a=>a.playState==='running'));
      await page.waitForTimeout(500);
      await page.locator('#greetingContainer [lang="zh"] .char-item').first().hover();
      await page.waitForFunction(()=>document.querySelector('.stroke-fragment-overlay'));
      await page.evaluate(()=>{document.querySelector('#greetingContainer .char-item').classList.add('char-out');});
      await page.waitForFunction(()=>!document.querySelector('.stroke-fragment-overlay'),{},{timeout:4000});
      assert.equal(await page.locator('#greetingContainer .is-stroke-split').count(),0,'Changing greeting removes its stationary fragment canvas');
      await page.locator('#intro-skip').click();await page.waitForFunction(()=>activeScene===3&&!document.documentElement.classList.contains('intro-locked'));
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForFunction(()=>!document.getElementById('heroTitle').getAnimations({subtree:true}).some(a=>a.playState==='running'));
      await page.waitForTimeout(2500);
      const glyph=page.locator('#heroTitle .title-ink').first(),before=await glyph.boundingBox(),text=await page.locator('#heroTitle').textContent();
      await page.mouse.move(before.x+before.width*.48,before.y+before.height*.53);
      await page.waitForFunction(()=>document.querySelector('.stroke-fragment-overlay'));
      await page.waitForTimeout(420);
      const split=await page.evaluate(()=>({pieces:[...document.querySelectorAll('.stroke-fragment-overlay')].map(c=>Number(c.dataset.pieces)),hidden:document.querySelector('#heroTitle .title-ink').classList.contains('is-stroke-split'),wholeTransform:getComputedStyle(document.querySelector('#heroTitle .title-ink')).transform,canvases:[...document.querySelectorAll('.stroke-fragment-overlay')].map(c=>({width:c.width,height:c.height,pointerEvents:getComputedStyle(c).pointerEvents}))}));
      assert.ok(split.pieces[0]>=2,'Actual strokes must separate, not just the whole character');assert.equal(split.hidden,true);assert.equal(split.wholeTransform,'none');assert.ok(split.canvases.every(c=>c.pointerEvents==='none'));
      const after=await glyph.boundingBox();assert.deepEqual(after,before,'Fragment animation must not move layout');
      await page.screenshot({path:path.join(out,`${engine}-header-split.png`)});
      const next=await page.locator('#heroTitle .title-ink').nth(1).boundingBox();await page.mouse.move(next.x+next.width*.5,next.y+next.height*.5);await page.waitForTimeout(80);
      assert.ok(await page.locator('.stroke-fragment-overlay').count()>=2,'Adjacent glyphs return softly while the next glyph separates');
      await page.mouse.move(20,20);await page.waitForFunction(()=>!document.querySelector('.stroke-fragment-overlay'),{},{timeout:5000});
      assert.equal(await page.locator('#heroTitle').textContent(),text);assert.equal(await page.locator('.is-stroke-split').count(),0);
      await page.locator('#demo-src').scrollIntoViewIfNeeded();await page.waitForTimeout(300);
      const sourceText=await page.locator('#demo-src').textContent();await page.locator('#demo-src').hover();
      const sample=page.locator('#demo-src .stroke-glyph').first();await sample.hover();await page.waitForFunction(()=>document.querySelector('.stroke-fragment-overlay'));assert.equal(await page.locator('#demo-src').textContent(),sourceText);
      await page.screenshot({path:path.join(out,`${engine}-demo-split.png`)});
      const y=await page.evaluate(()=>scrollY);await page.mouse.wheel(0,400);await page.waitForTimeout(350);assert.ok(await page.evaluate(()=>scrollY)>y,'Hover must not trap page scrolling');assert.equal(await page.locator('.stroke-fragment-overlay').count(),0);
      await page.emulateMedia({reducedMotion:'reduce'});await sample.hover();assert.equal(await page.locator('.stroke-fragment-overlay').count(),0);
      assert.deepEqual(errors,[]);results.push({engine,pass:true,split,layoutStable:true,softReturn:true,pageScroll:true,reducedMotion:true,pageErrors:errors});await context.close();
      const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),mp=await mobile.newPage();await mp.route('https://**',r=>r.abort());await mp.goto(app.url,{waitUntil:'domcontentloaded'});await mp.locator('#intro-skip').tap();await mp.waitForFunction(()=>!document.documentElement.classList.contains('intro-locked'));await mp.locator('#heroTitle').tap();assert.equal(await mp.locator('.stroke-fragment-overlay').count(),0);results.push({engine,mobile:true,pass:true,noTouchFragmentCanvas:true});await mobile.close();
    }finally{await browser.close();}
  }
}catch(error){failure=String(error.stack||error);console.error(failure);process.exitCode=1;}
finally{await fs.writeFile(path.join(out,'summary.json'),JSON.stringify({pass:!failure,sourceSha256:createHash('sha256').update(await fs.readFile(path.join(projectRoot,'index.html'))).digest('hex'),scriptSha256:createHash('sha256').update(await fs.readFile(path.join(projectRoot,'vendor/ideograph-magnet.js'))).digest('hex'),method:'Real Chrome/WebKit desktop and mobile emulation; blocked external requests; actual glyph components, layout, soft return, scrolling and reduced motion',results,error:failure||null,physicalDeviceVerified:false},null,2)+'\n');await app.close();console.log(`${failure?'FAIL':'PASS'}: ideograph evidence in ${out}`);}
