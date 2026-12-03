import { Window } from 'happy-dom';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const html=fs.readFileSync(path.join(project,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!m[1].includes('src=')&&!m[1].includes('application/ld+json')).map(m=>m[1].includes('data-workspace-boot')?m[2].replace(/^\s*window\.__semanticaBootQueue\.push\(function\(\)\{\s*/, '').replace(/\n\}\);\s*$/, ''):m[2]);
function fixture(reduced=false,fine=false,markup=html,viewport={width:1440,height:960}){
  const {width,height}=viewport;
  const w=new Window({width,height,settings:{enableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,enableCSSFileLoading:false,enableImageFileLoading:false,suppressInsecureJavaScriptEnvironmentWarning:true}});
  w.document.write(markup.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,''));
  // Most unit cases start in the workspace. Intro gesture tests explicitly restore its lock.
  w.document.documentElement.classList.remove('intro-locked');
  // HappyDOM 21 treats comma-separated media alternatives as AND. Normalize
  // only this test window's rules to a matching branch (browser semantics: OR).
  const nativeMatch=w.matchMedia.bind(w),mediaAlternatives=[];
  const collectMedia=rules=>{for(const rule of rules){if(rule.media?.mediaText.includes(','))mediaAlternatives.push({rule,queries:rule.media.mediaText.split(',')});if(rule.cssRules)collectMedia(rule.cssRules);}};
  for(const sheet of w.document.styleSheets)collectMedia(sheet.cssRules);
  const normalizeMedia=()=>mediaAlternatives.forEach(({rule,queries})=>{rule.media.mediaText=queries.find(query=>nativeMatch(query).matches)||'not all';});
  normalizeMedia();w.addEventListener('resize',normalizeMedia);
  const metrics={scrolls:[],jumps:[],curveCalls:0,pathStrokes:0,pathBuilds:0,rectReads:0,canvasResets:0,textMeasurements:0,drawImages:0,drawSources:new Set(),rafCallbacks:0,record:false,lines:[],glyphs:[],particleAnimations:0,impactAnimations:0,animationRecords:[]};
  Object.defineProperty(w.document,'fonts',{value:{ready:Promise.resolve()}});
  let now=0,id=0;const jobs=new Map();
  const queue=(fn,ms=0,interval=0,raf=false)=>{const key=++id;jobs.set(key,{fn,due:now+Math.max(raf?16:0,Number(ms)||0),interval,raf});return key;};
  w.setTimeout=(fn,ms,...args)=>queue(()=>fn(...args),ms);w.setInterval=(fn,ms)=>queue(fn,ms,Math.max(1,ms));
  w.clearTimeout=w.clearInterval=key=>jobs.delete(key);w.requestAnimationFrame=fn=>queue(fn,16,0,true);w.cancelAnimationFrame=w.clearTimeout;
  w.requestIdleCallback=fn=>queue(()=>fn({didTimeout:false,timeRemaining:()=>4}),16);w.cancelIdleCallback=w.clearTimeout;
  Object.defineProperty(w.performance,'now',{value:()=>now,configurable:true});
  const resizers=[],intersections=[];w.IntersectionObserver=class{constructor(fn){this.fn=fn;}observe(target){intersections.push({observer:this,target});}unobserve(){}disconnect(){}};w.ResizeObserver=class{constructor(fn){resizers.push(fn);}observe(){}disconnect(){}};w.MutationObserver=class{observe(){}disconnect(){}};
  w.matchMedia=q=>({matches:q.includes('prefers-reduced-motion')?(q.includes('no-preference')?!reduced:reduced):q.includes('pointer: fine')&&fine,addEventListener(){},removeEventListener(){}});
  Object.defineProperties(w,{innerWidth:{value:width,writable:true},innerHeight:{value:height,writable:true},scrollY:{value:0,writable:true}});w.scrollTo=(options)=>{metrics.scrolls.push(options);w.scrollY=options?.top||0;w.dispatchEvent(new w.Event('scroll'));};w.CSS.supports=()=>false;Object.defineProperty(w.document.documentElement,'scrollHeight',{get:()=>1700+w.document.querySelectorAll('[data-section-label]').length*1100+Number(w.document.getElementById('options').dataset.testShift||0)});
  let animations=0;
  w.HTMLElement.prototype.animate=function(frames,options){animations++;if(this.classList.contains('nav-spark'))metrics.particleAnimations++;if(this.classList.contains('tab-impact'))metrics.impactAnimations++;const record={target:this,frames,options,cancelled:false};metrics.animationRecords.push(record);let timer;const a={cancel(){record.cancelled=true;jobs.delete(timer);},pause(){},play(){},onfinish:null};const opts=typeof options==='number'?{duration:options}:options;timer=queue(()=>{if(!record.cancelled)a.onfinish?.();},(opts?.duration||0)+(opts?.delay||0));return a;};
  const rect=(left=0,top=0,width=100,height=24)=>({left,top,width,height,right:left+width,bottom:top+height,x:left,y:top});
  w.HTMLElement.prototype.getBoundingClientRect=function(){
    metrics.rectReads++;
    if(this.id==='hero'||this.id==='vortex')return rect(0,0,width,height);
    if(this.id==='heroTitle')return rect(180,250,1080,100);
    if(this.classList.contains('footer-glyph-anchor')){const i=[...this.parentElement.children].indexOf(this);return rect(width*.05+i*width*.1,height*.7,width*.1,height*.3);}
    if(this.classList.contains('footer-wordmark'))return rect(0,height*.7,width,height*.3);
    if(this.classList.contains('scroll-ruler-track'))return rect(1388,250,32,420);
    if(this.classList.contains('toc-link')){
      const i=Number(this.parentElement.dataset.i),mobile=width<768||(width<=1023&&height<=520);
      if(mobile){const size=Math.min(240,width-100),right=width-64;return this.closest('#navList')?rect(right-size,height-14-w.document.querySelectorAll('[data-section-label]').length*29+i*29,size,26):rect(right-size,90+i*21,size,18);}
      return this.closest('#navList')?rect(1160,760+i*24,240,16):rect(1100,62+i*28,252,20);
    }
    if(this.matches('.wd,.ver')&&this.parentElement?.matches('h1')){const i=[...this.parentElement.children].indexOf(this);return this.closest('#navMeasure')?rect(1100+i*60,26,i===1?20:90,20):rect(200+i*300,250,i===1?90:300,100);}
    if(this.classList.contains('u')){const p=this.closest('#navMeasure'),group=this.closest('h1, #navOverlay'),i=group?[...group.querySelectorAll('.u')].indexOf(this):0;return p?rect(1050+i*15,18,14,20):rect(200+i*55,250,50,80);}
    return rect();
  };
  w.HTMLElement.prototype.scrollIntoView=function(options){metrics.jumps.push({id:this.id,options});};
  Object.defineProperties(w.HTMLElement.prototype,{offsetWidth:{get(){if(this.matches('.quick-nav-links > a'))return 24+this.textContent.length*7;return this.classList.contains('semantica-letter')?50:16;}},offsetHeight:{get(){return this.classList.contains('semantica-letter')?80:24;}},offsetLeft:{get(){if(this.parentElement?.classList.contains('quick-nav-links')){let x=0;for(const link of this.parentElement.children){if(link===this)break;if(link.tagName==='A')x+=link.offsetWidth;}return x;}return this.parentElement?[...this.parentElement.children].indexOf(this)*10:0;}},offsetTop:{get(){if(this.getAttribute('role')==='option'&&this.parentElement?.id==='demo-menu')return 6+[...this.parentElement.querySelectorAll('[role=option]')].indexOf(this)*(height<520?44:64);if(this.classList.contains('boundary-label'))return this.parentElement.parentElement.offsetTop-26;if(!this.id)return 0;const n=[...w.document.querySelectorAll('[data-section-label]')].findIndex(section=>section===this);return n<0?0:1100+n*1100+Number(this.dataset.testShift||0);}},clientWidth:{get(){return this===w.document.documentElement||this===w.document.body?width:Math.min(520,width-64);}},clientHeight:{get(){return 420;}},scrollWidth:{configurable:true,get(){return this.classList.contains('quick-nav-links')?[...this.querySelectorAll(':scope > a')].reduce((total,link)=>total+link.offsetWidth,0):0;}}});
  for(const name of ['width','height']){const d=Object.getOwnPropertyDescriptor(w.HTMLCanvasElement.prototype,name);Object.defineProperty(w.HTMLCanvasElement.prototype,name,{...d,set(value){if(this.id==='vortex'||this.id==='vortexGlow')metrics.canvasResets++;d.set.call(this,value);}});}
  const contexts=new WeakMap();
  w.HTMLCanvasElement.prototype.getContext=function(){if(contexts.has(this))return contexts.get(this);const canvas=this;let transform=[];const ctx=new Proxy({measureText:()=>{metrics.textMeasurements++;return{width:8};}},{get(o,key){if(key in o)return o[key];if(String(key).startsWith('create'))return()=>({addColorStop(){}});return(...args)=>{if(key==='setTransform')transform=args;if((canvas.id==='vortex'||canvas.id==='vortexGlow')&&key==='quadraticCurveTo')metrics.curveCalls++;if(key==='stroke'&&args[0])metrics.pathStrokes++;if(key==='drawImage'&&canvas.id==='vortex'){metrics.drawImages++;metrics.drawSources.add(args[0]);if(metrics.record)metrics.glyphs.push([...transform]);}if(metrics.record&&(key==='moveTo'||key==='lineTo'||key==='quadraticCurveTo')&&(canvas.id==='vortex'||canvas.id==='vortexGlow'))metrics.lines.push({canvas:canvas.id,key,point:args});};},set(o,key,value){o[key]=value;return true;}});contexts.set(this,ctx);return ctx;};
  w.eval(scripts.find(script=>script.includes('window.__semanticaMotion=')));
  return{w,metrics,cachePaths(){w.Path2D=class{constructor(){metrics.pathBuilds++;this.points=[];}moveTo(...args){this.points.push(args);}quadraticCurveTo(...args){this.points.push(args);}lineTo(...args){this.points.push(args);}};},get pendingRafs(){return[...jobs.values()].filter(j=>j.raf).length;},intersect(target,visible){intersections.filter(x=>x.target===target).forEach(({observer})=>observer.fn([{target,isIntersecting:visible,boundingClientRect:target.getBoundingClientRect()}],observer));},resize(){resizers.forEach(fn=>fn([]));},get now(){return now;},get animations(){return animations;},advance(ms){const end=now+ms;let guard=0;while(true){let next=null,key;for(const [k,j]of jobs)if(j.due<=end&&(!next||j.due<next.due)){next=j;key=k;}if(!next)break;if(++guard>30000)throw Error('Timer loop did not settle');now=next.due;jobs.delete(key);if(next.interval)jobs.set(key,{...next,due:now+next.interval});if(next.raf)metrics.rafCallbacks++;next.fn(next.raf?now:undefined);}now=end;},async close(){await w.happyDOM.abort();w.close();}};
}
const moduleCode=scripts.find(s=>s.includes('const cv = $(\'vortex\')'));
const getGlitch=()=>html.slice(html.indexOf('        // ---------- Scene 2: brief glyph scramble'),html.indexOf('        function goToScene2()'));
async function glitchTest(){
  const f=fixture(),{w}=f;w.activeScene=2;w.semanticaLetters=w.document.querySelectorAll('.semantica-letter');w.semanticaTitleWrapper=w.document.getElementById('semanticaTitleWrapper');w.eval(getGlitch());
  w.eval('startScene2Glitch()');f.advance(500);assert.ok([...w.semanticaLetters].some(e=>e.classList.contains('is-scrambling')));
  f.advance(2200);assert.ok([...w.semanticaLetters].some(e=>e.classList.contains('is-scrambling')),'Glitch should still run near 3 seconds');
  f.advance(350);assert.equal([...w.semanticaLetters].map(e=>e.textContent).join(''),'SEMANTICA');assert.equal(w.document.querySelectorAll('.is-scrambling').length,0);
  w.eval('startScene2Glitch()');f.advance(600);w.eval('stopScene2Glitch()');w.activeScene=3;f.advance(8000);assert.equal([...w.semanticaLetters].map(e=>e.textContent).join(''),'SEMANTICA');await f.close();
  const r=fixture(true);r.w.activeScene=2;r.w.semanticaLetters=r.w.document.querySelectorAll('.semantica-letter');r.w.semanticaTitleWrapper=r.w.document.getElementById('semanticaTitleWrapper');r.w.eval(getGlitch());r.w.eval('startScene2Glitch()');r.advance(1000);assert.equal(r.w.document.querySelectorAll('.is-scrambling').length,0);await r.close();
}
async function navTest(){
  const f=fixture(),{w}=f;w.activeScene=3;w.goToMainSite=()=>{};w.eval(moduleCode);w.__heroEnter(null);f.advance(2000);
  const overlay=w.document.getElementById('navOverlay'),list=w.document.getElementById('navList'),source=[...list.querySelectorAll('a')],done=w.document.getElementById('navDone'),targets=[...done.querySelectorAll('a')],groups=[...overlay.querySelectorAll('.flight-group')],count=f.animations;
  assert.equal(w.document.getElementById('navRuler'),null);assert.ok(w.document.getElementById('scrollRuler').classList.contains('on'),'Number rail and named TOC must appear together');assert.equal(w.document.querySelectorAll('#scrollRuler .scroll-ruler-stop').length,7);assert.equal(groups.length,13);assert.ok(groups.every((el,i)=>parseFloat(el.style.getPropertyValue('--flight-start'))===12+i*8));assert.equal(source.length,6);assert.equal(targets.length,6);assert.ok(list.classList.contains('on'));
  const order=['options','style-proof','guide','demo','notice','donate'],labels=['Dịch thuật','Kiểm chứng văn phong','Hướng dẫn sử dụng','So sánh với Vanilla model','Lưu ý sử dụng','Tri ân'];
  assert.deepEqual([...w.document.querySelectorAll('[data-section-label]')].map(section=>section.id),order,'Sections must follow the requested reading order in the document');
  assert.deepEqual(source.map(link=>link.getAttribute('href')),order.map(id=>'#'+id));
  assert.deepEqual(targets.map(link=>link.getAttribute('aria-label')),labels);
  assert.deepEqual([...w.document.querySelectorAll('.section-boundary .boundary-label')].map(label=>label.textContent),labels);
  const stops=[...w.document.querySelectorAll('.scroll-ruler-stop')];
  assert.deepEqual(stops.map(stop=>stop.getAttribute('aria-label')),['Semantica',...labels]);
  for(const i of [0,1,2,3,4,5,4,3,2,1,0]){
    w.scrollY=1200+i*1100;const reads=f.metrics.rectReads;w.dispatchEvent(new w.Event('scroll'));f.advance(32);
    assert.equal(f.metrics.rectReads,reads,'Section changes must reuse cached geometry');
    assert.equal(targets[i].getAttribute('aria-current'),'location');assert.equal(stops[i+1].getAttribute('aria-current'),'location');
    stops[i+1].click();assert.equal(f.metrics.jumps.at(-1).id,order[i]);
  }
  assert.equal(w.document.querySelector('#use-tabs .ut-tab.is-on').dataset.u,'1');
  assert.match(w.document.getElementById('use-chat').textContent,/Lite/);
  const pluginTab=w.document.querySelector('#use-tabs [data-u="0"]');pluginTab.click();
  assert.match(w.document.getElementById('use-chat').textContent,/đang chờ cập nhật/);assert.equal(w.document.querySelector('#use-chat .bub'),null);
  w.document.querySelector('#use-tabs [data-u="1"]').click();
  assert.doesNotMatch(w.document.querySelector('#guide .gd-steps').textContent,/Cuộn xuống/);
  assert.equal(w.document.querySelector('#notice .box-shake-1 p').textContent.includes('**'),false,'HTML warning emphasis must not expose Markdown markers');
  let sample;
  for(const y of [5000,2000,0,120,0,120,0]){w.scrollY=y;const reads=f.metrics.rectReads;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.equal(f.metrics.rectReads,reads,'Scroll must not measure layout');assert.deepEqual([...list.querySelectorAll('a')],source);assert.deepEqual([...done.querySelectorAll('a')],targets);if(y===120){const state=groups.map(e=>e.style.transform).join('|');assert.doesNotMatch(state,/NaN|Infinity/);if(sample)assert.equal(state,sample);sample=state;}}
  assert.equal(f.animations-f.metrics.particleAnimations-f.metrics.impactAnimations,count,'Scroll reversal must not relaunch title animations');assert.equal(overlay.style.visibility,'hidden');assert.equal(w.document.getElementById('heroTitle').style.opacity,'1');assert.ok(targets.every(a=>a.parentElement.style.visibility==='hidden'));
  w.scrollY=450;w.dispatchEvent(new w.Event('scroll'));f.advance(32);const letters=[...targets[0].children],original=[...source[0].children];assert.equal(letters[0].style.opacity,'0');assert.equal(letters.at(-1).style.opacity,'1','Rightmost character must leave first');assert.equal(original[0].style.opacity,'1');assert.equal(original.at(-1).style.opacity,'0');
  for(const span of letters){const dx=Number(span.style.transform.match(/translate3d\(([^p]+)px/)[1]);assert.ok(1100+span.offsetLeft+span.offsetWidth/2+dx>w.innerWidth*.7,'Character flight must stay in the right-hand column');}
  const stable=letters.map(e=>e.style.transform);w.document.getElementById('options').dataset.testShift='400';f.resize();f.advance(180);assert.equal(w.scrollY,450,'Expanding content must not scroll the page');assert.notDeepEqual(letters.map(e=>e.style.transform),stable);w.document.getElementById('options').dataset.testShift='0';f.resize();f.advance(180);assert.deepEqual(letters.map(e=>e.style.transform),stable);
  source[2].click();assert.equal(f.metrics.jumps.at(-1).id,'guide');source[3].dispatchEvent(new w.KeyboardEvent('keydown',{key:' ',bubbles:true}));assert.equal(f.metrics.jumps.at(-1).id,'demo');
  w.scrollY=1200;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.equal(targets[0].tabIndex,0);assert.equal(targets[0].getAttribute('aria-current'),'location');assert.equal(source[0].tabIndex,-1);assert.equal(source[0].parentElement.style.visibility,'hidden');targets[0].click();assert.equal(f.metrics.jumps.at(-1).id,'options');
  w.scrollY=0;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.ok(targets.every(a=>a.tabIndex===-1));assert.ok(source.every(a=>a.tabIndex===0&&a.parentElement.style.visibility==='visible'));const track=w.document.querySelector('.scroll-ruler-track');track.dispatchEvent(new w.KeyboardEvent('keydown',{key:'End',bubbles:true}));f.advance(32);assert.equal(w.scrollY,w.document.documentElement.scrollHeight-w.innerHeight);assert.equal(track.getAttribute('aria-valuenow'),'100');assert.equal([...w.document.querySelectorAll('.scroll-ruler-stop')].at(-1).getAttribute('aria-current'),'location');track.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Home',bubbles:true}));f.advance(32);assert.equal(w.scrollY,0);w.document.querySelectorAll('.scroll-ruler-stop')[3].click();assert.equal(f.metrics.jumps.at(-1).id,'guide');track.dispatchEvent(new w.PointerEvent('pointerdown',{pointerId:1,button:0,clientY:460,bubbles:true}));assert.equal(w.scrollY,(w.document.documentElement.scrollHeight-w.innerHeight)/2);const dragReads=f.metrics.rectReads;for(let i=0;i<10;i++)track.dispatchEvent(new w.PointerEvent('pointermove',{pointerId:1,clientY:500,bubbles:true}));assert.equal(f.metrics.rectReads,dragReads);f.advance(32);track.dispatchEvent(new w.PointerEvent('pointerup',{pointerId:1,clientY:500,bubbles:true}));assert.ok(w.scrollY>(w.document.documentElement.scrollHeight-w.innerHeight)/2);await f.close();
  const native=fixture(),nw=native.w;nw.CSS.supports=()=>true;nw.activeScene=3;nw.goToMainSite=()=>{};nw.eval(moduleCode);nw.__heroEnter(null);native.advance(2000);nw.scrollY=120;nw.dispatchEvent(new nw.Event('scroll'));native.advance(32);assert.ok(nw.document.getElementById('navOverlay').classList.contains('native-flight'));for(const group of nw.document.querySelectorAll('.flight-group')){assert.equal(group.style.transform,'');assert.ok(group.style.getPropertyValue('--flight-x'));}await native.close();
  const reduced=fixture(true),rw=reduced.w;rw.activeScene=3;rw.goToMainSite=()=>{};rw.eval(moduleCode);rw.__heroEnter(null);reduced.advance(2000);rw.scrollY=500;rw.dispatchEvent(new rw.Event('scroll'));reduced.advance(32);assert.ok([...rw.document.querySelector('#navDone a').children].every(el=>el.style.opacity==='0'),'Reduced motion must skip partial character flight');rw.scrollY=1200;rw.dispatchEvent(new rw.Event('scroll'));reduced.advance(32);assert.ok([...rw.document.querySelector('#navDone a').children].every(el=>el.style.opacity==='1'));await reduced.close();
}
async function threeAnchorTocTest(){
  const code=moduleCode.replace(/\}\)\(\);\s*$/,'window.__tocProbe={rows:()=>rowGeometry,pose:(q,t)=>({...tocPose(q,t)}),tops:()=>tops,extent:()=>scrollExtent};})();');
  for(const viewport of [{width:1440,height:960},{width:320,height:568},{width:360,height:640},{width:390,height:844},{width:430,height:932},{width:667,height:375},{width:844,height:390}]){
    const f=fixture(false,false,html,viewport),{w}=f;w.activeScene=3;w.goToMainSite=()=>{};w.eval(code);w.__heroEnter(null);f.advance(2000);
    const probe=w.__tocProbe,rows=probe.rows(),tops=probe.tops(),targets=[...w.document.querySelectorAll('#navDone .toc-link')],source=[...w.document.querySelectorAll('#navList .toc-link')];
    if(viewport.width<=767||(viewport.width<=1023&&viewport.height<=520)){
      for(const selector of ['#navTop','#navList','#navOverlay','#scrollRuler'])assert.equal(w.getComputedStyle(w.document.querySelector(selector)).display,'none');
      w.scrollY=1400;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.ok(!w.document.querySelector('#navDone .is-travelling'),'Hidden mobile letters should not animate');await f.close();continue;
    }
    assert.equal(w.getComputedStyle(source[0]).position,'relative','Glyph offsets must be relative to their own link rather than a wider list row');
    for(const row of rows){
      for(const q of row){
        const start=probe.pose(q,0),end=probe.pose(q,1);
        assert.equal(start.x,q.sx);assert.equal(start.y,q.sy);assert.equal(Math.abs(start.angle),0);assert.equal(end.x,q.tx);assert.equal(end.y,q.ty);assert.equal(Math.abs(end.angle),0);assert.equal(end.scale,1);
        const enter=probe.pose(q,.2),mid=probe.pose(q,.5),exit=probe.pose(q,.8);
        assert.ok(enter.y>mid.y&&mid.y>exit.y,'The middle leg must travel vertically upwards');
        for(const pose of [enter,mid,exit]){assert.equal(pose.x,q.laneX);assert.equal(pose.angle,-90);}
        for(let step=0;step<=100;step++){
          const pose=probe.pose(q,step/100);assert.ok(Object.values(pose).every(Number.isFinite));
          assert.ok(pose.x>=0&&pose.x<=viewport.width-24,'Flight must stay inside the right edge and clear the number rail: '+JSON.stringify({viewport,pose,sx:q.sx,tx:q.tx,lane:q.laneX,step}));
          assert.ok(pose.angle>=-90&&pose.angle<=0);assert.ok(pose.y>=0&&pose.y<=viewport.height,'Flight must remain within the viewport');
        }
        for(const t of [.2,.8]){
          const before=probe.pose(q,t-1e-6),after=probe.pose(q,t+1e-6);
          assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<.05,'Corners must not jump between segments');assert.ok(Math.abs(before.angle-after.angle)<.01);
        }
      }
    }
    const row=rows[0],q=row.at(-1),start=tops[0]-q.sourceY,end=Math.min(probe.extent(),tops[0]-q.targetY),samples=new Map(),linksBefore=targets.slice();
    for(const p of [0,.1,.3,.5,.7,.9,1,.9,.7,.5,.3,.1,0]){
      const reads=f.metrics.rectReads;w.scrollY=start+(end-start)*p;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.equal(f.metrics.rectReads,reads);
      const transforms=[...targets[0].children].map(span=>span.style.transform).join('|');
      if(samples.has(p))assert.equal(transforms,samples.get(p),'Reverse scroll must retrace the same path');else samples.set(p,transforms);
      assert.ok([...w.document.querySelectorAll('#navDone .toc-link')].every((link,i)=>link===linksBefore[i]),'Keep the same TOC rows throughout the flight');
      if(p===.5)assert.ok([...targets[0].children].some(span=>span.style.transform.includes('rotate(-90deg)')),'Letters should visibly turn sideways at the middle anchor');
      if(p===1)assert.ok(!targets[0].querySelector('.is-travelling'),'Release compositor hints after docking');
    }
    assert.ok(!w.document.querySelector('#navDone .is-travelling'),'Release moving glyphs on reverse exit');assert.ok(!w.document.querySelector('#navDone .is-in-transit'),'Restore the pending row on reverse exit');await f.close();
  }
}
async function queuedEntryTest(){
  const f=fixture(),{w}=f;w.activeScene=2;w.__s2since=0;let called=0;w.goToMainSite=()=>{called++;w.activeScene=3;};w.eval(moduleCode);
  w.document.getElementById('scrollHint').click();w.document.getElementById('scrollHint').click();f.advance(3050);assert.equal(called,0);f.advance(100);assert.equal(called,1);f.advance(3400);assert.equal(called,1);assert.equal(w.document.documentElement.classList.contains('lock-scroll'),false);await f.close();
}
async function introTouchLockTest(){
  assert.match(html,/<html[^>]*class="[^"]*intro-locked/,'Lock must exist before scripts/CDN load');
  const f=fixture(),{w}=f,root=w.document.documentElement;root.classList.add('intro-locked');w.activeScene=1;let entered=0;
  w.goToMainSite=()=>{entered++;w.activeScene=3;};w.eval(moduleCode);
  const touch=(type,points)=>{const event=new w.Event(type,{bubbles:true,cancelable:true});Object.defineProperty(event,'touches',{value:points.map(([clientX,clientY])=>({clientX,clientY}))});w.document.body.dispatchEvent(event);return event;};
  assert.equal(w.getComputedStyle(w.document.body).position,'fixed');
  touch('touchstart',[[180,600]]);assert.equal(touch('touchmove',[[180,180]]).defaultPrevented,true);touch('touchend',[]);f.advance(4000);assert.equal(entered,0,'Scene 1 swipes cannot enter workspace');
  w.activeScene=2;w.__s2since=f.now;
  touch('touchstart',[[180,200]]);touch('touchmove',[[180,500]]);touch('touchend',[]);
  touch('touchstart',[[300,500]]);touch('touchmove',[[80,470]]);touch('touchend',[]);
  touch('touchstart',[[120,500],[220,500]]);assert.equal(touch('touchmove',[[110,460],[230,460]]).defaultPrevented,false);touch('touchend',[]);f.advance(4000);assert.equal(entered,0,'Reverse/horizontal swipes and pinch must not queue entry');
  w.__s2since=f.now;touch('touchstart',[[180,600]]);assert.equal(touch('touchmove',[[180,530]]).defaultPrevented,true);f.advance(3000);assert.equal(entered,0);assert.ok(root.classList.contains('intro-locked'));f.advance(150);assert.equal(entered,1);assert.equal(w.scrollY,0);f.advance(3400);assert.ok(root.classList.contains('intro-locked'),'Finish the initiating finger gesture before unlocking');
  touch('touchcancel',[]);assert.ok(!root.classList.contains('intro-locked'));assert.ok(!root.classList.contains('lock-scroll'));assert.equal(w.scrollY,0);assert.equal(touch('touchmove',[[180,300]]).defaultPrevented,false);const wheel=new w.WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true});w.document.body.dispatchEvent(wheel);assert.equal(wheel.defaultPrevented,false);assert.equal(entered,1);await f.close();
}
async function themeTest(){
  const f=fixture(),{w}=f;let called=0,skipped=0;w.document.startViewTransition=update=>{called++;update();return{ready:Promise.reject(new Error('Skipped snapshot')),finished:Promise.resolve(),skipTransition(){skipped++;}};};
  const start=html.indexOf('        // 1. CHUYỂN ĐỔI DARK/LIGHT MODE'),end=html.indexOf('        // 2. LOGIC INTRO',start);w.eval(html.slice(start,end));const b=w.document.getElementById('theme-toggle');
  for(let i=0;i<3;i++)b.click();assert.equal(called,3);assert.equal(skipped,2);assert.equal(w.document.documentElement.classList.contains('dark'),false);assert.equal(w.localStorage.getItem('theme'),'light');
  assert.equal(w.document.documentElement.classList.contains('theme-fade'),false);w.document.startViewTransition=undefined;b.click();assert.equal(w.document.documentElement.classList.contains('dark'),true);f.advance(32);await Promise.resolve();assert.equal(w.document.documentElement.classList.contains('theme-switching'),false);await f.close();
}
async function responseFxTest(){
  const f=fixture(),{w}=f;let code=scripts.find(s=>s.includes('const D = {'));
  code=code.replace(/\}\)\(\);\s*$/,'window.__demoTest = { state: () => fxState }; })();');w.eval(code);
  assert.ok(!w.document.querySelector('.answer-flare'),'Remove the bright answer overlay');
  w.document.getElementById('demo-send').click();f.advance(650);assert.equal(w.__demoTest.state().released,null);assert.equal(w.document.getElementById('demo-sem').classList.contains('is-thinking'),true);
  let guard=0;const sem=w.document.getElementById('demo-sem');while(!sem.classList.contains('is-ready')&&guard++<600){assert.equal(w.__demoTest.state().released,null,'Colour wave expanded during reasoning');f.advance(16);}
  assert.ok(sem.classList.contains('is-ready'));assert.ok(w.__demoTest.state().released!==null);assert.equal(w.__demoTest.state().answered,null);assert.equal(w.document.querySelector('#out-sem .reply-chunk.on'),null);
  while(!sem.classList.contains('is-typing')&&guard++<650)f.advance(16);
  assert.ok(w.__demoTest.state().answered!==null);assert.equal(sem.classList.contains('is-answer-pop'),false);assert.ok(w.document.querySelector('#out-sem .reply-chunk.on'),'Pop should coincide with the first answer chunk');f.advance(1800);assert.equal(w.__demoTest.state(),null);await f.close();
}
async function replyChunkTest(){
  const f=fixture(),{w}=f;let code=scripts.find(s=>s.includes('const D = {'));code=code.replace(/\}\)\(\);\s*$/,'window.__replyTest={build,revealAnswer};})();');w.eval(code);
  const el=w.document.getElementById('out-sem'),sample='Giữ nguyên tiếng Việt: e\u0302\u0301, không mất dấu.';
  const o=w.__replyTest.build(el,sample);assert.equal(el.textContent,sample);assert.equal(el.querySelector('.ln'),null);assert.ok(o.chunks.length>4);const split=new Intl.Segmenter('vi',{granularity:'grapheme'});
  for(const chunk of o.chunks){assert.ok([...split.segment(chunk.textContent)].length<=4);assert.doesNotMatch(chunk.textContent,/^\p{M}/u,'A chunk must not start with a detached accent');}
  let completed=false;w.__replyTest.revealAnswer(o,true,()=>{completed=true;});assert.equal(el.querySelectorAll('.reply-chunk.on').length,1);f.advance(46);assert.equal(el.querySelectorAll('.reply-chunk.on').length,2);assert.equal(el.textContent,sample);f.advance(5000);assert.equal(el.querySelectorAll('.reply-chunk.on').length,o.chunks.length);assert.equal(completed,true);assert.equal(el.getAttribute('aria-busy'),'false');await f.close();
  const reduced=fixture(true),rw=reduced.w;rw.eval(scripts.find(s=>s.includes('const D = {')));rw.document.getElementById('demo-send').click();assert.equal(rw.document.querySelectorAll('.reply-chunk:not(.on)').length,0);assert.ok(rw.document.getElementById('out-sem').classList.contains('is-done'));await reduced.close();
}
async function stagedHighlightsTest(){
  const start=html.indexOf('        const observerOptions ='),end=html.indexOf("        window.addEventListener('DOMContentLoaded'",start),code=html.slice(start,end);
  const f=fixture(),{w}=f;w.eval(code);f.advance(1500);const group=w.document.getElementById('available-models'),cards=[...group.querySelectorAll('.card-featured')];
  assert.ok(cards.every(card=>!card.classList.contains('active')));f.intersect(group,true);assert.ok(cards.every(card=>card.classList.contains('active')),'Trigger the row together so CSS can stage center before sides');
  const delays=cards.map(card=>parseFloat(w.getComputedStyle(card).getPropertyValue('--featured-delay')));assert.ok(delays[1]<delays[0]&&delays[0]<delays[2],'Center card must start before left and right');assert.ok(parseFloat(w.getComputedStyle(cards[0]).getPropertyValue('--featured-from-x'))>0);assert.ok(parseFloat(w.getComputedStyle(cards[2]).getPropertyValue('--featured-from-x'))<0);
  const second=w.document.querySelector('.box-shake-1'),fourth=w.document.querySelector('.box-shake-2');f.intersect(second,true);f.intersect(fourth,true);f.advance(799);assert.equal(second.classList.contains('do-shake'),false);f.advance(1);assert.ok(second.classList.contains('do-shake'));assert.equal(fourth.classList.contains('do-shake'),false);f.advance(1599);assert.equal(second.classList.contains('do-shake'),false);assert.equal(fourth.classList.contains('do-shake'),false);f.advance(1);assert.ok(fourth.classList.contains('do-shake'));f.advance(1000);assert.equal(fourth.classList.contains('do-shake'),false);await f.close();
  const cancelled=fixture(),cw=cancelled.w;cw.eval(code);cancelled.advance(1500);const warning=cw.document.querySelector('.box-shake-1');cancelled.intersect(warning,true);cancelled.advance(400);cancelled.intersect(warning,false);cancelled.advance(1000);assert.equal(warning.classList.contains('do-shake'),false);cancelled.intersect(warning,true);cancelled.advance(800);assert.ok(warning.classList.contains('do-shake'));await cancelled.close();
  const reduced=fixture(true),rw=reduced.w;rw.eval(code);reduced.advance(1500);reduced.intersect(rw.document.querySelector('.box-shake-1'),true);reduced.advance(5000);assert.equal(rw.document.querySelectorAll('.do-shake').length,0);await reduced.close();
}
async function fixedDemoFrameTest(){
  const f=fixture(),{w}=f;w.eval(scripts.find(s=>s.includes('const D = {')));const cards=[...w.document.querySelectorAll('.demo-card')],bodies=[...w.document.querySelectorAll('.demo-card-body')];
  assert.equal(w.document.querySelector('.demo-expand'),null,'Remove full-view controls, rather than hiding answer content behind them');assert.equal(bodies.length,2);let bubbled=0;w.addEventListener('wheel',()=>bubbled++);
  for(const body of bodies){assert.equal(body.getAttribute('tabindex'),null);assert.equal(w.getComputedStyle(body).overflow,'visible');assert.equal(w.getComputedStyle(body).overscrollBehavior,'auto');const wheel=new w.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:100});body.dispatchEvent(wheel);assert.equal(wheel.defaultPrevented,false);}
  assert.equal(bubbled,2);assert.ok(cards.every(card=>w.getComputedStyle(card).height==='auto'&&w.getComputedStyle(card).minHeight==='460px'));
  w.document.querySelector('#demo-passages [data-p="1"]').click();w.document.getElementById('demo-send').click();f.advance(30000);assert.ok(w.document.getElementById('out-sem').textContent.length>0);assert.ok(cards.every(card=>w.getComputedStyle(card).height==='auto'));assert.equal(w.document.querySelectorAll('.reply-chunk:not(.on)').length,0);w.document.getElementById('demo-reset').click();assert.equal(w.document.getElementById('out-sem').textContent,'');await f.close();
}
async function pageScrollAndQuickNavTest(){
  for(const viewport of [{width:1440,height:960},{width:390,height:844},{width:667,height:375}]){
    const f=fixture(false,false,html,viewport),{w}=f;w.activeScene=3;w.goToMainSite=()=>{};w.eval(moduleCode);w.eval(scripts.find(script=>script.includes('const D = {')));w.__heroEnter(null);f.advance(2000);
    const nav=w.document.getElementById('quickNav'),links=[...nav.querySelectorAll('.quick-nav-links a')],home=nav.querySelector('.quick-nav-home'),order=['options','style-proof','guide','demo','notice','donate'];
    assert.ok(!nav.classList.contains('on'));assert.equal(nav.getAttribute('aria-hidden'),'true');assert.ok(nav.inert);assert.ok([...nav.querySelectorAll('a')].every(link=>link.tabIndex===-1));
    assert.deepEqual(links.map(link=>link.getAttribute('href')),order.map(id=>'#'+id));
    w.scrollY=viewport.height*.8;let reads=f.metrics.rectReads;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.equal(f.metrics.rectReads,reads);
    const compact=viewport.width<768||viewport.width<=1023&&viewport.height<=520;
    if(compact){assert.ok(!nav.classList.contains('on'));assert.equal(nav.getAttribute('aria-hidden'),'true');assert.ok(nav.inert);assert.equal(w.getComputedStyle(nav).display,'none');assert.equal(f.metrics.particleAnimations,0);}
    else{assert.ok(nav.classList.contains('on'));assert.equal(nav.getAttribute('aria-hidden'),'false');assert.equal(nav.inert,false);assert.ok([...nav.querySelectorAll('a')].every(link=>link.tabIndex===0));
    for(let i=0;i<order.length;i++){
      w.scrollY=1200+i*1100;reads=f.metrics.rectReads;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.equal(f.metrics.rectReads,reads);assert.equal(links[i].getAttribute('aria-current'),'location');
      links[i].click();assert.equal(f.metrics.scrolls.at(-1).top,1100+i*1100-(parseFloat(w.getComputedStyle(w.document.getElementById(order[i])).scrollMarginTop)||170));assert.equal(f.metrics.scrolls.at(-1).behavior,'smooth');f.advance(32);
    }
    home.click();f.advance(32);assert.equal(w.scrollY,0);assert.ok(!nav.classList.contains('on'));assert.ok(nav.inert);}
    const navStyle=w.getComputedStyle(nav);assert.equal(navStyle.position,'fixed');assert.equal(w.getComputedStyle(links[0]).minHeight,'44px');
    for(const selector of ['#demo-src','.demo-note','.demo-status','.demo-card-body']){
      const element=w.document.querySelector(selector),style=w.getComputedStyle(element);
      assert.equal(style.overflow,'visible',selector+' must not contain a nested scroll region');assert.equal(style.overscrollBehavior,'auto');assert.ok(style.height===''||style.height==='auto',selector+' must grow with content');
    }
    w.document.getElementById('demo-model-chip').click();const menu=w.document.getElementById('demo-menu');
    assert.equal(w.getComputedStyle(menu).overflow,'visible');assert.equal(w.getComputedStyle(menu).overscrollBehavior,'auto');assert.equal(menu.style.maxHeight,'none');
    if(viewport.height<520){assert.ok(menu.classList.contains('is-compact'));assert.equal(w.getComputedStyle(menu.querySelector('.ht')).display,'none');assert.equal(w.getComputedStyle(menu.querySelector('li')).minHeight,'44px');}
    let bubbles=0;w.addEventListener('wheel',()=>bubbles++);
    const zones=[...w.document.querySelectorAll('#demo,#demo *,#demo-menu,#demo-menu *,#quickNav,#quickNav *,#scrollRuler,#scrollRuler *,.footer-wordmark,.footer-wordmark *')];
    for(const zone of zones){const wheel=new w.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:100});zone.dispatchEvent(wheel);assert.equal(wheel.defaultPrevented,false,'Wheel must remain available to native page scrolling');}
    assert.equal(bubbles,zones.length);assert.equal(w.document.documentElement.classList.contains('lock-scroll'),false);
    const footer=w.document.getElementById('main-footer'),mark=footer.lastElementChild;
    assert.ok(mark.classList.contains('footer-wordmark'));assert.equal(mark.getAttribute('aria-label'),'Semantica');assert.equal([...mark.querySelectorAll('text')].map(text=>text.textContent).join(''),'SEMANTICA');assert.equal(mark.querySelectorAll('.footer-ink').length,9);assert.equal(mark.querySelector('text').getAttribute('transform'),'scale(1 1.65)');assert.equal(mark.querySelector('svg').getAttribute('preserveAspectRatio'),'none');
    await f.close();
  }
}
async function splitSectionsAndGlassTest(){
  for(const reduced of [false,true]){
    const f=fixture(reduced),{w}=f;w.activeScene=3;w.goToMainSite=()=>{};w.eval(moduleCode);w.__heroEnter(null);f.advance(2000);
    const options=w.document.getElementById('options'),proof=w.document.getElementById('style-proof');
    assert.equal(options.contains(proof),false);assert.ok(options.parentElement===proof.parentElement);assert.ok(options.nextElementSibling===proof);
    assert.equal(options.dataset.sectionLabel,'Dịch thuật');assert.equal(proof.dataset.sectionLabel,'Kiểm chứng văn phong');assert.equal(options.querySelectorAll('.card').length,5);assert.equal(proof.querySelectorAll('.proof-card').length,4);
    const rows=[...w.document.querySelectorAll('#navDone > li')],links=[...w.document.querySelectorAll('#quickNav .quick-nav-links > a')],glass=w.document.querySelector('.quick-nav-glass'),lens=glass.querySelector('.liquid-lens');
    assert.ok(lens);assert.equal(glass.getAttribute('aria-hidden'),'true');assert.equal(w.getComputedStyle(glass).pointerEvents,'none');assert.equal(links.length,6);
    let previousX;
    for(const i of [0,1,2,5,4,3,0,5]){
      const reads=f.metrics.rectReads;w.scrollY=1200+i*1100;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.equal(f.metrics.rectReads,reads,'Glass and emphasis must use cached layout');
      assert.equal(links[i].getAttribute('aria-current'),'location');assert.equal(parseFloat(glass.style.getPropertyValue('--glass-x')),links[i].offsetLeft);assert.equal(parseFloat(glass.style.getPropertyValue('--glass-scale')),links[i].offsetWidth/100);
      assert.ok(rows[i].classList.contains('lit'));assert.ok(!rows[i].classList.contains('is-past'));assert.equal(w.getComputedStyle(rows[i]).opacity,'1');
      const link=rows[i].querySelector('a'),ink=rows[i].querySelector('.toc-ink'),emphasis=parseFloat(link.style.getPropertyValue('--dock-emphasis'));
      assert.ok(emphasis>1&&emphasis<=1.14);assert.ok(['','none'].includes(w.getComputedStyle(link).transform),'Only glyph ink may scale; keep measured link geometry stable');
      assert.notEqual(w.getComputedStyle(ink).transform,'none');assert.ok(w.getComputedStyle(ink).transform.includes('scale'));
      if(i>0){assert.ok(rows[i-1].classList.contains('is-past'));assert.ok(parseFloat(w.getComputedStyle(rows[i-1]).opacity)<.4);assert.ok(['','none'].includes(w.getComputedStyle(rows[i-1].querySelector('.toc-ink')).transform));}
      if(previousX!==undefined&&!reduced){assert.ok(glass.classList.contains('is-flowing'));assert.equal(glass.style.getPropertyValue('--glass-direction'),links[i].offsetLeft>=previousX?'1':'-1');}
      if(reduced)assert.ok(!glass.classList.contains('is-flowing'));
      previousX=links[i].offsetLeft;
    }
    f.advance(700);assert.ok(!glass.classList.contains('is-flowing'));assert.ok(!glass.classList.contains('is-snap'));
    w.scrollY=2300;w.dispatchEvent(new w.Event('scroll'));f.advance(32);const unchangedFlow=glass.dataset.flow;f.resize();f.advance(180);assert.equal(w.scrollY,2300);assert.equal(glass.dataset.flow,unchangedFlow,'Unchanged geometry must not restart the glass');if(!reduced)assert.ok(glass.classList.contains('is-flowing'),'Unchanged geometry must not snap an active transition');
    w.scrollY=0;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.ok(!glass.classList.contains('is-flowing'));assert.equal(glass.style.opacity,'0');assert.ok(!w.document.querySelector('#navDone .is-past'));
    w.dispatchEvent(new w.Event('pagehide'));f.advance(800);assert.ok(!glass.classList.contains('is-flowing'));await f.close();
  }
}
async function sharedMotionAndIntentTest(){
  const f=fixture(false,true),{w}=f;w.activeScene=3;w.goToMainSite=()=>{};w.eval(moduleCode);w.eval(scripts.find(script=>script.includes('const D = {')));w.eval(scripts.find(script=>script.includes('Tab câu lệnh mẫu với thanh trượt')));w.eval(scripts.find(script=>script.includes('// Small discoveries:')));w.__heroEnter(null);f.advance(2000);
  const nav=w.document.getElementById('quickNav'),links=[...nav.querySelectorAll('.quick-nav-links > a')],glass=nav.querySelector('.quick-nav-glass');
  w.scrollY=800;let reads=f.metrics.rectReads;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.equal(f.metrics.rectReads,reads);assert.equal(f.metrics.particleAnimations,6);assert.ok(nav.classList.contains('is-assembling'));
  const particles=f.metrics.animationRecords.filter(record=>record.target.classList.contains('nav-spark'));
  assert.deepEqual(particles.map(record=>record.options.delay),[0,95,190,285,380,475]);assert.ok(particles.every(record=>record.options.easing==='cubic-bezier(.65,0,.35,1)'&&record.options.duration===720));
  assert.ok(links.every(link=>!link.classList.contains('is-assembled')));f.advance(725);assert.ok(links[0].classList.contains('is-assembled'));assert.ok(links[0].querySelector('.tab-impact'),'First arrival immediately reveals its label and local halo');assert.ok(!links[1].classList.contains('is-assembled'));f.advance(100);assert.ok(links[1].classList.contains('is-assembled'));assert.ok(links[1].querySelector('.tab-impact'));f.advance(1000);assert.ok(!nav.classList.contains('is-assembling'));assert.ok(!w.document.querySelector('.nav-spark-layer'));assert.ok(!w.document.querySelector('.tab-impact'));assert.ok(links.every(link=>link.classList.contains('is-assembled')));assert.ok(particles.every(record=>record.cancelled));assert.equal(f.metrics.impactAnimations,6);
  w.scrollY=0;w.dispatchEvent(new w.Event('scroll'));f.advance(32);w.scrollY=1200;w.dispatchEvent(new w.Event('scroll'));f.advance(32);assert.equal(f.metrics.particleAnimations,6,'Navigation particles run once');
  const nativeScroll=w.scrollTo;w.scrollTo=options=>f.metrics.scrolls.push(options);links[5].click();const target=glass.style.getPropertyValue('--glass-x'),flow=glass.dataset.flow;
  for(const i of [1,2,3,4]){w.scrollY=1200+i*1100;reads=f.metrics.rectReads;w.dispatchEvent(new w.Event('scroll'));f.advance(48);assert.equal(f.metrics.rectReads,reads);assert.equal(glass.style.getPropertyValue('--glass-x'),target,'A distant jump must keep its final glass destination');assert.equal(glass.dataset.flow,flow,'Do not restart glass at intermediate sections');}
  w.scrollY=6700;w.dispatchEvent(new w.Event('scroll'));f.advance(48);assert.equal(glass.style.getPropertyValue('--glass-x'),target);
  links[0].click();w.scrollY=5600;w.dispatchEvent(new w.Event('scroll'));f.advance(32);const wheel=new w.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:-80});w.document.body.dispatchEvent(wheel);assert.equal(wheel.defaultPrevented,false);assert.equal(parseFloat(glass.style.getPropertyValue('--glass-x')),links[4].offsetLeft,'Manual wheel input releases the navigation intent');w.scrollTo=nativeScroll;
  for(const group of w.document.querySelectorAll('.gd-tabs,.ut')){
    const tabs=[...group.querySelectorAll('.gd-tab,.ut-tab')],indicator=group.querySelector('.liquid-indicator');assert.ok(indicator?.querySelector('.liquid-lens'));
    tabs.at(-1).click();assert.equal(parseFloat(indicator.style.getPropertyValue('--liquid-x')),tabs.at(-1).offsetLeft);assert.equal(tabs.at(-1).getAttribute('aria-selected'),'true');assert.ok(indicator.classList.contains('is-flowing'));const flow=indicator.dataset.flow;f.resize();f.advance(180);assert.equal(indicator.dataset.flow,flow);assert.ok(indicator.classList.contains('is-flowing'),'Unchanged tab layout must not snap the clicked transition');f.advance(520);assert.ok(!indicator.classList.contains('is-flowing'));
  }
  w.document.getElementById('demo-model-chip').click();const menu=w.document.getElementById('demo-menu'),row=[...menu.querySelectorAll('[role=option]')].find(item=>item.querySelector('.nm')?.textContent==='Heavy Thinking'),marker=menu.querySelector('.menu-liquid');
  reads=f.metrics.rectReads;row.dispatchEvent(new w.PointerEvent('pointermove',{bubbles:true,pointerType:'mouse'}));assert.equal(f.metrics.rectReads,reads);assert.equal(parseFloat(marker.style.getPropertyValue('--liquid-y')),row.offsetTop);assert.equal(parseFloat(marker.style.getPropertyValue('--liquid-width')),row.offsetWidth);assert.doesNotMatch(w.getComputedStyle(marker).transform,/scaleX/,'Menu glass must not magnify inner skew by scaling its entire width');assert.ok(row.classList.contains('is-active'));assert.equal(w.getComputedStyle(menu).overflow,'visible');
  const footer=w.document.querySelector('.footer-wordmark'),point=footer.querySelector('.footer-glyph-anchor').getBoundingClientRect(),event=()=>new w.PointerEvent('pointermove',{pointerType:'mouse',clientX:point.left+point.width*.55,clientY:point.top+point.height*.57});footer.dispatchEvent(event());reads=f.metrics.rectReads;
  for(let i=0;i<100;i++)footer.dispatchEvent(event());f.advance(32);assert.equal(f.metrics.rectReads,reads);assert.ok(footer.querySelector('.footer-ink.is-magnetized'));footer.dispatchEvent(new w.PointerEvent('pointerleave'));f.advance(1500);assert.ok(!footer.querySelector('.is-magnetized'));
  w.dispatchEvent(new w.Event('pagehide'));f.advance(800);assert.ok(!w.document.querySelector('.nav-spark-layer'));await f.close();
  const resized=fixture(),v=resized.w;v.activeScene=3;v.goToMainSite=()=>{};v.eval(moduleCode);v.__heroEnter(null);resized.advance(2000);v.scrollY=800;v.dispatchEvent(new v.Event('scroll'));resized.advance(32);assert.ok(v.document.querySelector('#quickNav.is-assembling'));v.dispatchEvent(new v.Event('resize'));resized.advance(200);assert.ok(!v.document.querySelector('.nav-spark-layer'),'Resize cancels particles before they fly to stale targets');assert.ok(!v.document.querySelector('#quickNav.is-assembling'));await resized.close();
  const reduced=fixture(true,true),r=reduced.w;r.activeScene=3;r.goToMainSite=()=>{};r.eval(moduleCode);r.__heroEnter(null);reduced.advance(2000);r.scrollY=900;r.dispatchEvent(new r.Event('scroll'));reduced.advance(32);assert.equal(reduced.metrics.particleAnimations,0);assert.ok(!r.document.querySelector('#quickNav.is-assembling'));await reduced.close();
}
async function clickedNavigationTest(){
  const code=moduleCode.replace(/\}\)\(\);\s*$/,'window.__clickProbe=()=>({intent:quickIntent,target:intentY,chapter:cur});})();');
  for(const viewport of [{width:1440,height:960}]){
    const f=fixture(false,false,html,viewport),{w}=f;w.activeScene=3;w.goToMainSite=()=>{};w.eval(code);w.__heroEnter(null);f.advance(2000);
    const links=[...w.document.querySelectorAll('#quickNav .quick-nav-links > a')],glass=w.document.querySelector('.quick-nav-glass'),position=y=>{w.scrollY=y;w.dispatchEvent(new w.Event('scroll'));f.advance(32);};
    position(6700);w.scrollTo=options=>f.metrics.scrolls.push(options);const jumps=f.metrics.jumps.length;
    links[0].click();assert.equal(f.metrics.scrolls.at(-1).top,1010);assert.equal(f.metrics.jumps.length,jumps,'Click must scroll only the window, not ancestors through scrollIntoView');
    position(1800);assert.equal(w.__clickProbe().chapter,0);assert.equal(w.__clickProbe().intent,0,'Entering the target chapter is not arrival at its anchor');assert.equal(links[0].getAttribute('aria-current'),'location');
    const flow=glass.dataset.flow;f.resize();f.advance(180);assert.equal(glass.dataset.flow,flow);assert.ok(!glass.classList.contains('is-snap'),'Height-only measurements must not snap an unchanged glass target');
    position(1010);assert.equal(w.__clickProbe().intent,-1);
    for(const i of [4,1,5,2])links[i].click();assert.equal(w.__clickProbe().intent,2);assert.equal(f.metrics.scrolls.at(-1).top,3210);assert.equal(parseFloat(glass.style.getPropertyValue('--glass-x')),links[2].offsetLeft);
    for(const y of [1400,2250,3000]){const reads=f.metrics.rectReads;position(y);assert.equal(f.metrics.rectReads,reads);assert.equal(links[2].getAttribute('aria-current'),'location');assert.equal(w.__clickProbe().intent,2);}
    position(3210);assert.equal(w.__clickProbe().intent,-1);links[2].click();assert.equal(w.__clickProbe().target,3210,'Clicking the current chapter still targets its exact start');position(3210);
    links[5].click();f.advance(2100);links[1].click();f.advance(2100);assert.equal(w.__clickProbe().intent,1,'An older click timeout must not clear the latest click');
    position(w.__clickProbe().target);w.document.dispatchEvent(new w.Event('scrollend',{bubbles:true}));assert.equal(w.__clickProbe().intent,-1);
    links[4].click();const wheel=new w.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:80});w.document.body.dispatchEvent(wheel);assert.equal(wheel.defaultPrevented,false);assert.equal(w.__clickProbe().intent,-1);
    await f.close();
  }
}
async function footerGlyphTest(){
  for(const reduced of [false,true]){
    const f=fixture(reduced,true),{w}=f;w.eval(scripts.find(script=>script.includes('// Small discoveries:')));const footer=w.document.querySelector('.footer-wordmark'),inks=[...footer.querySelectorAll('.footer-ink')],anchors=[...footer.querySelectorAll('.footer-glyph-anchor')];
    assert.equal(inks.length,9);assert.equal([...footer.querySelectorAll('text')].map(text=>text.textContent).join(''),'SEMANTICA');assert.ok([...footer.querySelectorAll('svg')].every(svg=>svg.getAttribute('preserveAspectRatio')==='none'));assert.ok([...footer.querySelectorAll('text')].every(text=>text.getAttribute('transform')==='scale(1 1.65)'));
    const r=anchors[0].getBoundingClientRect(),event=type=>new w.PointerEvent('pointermove',{pointerType:type,clientX:r.left+r.width*.55,clientY:r.top+r.height*.57});
    footer.dispatchEvent(event('touch'));f.advance(32);assert.ok(inks.every(ink=>!ink.classList.contains('is-magnetized')));
    footer.dispatchEvent(event('mouse'));const reads=f.metrics.rectReads;for(let i=0;i<100;i++)footer.dispatchEvent(event('mouse'));f.advance(250);assert.equal(f.metrics.rectReads,reads,'Footer glyph movement must reuse cached anchor geometry');
    if(reduced){assert.ok(inks.every(ink=>!ink.classList.contains('is-magnetized')));assert.equal(f.pendingRafs,0);}else{
      assert.ok(inks[0].classList.contains('is-magnetized'));assert.ok(!inks.at(-1).classList.contains('is-magnetized'),'Only nearby letters should move and glow');assert.notEqual(inks[0].style.getPropertyValue('--mx'),'');assert.equal(inks.at(-1).style.getPropertyValue('--mx'),'');
      footer.dispatchEvent(new w.PointerEvent('pointerleave'));assert.notEqual(inks[0].style.getPropertyValue('--mx'),'','Letters should settle softly');f.advance(1500);assert.ok(inks.every(ink=>!ink.classList.contains('is-magnetized')));assert.equal(f.pendingRafs,0);
      footer.dispatchEvent(event('mouse'));f.advance(32);f.intersect(footer,false);assert.ok(inks.every(ink=>!ink.classList.contains('is-magnetized')));assert.equal(f.pendingRafs,0);
    }
    await f.close();
  }
}
async function skipIntroTest(){
  for(const stage of [1,2]){
    const f=fixture(),{w}=f;w.activeScene=stage;w.__s2since=0;w.renderLoopId=0;w.introFxRetired=false;w.introResizeTimer=0;
    for(const name of ['stopScene2Glitch','s2GreetStop','clearGreetingTimers'])w[name]=()=>{};
    w.globalGoBtnWrapper=w.document.getElementById('globalGoBtnWrapper');w.scene1=w.document.getElementById('scene1');w.scene2=w.document.getElementById('scene2');w.fxCanvas=w.document.getElementById('fxCanvas');w.fxGlow=w.document.getElementById('fxGlow');w.fxTmp=w.document.createElement('canvas');w.themeBtn=null;w.animateVersion=()=>{throw Error('Skip must not animate the version');};
    const start=html.indexOf('        function goToMainSite('),end=html.indexOf('        let guideDoneTimer',start);w.eval(html.slice(start,end));w.eval(moduleCode);
    if(stage===2){w.document.getElementById('scrollHint').click();f.advance(100);}
    w.document.documentElement.classList.add('intro-locked','lock-scroll');const skip=w.document.getElementById('intro-skip');skip.click();skip.click();assert.equal(w.activeScene,3);assert.equal(skip.hidden,true);assert.equal(w.introFxRetired,true);assert.equal(w.fxCanvas.width,1);assert.equal(w.document.documentElement.classList.contains('intro-locked'),false);assert.equal(w.document.documentElement.classList.contains('lock-scroll'),false);assert.equal(w.document.getElementById('main-content').style.display,'block');assert.equal(w.document.getElementById('main-content').style.transition,'none');f.advance(32);assert.ok(w.document.getElementById('navList').classList.contains('on'));assert.equal(w.document.getElementById('main-version').textContent,'2.0');assert.equal(f.animations,13,'Skip must reveal title characters without recreating the intro bridge');f.advance(800);assert.ok([...w.document.querySelectorAll('#heroTitle .u')].every(el=>el.style.opacity==='1'));f.advance(3200);assert.equal(w.activeScene,3);assert.equal(f.animations,13);await f.close();
  }
}
async function mobileLayoutTest(){
  for(const viewport of [{width:320,height:568},{width:360,height:640},{width:390,height:844},{width:430,height:932},{width:667,height:375},{width:844,height:390}]){
    const f=fixture(false,false,html,viewport),{w}=f,style=selector=>w.getComputedStyle(w.document.querySelector(selector));
    for(const selector of ['#available-models','#pending-models','.proof-grid','.gd-steps','.gd-tips','.gd-legend','.demo-stage'])assert.equal(style(selector).gridTemplateColumns,'minmax(0,1fr)',selector+' must fit in one column');
    assert.equal(style('#demo-passages').width,'100%');assert.equal(style('#demo-passages').gridTemplateColumns,'repeat(3,minmax(0,1fr))');assert.equal(style('.gd-tabs').gridTemplateColumns,'repeat(2,minmax(0,1fr))');assert.equal(style('.ut').gridTemplateColumns,'repeat(3,minmax(0,1fr))');
    for(const selector of ['.gd-tab','.ut-tab','.demo-chip-model','.gd-copy','.donate-copy'])assert.ok(parseFloat(style(selector).minHeight)>=44,selector+' must be touch sized');
    assert.equal(style('#demo-send').width,'100%');assert.equal(style('.demo-card-body').overflow,'visible');assert.equal(style('#demo-plain').height,'auto');assert.equal(style('.donate-rows > div').flexDirection,'column');assert.equal(style('.gd-prompt').paddingRight,'0px');assert.equal(style('.ph').display,'inline');
    w.eval(scripts.find(s=>s.includes('const D = {')));w.document.getElementById('demo-model-chip').click();const menu=w.document.getElementById('demo-menu');assert.ok(parseFloat(menu.style.width)<=viewport.width-24);assert.ok(parseFloat(menu.style.left)>=12);assert.equal(w.document.querySelectorAll('#demo input,#demo textarea').length,0);await f.close();
  }
  const f=fixture(false,false,html,{width:390,height:844}),{w}=f;Object.defineProperty(w,'devicePixelRatio',{value:3,configurable:true});w.activeScene=3;w.goToMainSite=()=>{};const code=moduleCode.replace(/\}\)\(\);\s*$/,'window.__mobileVortex=()=>{vis=true;startVortex();};})();');w.eval(code);w.__mobileVortex();f.advance(2000);assert.equal(w.document.getElementById('vortex').width,390,'Mobile vortex should cap pixel density rather than allocate at device DPR 3');await f.close();
}
async function mobileViewportTest(){
  const f=fixture(),{w}=f,viewport=new w.EventTarget();viewport.scale=1;viewport.height=960;Object.defineProperty(w,'visualViewport',{value:viewport,configurable:true});w.activeScene=3;w.goToMainSite=()=>{};w.eval(moduleCode);w.__heroEnter(null);f.advance(2000);
  viewport.height=880;viewport.dispatchEvent(new w.Event('resize'));assert.equal(w.document.documentElement.classList.contains('is-zooming'),false,'Address-bar/height-only changes must not pause animations as pinch zoom');f.advance(180);
  viewport.scale=1.2;viewport.dispatchEvent(new w.Event('resize'));assert.ok(w.document.documentElement.classList.contains('is-zooming'));f.advance(300);assert.equal(w.document.documentElement.classList.contains('is-zooming'),false);viewport.scale=1;viewport.dispatchEvent(new w.Event('resize'));f.advance(300);assert.equal(w.document.documentElement.classList.contains('is-zooming'),false);await f.close();
}
async function pickerTest(){
  const f=fixture(),{w}=f;w.eval(scripts.find(s=>s.includes('const D = {')));
  const menu=w.document.getElementById('demo-menu'),chip=w.document.getElementById('demo-model-chip');
  assert.equal(w.document.querySelectorAll('#demo input,#demo textarea,#demo [contenteditable="true"]').length,0,'Demo must not open a mobile keyboard');assert.doesNotMatch(w.document.getElementById('demo').textContent,/@/);
  chip.click();assert.equal(menu.parentElement,w.document.body,'Menu must not expand the comparison section');
  assert.equal(menu.style.position,'fixed');assert.equal(menu.querySelectorAll('[aria-disabled="true"]').length,2);
  assert.deepEqual([...menu.querySelectorAll('[aria-disabled="true"] .nm')].map(e=>e.textContent),['Translation Pro','Thinking Ultra']);
  const initial=chip.textContent;for(const item of menu.querySelectorAll('[aria-disabled="true"]')){item.click();assert.equal(chip.textContent,initial);}
  chip.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));const selected=chip.getAttribute('aria-activedescendant');assert.notEqual(menu.querySelector('#'+selected)?.getAttribute('aria-disabled'),'true');
  w.innerWidth=320;w.innerHeight=420;w.dispatchEvent(new w.Event('resize'));assert.ok(parseFloat(menu.style.left)>=12);assert.ok(parseFloat(menu.style.width)<=296);
  [...menu.querySelectorAll('[data-i]')].find(e=>e.querySelector('.nm')?.textContent==='Heavy Thinking').click();assert.match(chip.textContent,/Heavy Thinking/);chip.click();
  menu.querySelector('[data-i="0"]').click();assert.match(chip.textContent,/Lite/);assert.equal(chip.getAttribute('aria-expanded'),'false');
  const demo=w.document.getElementById('demo');assert.equal(demo.querySelectorAll(':scope > .demo-beacon').length,2,'Arrows must sit outside the comparison panel');assert.equal(demo.querySelectorAll('.demo-panel .demo-beacon').length,0);f.intersect(demo,true);assert.ok(demo.classList.contains('is-in-view'));f.intersect(demo,false);assert.equal(demo.classList.contains('is-in-view'),false);
  await f.close();
}
async function copyAndPendingTest(){
  const f=fixture(),{w}=f;w.eval(scripts.find(s=>s.includes('// Small discoveries:')));
  const copy=w.document.getElementById('typewriter-text');w.__heroCopyScroll(0,960);assert.equal(copy.style.getPropertyValue('--copy-fade'),'1.000');w.__heroCopyScroll(500,960);assert.equal(copy.style.getPropertyValue('--copy-fade'),'0.000');w.__heroCopyScroll(0,960);assert.equal(copy.style.getPropertyValue('--copy-fade'),'1.000');
  const cards=[...w.document.querySelectorAll('#options .card.is-pending')];assert.equal(cards.length,2);
  assert.deepEqual(cards.map(card=>card.querySelector('h3').textContent),['Translation Pro','Thinking Ultra']);
  for(const card of cards){assert.ok(card.querySelector('button:disabled'));assert.equal(card.querySelector('a.glow-btn'),null);assert.ok(card.querySelector('.card-egg'));}
  const heavy=[...w.document.querySelectorAll('#options .card')].find(card=>card.querySelector('h3').textContent==='Heavy Thinking');assert.ok(heavy.querySelector('a.glow-btn[href^="https://chatgpt.com/"]'));assert.equal(heavy.classList.contains('is-pending'),false);
  const gems=[...w.document.querySelectorAll('.proof-card')];assert.equal(gems.length,4);assert.equal(w.document.querySelectorAll('.proof-card.is-pending').length,0);
  const ids=['1Xua6ENo_myyjIC-eYW7DzqOS4qrLGwKp','1uKCy3dSr7IFRhVzIAfvKDgICPDW8Rd7C','1q1GtK1GW_4b0bKqaDR_myha2BMKBmpHj','11EUlHOtGMcjvFPhVXEKCGHbu9XIW7M99'];gems.forEach((card,i)=>{assert.equal(card.querySelector('a').href,`https://gemini.google.com/gem/${ids[i]}?usp=sharing`);assert.ok(card.querySelector('img[loading="lazy"]'));assert.equal(card.getAttribute('aria-disabled'),null);});assert.equal(gems[2].querySelector('b').textContent,'Semantipedia');assert.doesNotMatch(w.document.getElementById('style-proof').textContent,/3\.0|sắp ra mắt/i);
  assert.deepEqual([...w.document.querySelectorAll('#available-models .card-featured h3')].map(e=>e.textContent),['Lite','Translator','Heavy Thinking']);assert.equal(w.document.querySelectorAll('#pending-models .is-pending').length,2);assert.ok(w.document.querySelector('.guide-card.is-open'));assert.equal(w.document.querySelector('.guide-card button[aria-expanded]')?.getAttribute('aria-expanded'),'true');
  assert.equal(w.document.querySelectorAll('.hover-keyword[data-note]').length,5);await f.close();
}
async function staticMagnetTest(){
  const f=fixture(false,true),{w}=f,label=w.document.querySelector('.opt-area'),text=label.textContent;w.eval(scripts.find(s=>s.includes('// Small discoveries:')));
  assert.equal(label.textContent,text,'Magnetic decoration must preserve the original text');const ink=label.querySelector('.magnet-ink');
  ink.dispatchEvent(new w.PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:45,clientY:12}));f.advance(32);
  const x=ink.style.getPropertyValue('--mx');assert.ok(Number.isFinite(parseFloat(x))&&parseFloat(x)>0,'Static words must repel the nearby pointer');
  ink.dispatchEvent(new w.PointerEvent('pointerout',{bubbles:true,relatedTarget:w.document.body}));assert.notEqual(ink.style.getPropertyValue('--mx'),'','Leave must settle softly instead of snapping back');f.advance(1200);assert.equal(ink.style.getPropertyValue('--mx'),'');assert.equal(f.pendingRafs,0,'Settled magnetic text must stop its frame loop');await f.close();
  const r=fixture(true,true);r.w.eval(scripts.find(s=>s.includes('// Small discoveries:')));const reducedInk=r.w.document.querySelector('.magnet-ink');reducedInk.dispatchEvent(new r.w.PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:45,clientY:12}));r.advance(32);assert.equal(reducedInk.style.getPropertyValue('--mx'),'');await r.close();
}
async function narrativeMotionTest(){
  const f=fixture(false,true),{w}=f,copy=w.document.getElementById('typewriter-text'),text=copy.textContent;
  w.activeScene=3;w.goToMainSite=()=>{};w.eval(moduleCode);w.eval(scripts.find(s=>s.includes('// Small discoveries:')));
  assert.equal(copy.textContent,text);for(const node of [copy,copy.querySelector('.copy-char'),copy.querySelector('.hover-keyword'),w.document.getElementById('heroTitle'),w.document.querySelector('#heroTitle .title-ink')]){assert.equal(w.getComputedStyle(node).cursor,'default');assert.equal(w.getComputedStyle(node).userSelect,'none');}assert.ok(copy.querySelectorAll('.copy-char').length>copy.querySelectorAll('.word-ink').length*2,'Description must react by grapheme rather than whole words');
  for(const word of copy.querySelectorAll('.w'))assert.ok(['','none'].includes(w.getComputedStyle(word).filter),'Reveal must not blur dozens of individual words');
  w.__heroEnter({L:[],two:null});f.advance(1950);assert.equal(copy.classList.contains('show'),false,'Description must wait until the heavy intro exit has ended');f.advance(100);assert.equal(copy.classList.contains('show'),true);assert.equal(copy.classList.contains('copy-entering'),true);assert.equal(copy.classList.contains('copy-revealing'),true);const delays=[...copy.querySelectorAll('.copy-reveal-chunk')].map(e=>parseFloat(e.style.getPropertyValue('--copy-delay')));assert.ok(delays.at(-1)>delays[0]&&delays[1]-delays[0]===24,'Description must reveal in staggered grapheme chunks');
  const ink=copy.querySelector('.copy-char');ink.dispatchEvent(new w.PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:3,clientY:12}));f.advance(80);assert.ok(parseFloat(ink.style.getPropertyValue('--mx'))>0,'Individual letters must move away from the pointer');
  w.__heroCopyScroll(500,960);assert.equal(copy.style.getPropertyValue('--copy-fade'),'0.000');assert.equal(copy.style.visibility,'hidden');assert.equal(ink.style.getPropertyValue('--mx'),'');assert.equal(copy.classList.contains('copy-entering'),false);assert.equal(copy.classList.contains('copy-revealing'),false);
  w.__heroCopyScroll(0,960);assert.equal(copy.style.getPropertyValue('--copy-fade'),'1.000');assert.notEqual(copy.style.visibility,'hidden');await f.close();
}
async function introResourceTest(){
  const f=fixture(),{w}=f;
  for(const name of ['stopScene2Glitch','s2GreetStop','clearGreetingTimers','animateVersion'])w[name]=()=>{};
  w.activeScene=2;w.renderLoopId=0;w.introFxRetired=false;w.introResizeTimer=0;
  w.globalGoBtnWrapper=w.document.createElement('div');w.scene1=w.document.getElementById('scene1');w.scene2=w.document.getElementById('scene2');
  w.fxCanvas=w.document.getElementById('fxCanvas');w.fxGlow=w.document.getElementById('fxGlow');w.fxTmp=w.document.createElement('canvas');w.themeBtn=null;
  const start=html.indexOf('        function goToMainSite('),end=html.indexOf('        let guideDoneTimer',start);w.eval(html.slice(start,end));w.goToMainSite();
  f.advance(1800);assert.equal(w.introFxRetired,false,'Keep the intro canvases during their exit fade');f.advance(150);
  assert.equal(w.introFxRetired,true);for(const canvas of [w.fxCanvas,w.fxGlow,w.fxTmp]){assert.equal(canvas.width,1);assert.equal(canvas.height,1);}
  const resizeStart=html.indexOf('        function resizeFxCanvas()'),resizeEnd=html.indexOf("        window.addEventListener('resize'",resizeStart);w.eval(html.slice(resizeStart,resizeEnd));w.innerWidth=900;w.resizeFxCanvas();assert.equal(w.fxCanvas.width,1,'Retired intro canvases must not allocate again on resize');await f.close();
}
async function proofMotionTest(){
  const code=scripts.find(s=>s.includes('// Proof section:')),gsapSource=fs.readFileSync(path.join(project,'vendor/gsap.min.js'),'utf8');
  const f=fixture(false,true),{w}=f,panel=w.document.getElementById('style-proof');w.eval(gsapSource);w.eval(code);
  assert.equal(w.gsap.getById('proof-entrance'),undefined,'Proof timeline must not run before the section is near');
  f.intersect(panel,true);await Promise.resolve();const tl=w.gsap.getById('proof-entrance');assert.ok(tl);assert.equal(tl.paused(),false);
  w.document.documentElement.classList.add('is-zooming');w.document.dispatchEvent(new w.Event('visibilitychange'));assert.equal(tl.paused(),true);w.document.documentElement.classList.remove('is-zooming');w.document.dispatchEvent(new w.Event('visibilitychange'));assert.equal(tl.paused(),false);
  f.intersect(panel,false);assert.equal(tl.paused(),true);f.intersect(panel,true);assert.equal(w.gsap.getById('proof-entrance'),tl,'Reuse one timeline when scrolling back');
  tl.progress(1);for(const node of panel.querySelectorAll('.proof-header,.proof-card')){assert.equal(node.style.opacity,'');assert.equal(node.style.transform,'');assert.equal(node.style.visibility,'');}
  w.dispatchEvent(new w.Event('pagehide'));assert.equal(w.gsap.getById('proof-entrance'),undefined);w.gsap.ticker.sleep();await f.close();
  const fallback=fixture(),fw=fallback.w;fw.eval(code);assert.equal(fw.document.querySelector('script[src="./vendor/gsap.min.js"]'),null);fallback.intersect(fw.document.getElementById('style-proof'),true);const loader=fw.document.querySelector('script[src="./vendor/gsap.min.js"]');assert.ok(loader);loader.dispatchEvent(new fw.Event('error'));await Promise.resolve();for(const card of fw.document.querySelectorAll('#style-proof .proof-card'))assert.equal(card.style.visibility,'');await fallback.close();
  const reduced=fixture(true),rw=reduced.w;rw.eval(code);reduced.intersect(rw.document.getElementById('style-proof'),true);assert.equal(rw.document.querySelector('script[src="./vendor/gsap.min.js"]'),null,'Reduced motion must skip loading the animation library');await reduced.close();
}
async function vortexEntranceTest(){
  const f=fixture(),{w}=f;w.activeScene=3;w.goToMainSite=()=>{};w.eval(moduleCode);w.__heroEnter({L:[],two:null});
  f.intersect(w.document.getElementById('hero'),true);f.resize();f.advance(1900);
  assert.equal(f.metrics.canvasResets,0,'Do not allocate workspace canvases while the intro is fading out');assert.equal(f.metrics.textMeasurements,0,'Cold font measurements must wait for intro retirement');
  assert.equal(w.document.getElementById('vortex-layer').classList.contains('is-ready'),false);f.advance(4000);assert.ok(w.document.getElementById('vortex-layer').classList.contains('is-ready'));await f.close();
}
async function vortexTest(){
  const f=fixture(),{w}=f;w.activeScene=3;w.goToMainSite=()=>{};
  const code=moduleCode.replace(/\}\)\(\);\s*$/,'window.__vortexTest={show(){vis=true;startVortex();},resize(){size();},age(seconds){tt=seconds;spin=seconds*.28%(Math.PI*2);},probe:()=>[pos(ri*1.1,0),pos(ri*1.7,0)],geometry:()=>({ri,ro,W,H,spin}),point:(r,phi)=>pos(r,phi),atlas:()=>({width:glyphAtlas.width,height:glyphAtlas.height,glyphs:[...sprites.values()]}),ready:()=>atlasReady,fade:fadeVortex,state:()=>({time:tt,boost})};})();');
  w.eval(code);w.__vortexTest.show();f.advance(16);assert.equal(w.__vortexTest.ready(),false,'Cold atlas rasterization must be split over idle slices');assert.equal(f.metrics.drawImages,0,'Do not render a partially populated atlas');assert.ok(f.metrics.textMeasurements>0&&f.metrics.textMeasurements<=16,'First idle slice must measure no more than eight new glyphs');assert.equal(w.document.getElementById('vortex-layer').classList.contains('is-ready'),false);f.advance(1984);assert.equal(w.__vortexTest.ready(),true);assert.ok(w.document.getElementById('vortex-layer').classList.contains('is-ready'),'Reveal only after the complete first frame');const normal=w.__vortexTest.state();assert.ok(normal.time>0,'Imported vortex must animate');
  assert.equal(f.metrics.drawSources.size,1,'All vortex glyphs must share one texture atlas');const atlas=w.__vortexTest.atlas();assert.ok(atlas.glyphs.every(s=>s.sx>=0&&s.sy>=0&&s.sx+s.aw<=atlas.width&&s.sy+s.ah<=atlas.height),'Packed glyphs must stay inside the source image');
  assert.ok(w.document.getElementById('vortexGlow').width>0&&w.document.getElementById('vortexGlow').height>0,'Imported glow layer must have a drawable size');
  w.dispatchEvent(new w.WheelEvent('wheel',{deltaY:240}));f.advance(64);const fast=w.__vortexTest.state();assert.ok(fast.boost>0&&fast.time>normal.time);
  f.advance(3500);assert.ok(w.__vortexTest.state().boost<.01,'Imported scroll impulse must settle');
  const before=w.__vortexTest.state().boost,pinch=new w.WheelEvent('wheel',{deltaY:900});Object.defineProperty(pinch,'ctrlKey',{value:true});w.dispatchEvent(pinch);assert.equal(w.__vortexTest.state().boost,before,'Pinch zoom must not inject scroll inertia');
  w.__vortexTest.fade(.5);assert.equal(w.document.getElementById('vortex').style.opacity,'0.5');assert.equal(w.document.getElementById('vortexGlow').style.opacity,'0.5');
  w.__vortexTest.fade(1);const fadedTime=w.__vortexTest.state().time;f.advance(1000);assert.equal(w.__vortexTest.state().time,fadedTime);assert.equal(f.pendingRafs,0,'A fully transparent vortex must stop rendering even while its sticky header intersects');
  const fadedResets=f.metrics.canvasResets;w.__vortexTest.fade(0);f.advance(100);assert.ok(w.__vortexTest.state().time>fadedTime);assert.equal(f.metrics.canvasResets,fadedResets,'Returning through the fade must reuse warmed resources');
  const resets=f.metrics.canvasResets;for(let i=0;i<5;i++)w.__vortexTest.resize();assert.equal(f.metrics.canvasResets,resets,'Unchanged dimensions must not reallocate canvases');
  w.document.documentElement.classList.add('is-zooming');const zoomTime=w.__vortexTest.state().time;f.advance(1000);assert.equal(w.__vortexTest.state().time,zoomTime);assert.equal(f.pendingRafs,0,'Pinch zoom must stop, rather than spin, the frame loop');
  w.document.documentElement.classList.remove('is-zooming');w.document.dispatchEvent(new w.Event('visibilitychange'));f.advance(100);assert.ok(w.__vortexTest.state().time>zoomTime);
  f.intersect(w.document.getElementById('hero'),false);const offscreenTime=w.__vortexTest.state().time;f.advance(1000);assert.equal(w.__vortexTest.state().time,offscreenTime);assert.equal(f.pendingRafs,0);f.intersect(w.document.getElementById('hero'),true);f.advance(100);assert.ok(w.__vortexTest.state().time>offscreenTime);await f.close();
  const paused=fixture(),p=paused.w;p.activeScene=3;p.goToMainSite=()=>{};p.eval(code);p.__vortexTest.show();paused.advance(200);Object.defineProperty(p.document,'hidden',{value:true,configurable:true});const hiddenTime=p.__vortexTest.state().time;paused.advance(1000);assert.equal(p.__vortexTest.state().time,hiddenTime);Object.defineProperty(p.document,'hidden',{value:false,configurable:true});p.document.dispatchEvent(new p.Event('visibilitychange'));paused.advance(100);assert.ok(p.__vortexTest.state().time>hiddenTime,'Imported animation must resume when returning to the tab');await paused.close();
  const reduced=fixture(true),r=reduced.w;r.activeScene=3;r.goToMainSite=()=>{};r.eval(code);r.__vortexTest.show();reduced.advance(1000);assert.equal(r.__vortexTest.state().time,0,'Reduced motion must show a static vortex');await reduced.close();
  const fallback=fixture(),fw=fallback.w;fw.requestIdleCallback=undefined;fw.activeScene=3;fw.goToMainSite=()=>{};fw.eval(code);fw.__vortexTest.show();fallback.advance(2000);assert.equal(fw.__vortexTest.ready(),true,'Timer fallback must complete when idle callbacks are unsupported');assert.equal(fallback.metrics.drawSources.size,1);await fallback.close();
  const cached=fixture(),cw=cached.w;cached.cachePaths();cw.activeScene=3;cw.goToMainSite=()=>{};cw.eval(code);cw.__vortexTest.show();cached.advance(2000);assert.equal(cached.metrics.pathBuilds,2,'Only the fine and glow base paths should be constructed');assert.equal(cached.metrics.curveCalls,0,'Cached paths must not rebuild Bezier segments each frame');const strokes=cached.metrics.pathStrokes;cached.advance(128);assert.ok(cached.metrics.pathStrokes>strokes);assert.equal(cached.metrics.pathBuilds,2,'Reuse Path2D during rotation');await cached.close();
  const fonts=fixture(),fontWindow=fonts.w;let resolveFonts;fontWindow.document.fonts.ready=new Promise(resolve=>{resolveFonts=resolve;});fontWindow.activeScene=3;fontWindow.goToMainSite=()=>{};fontWindow.eval(code);fontWindow.__vortexTest.show();fonts.advance(16);resolveFonts();await Promise.resolve();fonts.advance(2000);assert.equal(fontWindow.__vortexTest.ready(),true,'A late font load must cancel and rebuild incomplete glyph work');const rebuilt=fontWindow.__vortexTest.atlas();assert.ok(rebuilt.glyphs.every(s=>s.sx+s.aw<=rebuilt.width&&s.sy+s.ah<=rebuilt.height));assert.ok(fontWindow.document.getElementById('vortex-layer').classList.contains('is-ready'));await fonts.close();
  const long=fixture(),l=long.w;l.activeScene=3;l.goToMainSite=()=>{};l.eval(code);l.__vortexTest.show();
  const spacing=()=>{const [a,b]=l.__vortexTest.probe();const angle=p=>Math.atan2(p[1]-480,(p[0]-720)/1.15);return Math.atan2(Math.sin(angle(b)-angle(a)),Math.cos(angle(b)-angle(a)));};
  l.__vortexTest.age(0);const initialSpacing=spacing();for(const seconds of [60,600,3600,36000]){l.__vortexTest.age(seconds);assert.ok(Math.abs(spacing()-initialSpacing)<1e-9,'Vortex must not tighten or accumulate density after hours of rotation');}
  const g=l.__vortexTest.geometry();for(let i=0;i<60;i++){const r=g.ri+(g.ro-g.ri)*(i+.37)/60,phi=i*.7,point=l.__vortexTest.point(r,phi),a=phi-Math.log(r/g.ri)*1.25+g.spin;assert.ok(Math.hypot(point[0]-(g.W/2+r*Math.cos(a)*1.15),point[1]-(g.H/2+r*Math.sin(a)))<.01,'Cached radial lookup must preserve the curve within a hundredth of a pixel');}
  const reads=long.metrics.rectReads;for(let i=0;i<100;i++)l.document.getElementById('hero').dispatchEvent(new l.PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:700+i,clientY:400}));assert.equal(long.metrics.rectReads,reads,'Vortex pointer interaction must stay disabled');await long.close();
}
export { fixture };
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  for(const script of scripts)new Function(script);
  const checks=process.argv.includes('--toc-only')?[navTest,threeAnchorTocTest,splitSectionsAndGlassTest,sharedMotionAndIntentTest,clickedNavigationTest,footerGlyphTest]:[glitchTest,navTest,threeAnchorTocTest,queuedEntryTest,introTouchLockTest,themeTest,responseFxTest,replyChunkTest,stagedHighlightsTest,fixedDemoFrameTest,pageScrollAndQuickNavTest,splitSectionsAndGlassTest,sharedMotionAndIntentTest,clickedNavigationTest,footerGlyphTest,skipIntroTest,mobileLayoutTest,mobileViewportTest,pickerTest,copyAndPendingTest,vortexTest,vortexEntranceTest,staticMagnetTest,introResourceTest,narrativeMotionTest,proofMotionTest];
  for(const check of checks){if(process.env.SEMANTICA_TEST_PROGRESS)console.log('RUN '+check.name);await check();if(process.env.SEMANTICA_TEST_PROGRESS)console.log('OK '+check.name+'; heap '+Math.round(process.memoryUsage().heapUsed/1048576)+' MiB');}
  if(process.argv.includes('--toc-only')){console.log('PASS: navigation order, three anchors, corner continuity, reverse scroll and responsive route checks.');process.exit(0);}
  console.log('PASS: JavaScript syntax; glitch/entry; staggered-character/native title flight; separate translation/style-proof sections and document-driven section order; enlarged active TOC ink and dimmed past labels; shared glass across guides, demo and model menu; direct distant-tab jumps; one-time staggered navigation particles; rapid mouse-click navigation with exact anchor settlement; no snap on unchanged layout; nine independent footer glyph springs; removed light sweeps; finite transitions, resize, reversal and reduced motion; three-anchor glyph flight, sideways vertical run, continuous corners, reverse scroll and seven viewport bounds; combined number ruler and right-aligned TOC, rightmost-first flight, drag and keyboard; guide starts with available Gem; themes; center-out card reveal and delayed warnings; full page-scrolling demo and menu with no nested vertical scrollers; fixed quick-access nav, active sections, hidden focus state and stretched SVG footer; full replies without expansion controls; instant intro skip with title reveal; six mobile viewports, touch targets, menu clamps and address-bar/pinch distinction; answer-wave timing; model states; vortex atlas, subpixel lookup, pause/recovery and 10-hour stability; staged vortex warm-up, entrance fade and transparent-stop/resume; disabled vortex pointer; released Gems; mobile-safe demo picker; spring/grapheme hover; description reveal/fade; intro cleanup; real GSAP proof timeline, lazy-load fallback and reduced motion.');
}
