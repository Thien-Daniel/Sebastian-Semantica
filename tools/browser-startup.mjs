import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {launchBrowser} from './browser-runtime.mjs';
import {startLocalServer} from './local-server.mjs';
import {projectRoot} from './public-build.mjs';

const out=path.join(projectRoot,'reports/startup');await fs.mkdir(out,{recursive:true});
const app=await startLocalServer(),results=[];let failure;
try{
  for(const engine of ['chromium','webkit']){
    const browser=await launchBrowser({engine});
    try{
      const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[],requests=[];
      page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>requests.push(request.url()));
      // Hold fonts until the greeting is visible: prove independence without a machine-specific timing threshold.
      let releaseFonts,fontsServed=false;const fontGate=new Promise(resolve=>{releaseFonts=resolve;});
      await page.route('https://fonts.googleapis.com/**',async route=>{await fontGate;fontsServed=true;await route.fulfill({contentType:'text/css',body:''}).catch(()=>{});});
      await page.route('https://images.dmca.com/**',route=>route.abort());
      if(engine==='chromium'){const session=await context.newCDPSession(page);await session.send('Emulation.setCPUThrottlingRate',{rate:4});}
      await page.addInitScript(()=>{
        window.__firstGreeting=null;
      const check=()=>{const node=document.querySelector('#greetingContainer .char-in');if(node&&getComputedStyle(node).opacity==='1'&&node.getBoundingClientRect().width>0){window.__firstGreeting={ms:performance.now(),text:node.parentElement.textContent,domState:document.readyState,workspaceReady:window.__semanticaWorkspaceReady,glyphCount:node.parentElement.children.length,fontFamily:getComputedStyle(node).fontFamily,embeddedFontLoaded:document.fonts.check('900 64px \"Semantica Intro Latin\"','Hello')};}else requestAnimationFrame(check);};requestAnimationFrame(check);
      });
      await page.goto(app.url,{waitUntil:'domcontentloaded',timeout:45000});await page.waitForFunction(()=>window.__firstGreeting!==null,{},{timeout:15000});
      const greeting=await page.evaluate(()=>window.__firstGreeting),paints=await page.evaluate(()=>performance.getEntriesByType('paint').map(e=>({name:e.name,ms:e.startTime})));
      assert.equal(fontsServed,false,'Greeting must appear before fonts are delivered');assert.equal(greeting.workspaceReady,false,'Greeting must precede workspace initialization');assert.equal(greeting.glyphCount,5);assert.match(greeting.fontFamily,/Semantica Intro Latin/);assert.equal(greeting.embeddedFontLoaded,true);
      await page.waitForFunction(()=>document.querySelector('#greetingContainer [lang=vi] .char-in')&&getComputedStyle(document.querySelector('#greetingContainer [lang=vi] .char-in')).opacity==='1',{},{timeout:10000});
      assert.equal(await page.evaluate(()=>window.__semanticaWorkspaceReady),false,'Greeting cycle must continue without booting the workspace');
      const bundledFonts=await page.evaluate(async()=>{const pairs=[['Latin','Hello Xin chào'],['SC','你好'],['JP','こんにちは'],['KR','안녕하세요'],['Thai','สวัสดี'],['Devanagari','नमस्ते']];return Promise.all(pairs.map(async([name,text])=>{const faces=await document.fonts.load('900 64px \"Semantica Intro '+name+'\"',text);return{name,loaded:faces.length>0&&faces.every(f=>f.status==='loaded')};}));});assert.ok(bundledFonts.every(f=>f.loaded));
      releaseFonts();assert.match(greeting.text,/Hello/);assert.ok(!requests.some(url=>url.includes('cdn.tailwindcss.com')));await page.screenshot({path:path.join(out,engine+'-scene-1.png')});
      await page.locator('#intro-skip').tap();await page.waitForFunction(()=>!document.documentElement.classList.contains('intro-locked'));await page.evaluate(()=>scrollTo({top:900,behavior:'instant'}));
      assert.equal(await page.locator('#quickNav').getAttribute('aria-hidden'),'true');assert.equal(await page.locator('.nav-spark,.tab-impact').count(),0);assert.equal(await page.locator('#typewriter-text .copy-char-anchor').count(),0);
      await page.locator('#style-proof').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.getElementById('style-proof').classList.contains('active'));
      assert.equal(await page.locator('script[src="./vendor/gsap.min.js"]').count(),0);assert.deepEqual(errors,[]);
      results.push({engine,browserVersion:browser.version(),cpuSlowdown:engine==='chromium'?4:1,fontsHeldUntilGreeting:true,independentGreetingCycle:true,bundledFonts,greeting,paints,noCdnRuntime:true,noMobileTabOrSparks:true,noMobileCopyGlyphs:true,noMobileGsap:true,pageErrors:errors});await context.close();
      for(const intent of ['skip','enter']){
        const earlyContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),early=await earlyContext.newPage();await early.route('https://**',route=>route.abort());
        await early.addInitScript(intent=>document.addEventListener('DOMContentLoaded',()=>{
          window.__earlyIntentBeforeReady=!window.__semanticaWorkspaceReady;
          if(intent==='skip')document.getElementById('intro-skip').click();else{
            document.getElementById('primaryGoBtn').click();
            for(const [type,y]of [['touchstart',600],['touchmove',400],['touchend',0]]){const e=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'touches',{value:type==='touchend'?[]:[{clientX:180,clientY:y}]});document.body.dispatchEvent(e);}
          }
        },{once:true}),intent);
        await early.goto(app.url,{waitUntil:'domcontentloaded'});await early.waitForFunction(()=>activeScene===3&&!document.documentElement.classList.contains('intro-locked'),{},{timeout:12000});assert.equal(await early.evaluate(()=>window.__earlyIntentBeforeReady),true);assert.equal(await early.evaluate(()=>scrollY),0);await earlyContext.close();
      }
    }finally{await browser.close();}
  }
}catch(error){failure=String(error.stack||error);console.error(failure);process.exitCode=1;}
finally{
  await fs.writeFile(path.join(out,'summary.json'),JSON.stringify({pass:!failure,sourceSha256:createHash('sha256').update(await fs.readFile(path.join(projectRoot,'index.html'))).digest('hex'),method:'Real Chrome/WebKit mobile emulation; pending remote font CSS; Chrome CPU throttled 4x; original staggered Hello then Xin chào before any workspace boot; six actual embedded font faces loaded',results,error:failure||null,physicalDeviceVerified:false},null,2)+'\n');await app.close();console.log(`${failure?'FAIL':'PASS'}: startup evidence in ${out}`);
}
