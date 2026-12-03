import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {launchBrowser} from './browser-runtime.mjs';
import {startLocalServer} from './local-server.mjs';
import {projectRoot} from './public-build.mjs';

const out=path.join(projectRoot,'reports/intro-entrance');
await fs.mkdir(out,{recursive:true});
const sourceSha256=createHash('sha256').update(await fs.readFile(path.join(projectRoot,'index.html'))).digest('hex');
const results=[],earlySkipCases=[],reducedMotionCases=[];let app,failure;
try{
  app=await startLocalServer();
  for(const engine of ['chromium','webkit']){
    const browser=await launchBrowser({engine});
    try{
      for(const viewport of [{width:390,height:844},{width:1440,height:960}]){
        const mobile=viewport.width<768,context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile}),page=await context.newPage();
        const result={engine,browserVersion:browser.version(),viewport,pageErrors:[]};results.push(result);
        page.on('pageerror',error=>result.pageErrors.push(error.message));
        await page.route('https://**',route=>route.abort());
        await page.addInitScript(()=>{
          const p=window.__introEntrance={samples:[],readyEvents:[],readyAdditions:0,clears:0,radialGradients:0,imageDraws:0,atlasGradients:0,frames:[],current:null,collect:false,sources:[],stop:false};
          const proto=CanvasRenderingContext2D.prototype;
          for(const name of ['clearRect','createRadialGradient','drawImage']){
            const original=proto[name];
            proto[name]=function(...args){
              if(this.canvas.id==='fxCanvas'){
                if(name==='clearRect'){
                  p.clears++;
                  if(p.collect&&p.current)p.frames.push(p.current);
                  p.current={at:performance.now(),radialGradients:0,imageDraws:0,atlasDraws:0};
                }else if(name==='createRadialGradient'){
                  p.radialGradients++;if(p.current)p.current.radialGradients++;
                }else{
                  p.imageDraws++;if(p.current){p.current.imageDraws++;if(args[0]?.id==='introBlobAtlas')p.current.atlasDraws++;}
                  if(args[0]&&!p.sources.includes(args[0]))p.sources.push(args[0]);
                }
              }else if(name==='createRadialGradient'&&this.canvas.id==='introBlobAtlas')p.atlasGradients++;
              return Reflect.apply(original,this,args);
            };
          }
          let attached=false;
          const attach=()=>{
            const root=document.documentElement;if(!root||attached)return;attached=true;
            new MutationObserver(records=>{
              for(const record of records){
                if(!(record.oldValue||'').split(/\s+/).includes('intro-fx-ready')&&root.classList.contains('intro-fx-ready')){
                  p.readyAdditions++;p.readyEvents.push({at:performance.now(),clears:p.clears,imageDraws:p.imageDraws,lastFrame:p.current?{...p.current}:null});
                }
              }
            }).observe(root,{attributes:true,attributeFilter:['class'],attributeOldValue:true});
          };
          attach();const rootObserver=new MutationObserver(()=>{attach();if(attached)rootObserver.disconnect();});rootObserver.observe(document,{childList:true});
          const alpha=node=>node?Number(getComputedStyle(node).opacity):0;
          const sample=()=>{
            if(p.stop)return;
            const canvas=document.getElementById('fxCanvas'),glow=document.getElementById('fxGlow');
            if(canvas){p.samples.push({at:performance.now(),canvas:alpha(canvas),glow:alpha(glow),ready:document.documentElement.classList.contains('intro-fx-ready')});if(p.samples.length>1600)p.samples.shift();}
            requestAnimationFrame(sample);
          };requestAnimationFrame(sample);
        });
        try{
          await page.goto(app.url,{waitUntil:'commit'});
          await page.waitForFunction(()=>window.__introEntrance.samples.some(s=>s.canvas>.12&&s.canvas<.85),{},{timeout:20000});
          result.midpoint=await page.evaluate(()=>window.__introEntrance.samples.at(-1));
          await page.screenshot({path:path.join(out,`${engine}-${viewport.width}x${viewport.height}-midpoint.png`)});
          await page.waitForFunction(()=>{
            const s=window.__introEntrance.samples.at(-1);return s?.ready&&s.canvas>=.995&&s.glow>=.995;
          },{},{timeout:12000});
          const entrance=await page.evaluate(()=>{
            const p=window.__introEntrance;return{samples:p.samples.slice(),readyAdditions:p.readyAdditions,readyEvents:p.readyEvents,atlasGradients:p.atlasGradients,sourceCount:p.sources.length,settled:p.samples.at(-1),transition:getComputedStyle(document.getElementById('fxCanvas')).transitionDuration};
          });
          assert.equal(entrance.samples[0].canvas,0,'Canvas must remain hidden until a complete frame exists');
          assert.ok(entrance.samples.some(s=>s.canvas>0&&s.canvas<1),'Entrance must contain intermediate opacity samples');
          assert.equal(await page.locator('#intro-ambient').count(),0,'Restored scene 1 must not add an ambient placeholder');
          assert.ok(entrance.transition.split(',').every(value=>Number.parseFloat(value)<=.5),'Opening fade must not introduce a long wait');
          assert.equal(entrance.readyAdditions,1,'Entrance starts once');
          assert.ok(entrance.readyEvents[0]?.clears>=1&&entrance.readyEvents[0]?.imageDraws>=12,'Reveal follows a complete blob frame');
          result.entrance=entrance;
          await page.screenshot({path:path.join(out,`${engine}-${viewport.width}x${viewport.height}-settled.png`)});
          await page.waitForFunction(()=>document.documentElement.classList.contains('intro-fx-settled'),{},{timeout:8000});

          const changeAt=await page.evaluate(()=>{const at=performance.now();document.documentElement.classList.toggle('dark');return at;});
          await page.waitForTimeout(220);
          await page.setViewportSize({width:viewport.width+(mobile?16:-16),height:viewport.height});
          await page.waitForTimeout(350);
          const afterChanges=await page.evaluate(at=>({readyAdditions:window.__introEntrance.readyAdditions,samples:window.__introEntrance.samples.filter(s=>s.at>=at)}),changeAt);
          result.themeResizeSamples=afterChanges;
          assert.equal(afterChanges.readyAdditions,1,'Theme and resize must not restart entrance');
          assert.ok(afterChanges.samples.length&&afterChanges.samples.every(s=>s.canvas>=.99&&s.glow>=.99),'Visible canvases must not fade in again after theme/resize');
          result.afterThemeAndResize={readyAdditions:afterChanges.readyAdditions,minCanvasOpacity:Math.min(...afterChanges.samples.map(s=>s.canvas)),minGlowOpacity:Math.min(...afterChanges.samples.map(s=>s.glow))};

          await page.evaluate(()=>{const p=window.__introEntrance;p.frames=[];p.current=null;p.collect=true;});
          await page.waitForFunction(()=>window.__introEntrance.frames.length>=8,{},{timeout:7000});
          const steady=await page.evaluate(()=>{const p=window.__introEntrance;p.collect=false;return{frames:p.frames.slice(0,8),sourceCount:p.sources.length,atlasGradients:p.atlasGradients};});
          assert.ok(steady.frames.every(frame=>frame.radialGradients===0),'Steady scene 1 must not rebuild radial gradients on the main canvas');
          assert.ok(steady.frames.every(frame=>frame.imageDraws===12),'Steady scene 1 draws twelve cached blob images per frame');
          result.steady=steady;

          await page.locator('#intro-skip').click();
          await page.waitForFunction(()=>document.getElementById('fxCanvas').width===1&&document.getElementById('fxGlow').width===1,{},{timeout:15000});
          const retiredAt=await page.evaluate(()=>performance.now());await page.waitForTimeout(1300);
          const retired=await page.evaluate(at=>{
            const p=window.__introEntrance;p.stop=true;
            return{readyAdditions:p.readyAdditions,canvases:['fxCanvas','fxGlow'].map(id=>{const c=document.getElementById(id);return{id,width:c.width,height:c.height,inlineOpacity:c.style.opacity,display:getComputedStyle(c).display};}),atlasSources:p.sources.filter(source=>source.id==='introBlobAtlas').map(source=>({width:source.width,height:source.height})),lateSamples:p.samples.filter(s=>s.at>=at)};
          },retiredAt);
          assert.ok(retired.canvases.every(c=>c.width===1&&c.height===1&&c.inlineOpacity==='0'&&c.display==='none'),'Skip retires hidden canvas buffers');
          assert.ok(retired.atlasSources.every(source=>source.width===1&&source.height===1),'Retire cached atlas pixels when present');
          assert.ok(retired.lateSamples.every(s=>s.canvas===0&&s.glow===0),'Pending entrance work cannot resurrect canvases after Skip');
          assert.equal(retired.readyAdditions,1);assert.deepEqual(result.pageErrors,[]);result.retired=retired;result.pass=true;
        }finally{await context.close();}
      }
      {
        const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage();
        const result={engine,browserVersion:browser.version(),pageErrors:[]};earlySkipCases.push(result);
        page.on('pageerror',error=>result.pageErrors.push(error.message));await page.route('https://**',route=>route.abort());
        await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
          const root=document.documentElement,p=window.__earlyIntroSkip={clickedBeforeReady:!root.classList.contains('intro-fx-ready'),workspaceReadyAtClick:window.__semanticaWorkspaceReady,readyAdditions:0,events:[]};
          new MutationObserver(records=>{
            for(const record of records)if(!(record.oldValue||'').split(/\s+/).includes('intro-fx-ready')&&root.classList.contains('intro-fx-ready')){p.readyAdditions++;p.events.push({at:performance.now(),type:'ready'});}
          }).observe(root,{attributes:true,attributeFilter:['class'],attributeOldValue:true});
          document.getElementById('intro-skip').click();
        },{once:true}));
        try{
          await page.goto(app.url,{waitUntil:'domcontentloaded'});
          assert.equal(await page.evaluate(()=>window.__earlyIntroSkip.clickedBeforeReady),true,'Race case must click Skip before the canvas entrance becomes ready');
          await page.waitForFunction(()=>document.getElementById('fxCanvas').width===1&&document.getElementById('fxGlow').width===1,{},{timeout:15000});
          const read=()=>page.evaluate(()=>({at:performance.now(),readyAdditions:window.__earlyIntroSkip.readyAdditions,ready:document.documentElement.classList.contains('intro-fx-ready'),settled:document.documentElement.classList.contains('intro-fx-settled'),canvases:['fxCanvas','fxGlow'].map(id=>{const node=document.getElementById(id);return{id,width:node.width,height:node.height,opacity:Number(getComputedStyle(node).opacity),inlineOpacity:node.style.opacity,display:getComputedStyle(node).display};})}));
          result.retired=await read();await page.waitForTimeout(1400);result.afterLateCallbacks=await read();
          assert.equal(result.afterLateCallbacks.readyAdditions,result.retired.readyAdditions,'Early Skip must not receive a late entrance-ready addition');
          assert.equal(result.afterLateCallbacks.ready,result.retired.ready,'Early Skip must not resurrect the ready state');
          assert.equal(result.afterLateCallbacks.settled,result.retired.settled,'A canceled settle timer must not change the root after retirement');
          assert.ok(result.afterLateCallbacks.canvases.every(node=>node.width===1&&node.height===1&&node.opacity===0&&node.inlineOpacity==='0'&&node.display==='none'),'Early Skip keeps both canvases hidden and retired after pending callbacks');
          result.request=await page.evaluate(()=>window.__earlyIntroSkip);assert.deepEqual(result.pageErrors,[]);result.pass=true;
        }finally{await context.close();}
      }
      {
        const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),page=await context.newPage();
        const result={engine,browserVersion:browser.version(),pageErrors:[]};reducedMotionCases.push(result);
        page.on('pageerror',error=>result.pageErrors.push(error.message));await page.route('https://**',route=>route.abort());
        try{
          await page.goto(app.url,{waitUntil:'commit'});
          await page.waitForFunction(()=>document.documentElement.classList.contains('intro-fx-ready'),{},{timeout:20000});
          await page.waitForFunction(()=>['fxCanvas','fxGlow'].every(id=>Number(getComputedStyle(document.getElementById(id)).opacity)>=.995),{},{timeout:7000});
          result.visible=await page.evaluate(()=>['fxCanvas','fxGlow'].map(id=>{const node=document.getElementById(id),style=getComputedStyle(node);return{id,opacity:Number(style.opacity),transitionDuration:style.transitionDuration,transitionDelay:style.transitionDelay,width:node.width,height:node.height};}));
          assert.ok(result.visible.every(node=>node.transitionDuration.split(',').every(duration=>Number.parseFloat(duration)===0)),'Reduced motion disables every canvas transition duration');
          assert.ok(result.visible.every(node=>node.opacity>=.995&&node.width>1&&node.height>1),'Reduced motion still shows the completed canvas frame');
          await page.locator('#intro-skip').click();
          await page.waitForFunction(()=>document.getElementById('fxCanvas').width===1&&document.getElementById('fxGlow').width===1,{},{timeout:15000});
          result.retired=await page.evaluate(()=>['fxCanvas','fxGlow'].map(id=>{const node=document.getElementById(id);return{id,width:node.width,height:node.height,opacity:Number(getComputedStyle(node).opacity),display:getComputedStyle(node).display};}));
          assert.ok(result.retired.every(node=>node.width===1&&node.height===1&&node.opacity===0&&node.display==='none'),'Reduced-motion Skip retires both buffers');
          assert.deepEqual(result.pageErrors,[]);result.pass=true;
        }finally{await context.close();}
      }
    }finally{await browser.close();}
  }
  assert.equal(createHash('sha256').update(await fs.readFile(path.join(projectRoot,'index.html'))).digest('hex'),sourceSha256,'Source changed while the test was running');
}catch(error){failure=String(error.stack||error);console.error(failure);process.exitCode=1;}
finally{
  await fs.writeFile(path.join(out,'summary.json'),JSON.stringify({pass:!failure,sourceSha256,method:'Actual Chrome/WebKit over local HTTP; remote resources aborted; RAF opacity samples, root-ready mutations, canvas call instrumentation, early-Skip race and reduced-motion contexts',results,earlySkipCases,reducedMotionCases,error:failure||null,physicalDeviceVerified:false,fpsGpuVerified:false},null,2)+'\n');
  if(app)await app.close();console.log(`${failure?'FAIL':'PASS'}: intro entrance evidence in ${out}`);
}
