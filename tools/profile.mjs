import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { fixture } from '../tests/claude-ui.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const script = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map(m=>m[1].includes('data-workspace-boot')?m[2].replace(/^\s*window\.__semanticaBootQueue\.push\(function\(\)\{\s*/, '').replace(/\n\}\);\s*$/, ''):m[2]).find(s=>s.includes("const cv = $('vortex')"));
if (!script) throw Error('Vortex module not found');
const f = fixture(false,true,html), {w,metrics} = f, math = {};
try {
  f.cachePaths();
  w.__profileMath = Object.fromEntries(['sin','cos','log','sqrt','pow','atan2','hypot'].map(key=>[key,(...args)=>{math[key]=(math[key]||0)+1;return Math[key](...args);} ]));
  let code = script.replace(/Math\.(sin|cos|log|sqrt|pow|atan2|hypot)\(/g,'window.__profileMath.$1(').replaceAll('Math.random()', '.375');
  code = code.replace(/\}\)\(\);\s*$/, 'window.__profile={show(){vis=true;startVortex();},resize(){size();},ready:()=>atlasReady};})();');
  w.activeScene=3;w.goToMainSite=()=>{};w.eval(code);w.__profile.show();
  let warmup=0;while(!w.__profile.ready()&&warmup++<500)f.advance(16);
  if(!w.__profile.ready())throw Error("Glyph atlas did not finish warm-up");
  Object.keys(math).forEach(key=>math[key]=0);metrics.drawImages=0;metrics.drawSources.clear();metrics.pathStrokes=0;metrics.curveCalls=0;f.advance(48);
  const frame={mathCalls:Object.values(math).reduce((a,b)=>a+b,0),math:{...math},glyphDraws:metrics.drawImages,glyphImageSources:metrics.drawSources.size,cachedPathStrokes:metrics.pathStrokes,rebuiltCurveSegments:metrics.curveCalls};
  const resets=metrics.canvasResets;for(let i=0;i<5;i++)w.__profile.resize();
  const unchangedSizeAllocations=metrics.canvasResets-resets;
  let reads=metrics.rectReads;
  for(let i=0;i<200;i++)w.document.body.dispatchEvent(new w.PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:40,clientY:30}));
  const outsidePointerReads=metrics.rectReads-reads;reads=metrics.rectReads;
  for(let i=0;i<200;i++)w.document.getElementById('hero').dispatchEvent(new w.PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:700,clientY:400}));
  f.advance(32);const insidePointerReads=metrics.rectReads-reads;
  w.document.documentElement.classList.add('is-zooming');const callbacks=metrics.rafCallbacks;f.advance(1000);
  const report={method:'Deterministic DOM/canvas simulation; mocked 8px glyph widths; not browser FPS, GPU timings or a count of every arithmetic operation',viewport:{width:1440,height:960},atlasWarmupSlices:warmup,sourceSha256:createHash('sha256').update(html).digest('hex'),frame,unchangedSizeAllocations,outsidePointerReads,insidePointerReads,zoomCallbacks:metrics.rafCallbacks-callbacks,zoomPendingFrames:f.pendingRafs};
  if(unchangedSizeAllocations||outsidePointerReads||insidePointerReads>1||f.pendingRafs||frame.glyphImageSources!==1||frame.rebuiltCurveSegments||!frame.cachedPathStrokes)throw Error('Performance regression: '+JSON.stringify(report));
  fs.mkdirSync(path.join(root,'reports'),{recursive:true});
  fs.writeFileSync(path.join(root,'reports/performance.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
} finally { await f.close(); }
