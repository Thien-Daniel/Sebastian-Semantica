/* Semantica: split the rendered ink of ideographs, without changing their typeface. */
(() => {
  'use strict';
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ideograph = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
  const root = document.documentElement, cache = new Map();
  const actors = new Map();
  let frame = 0, previous = 0, pointer = null;
  const blocked = () => !fine.matches || reduce.matches || document.hidden || root.matches('.is-zooming,.theme-switching');
  const selector = '#heroTitle .title-ink, #greetingContainer .char-item, #demo-src .stroke-glyph';

  // Rasterize once on first hover. Connected ink islands preserve the real font's
  // dots/radicals. A fully connected glyph separates into four small ink regions.
  function rasterize(text, style, width, height) {
    const ratio = Math.min(devicePixelRatio || 1, 1.5), pad = 3;
    const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const key = [text,font,width.toFixed(2),height.toFixed(2),ratio].join('|');
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil((width + pad*2)*ratio); canvas.height = Math.ceil((height + pad*2)*ratio);
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    ctx.scale(ratio,ratio); ctx.font = font; ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
    const metrics = ctx.measureText(text), size = parseFloat(style.fontSize);
    const ascent = metrics.fontBoundingBoxAscent ?? size*.9, descent = metrics.fontBoundingBoxDescent ?? size*.2;
    ctx.fillText(text,pad,pad+(height-ascent-descent)/2+ascent);
    const {width:w,height:h} = canvas, pixels = ctx.getImageData(0,0,w,h), labels = new Int16Array(w*h), queue = new Int32Array(w*h);
    const groups = [];
    for(let at=0;at<labels.length;at++) {
      if(labels[at] || !pixels.data[at*4+3]) continue;
      const id = groups.length+1, group = {id,indices:[],minX:w,minY:h,maxX:0,maxY:0};
      let head=0,tail=1; queue[0]=at; labels[at]=id;
      while(head<tail) {
        const p=queue[head++], x=p%w,y=(p/w)|0; group.indices.push(p);
        group.minX=Math.min(group.minX,x);group.maxX=Math.max(group.maxX,x);group.minY=Math.min(group.minY,y);group.maxY=Math.max(group.maxY,y);
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) {
          const nx=x+dx,ny=y+dy,n=ny*w+nx;
          if(nx>=0&&nx<w&&ny>=0&&ny<h&&!labels[n]&&pixels.data[n*4+3]){labels[n]=id;queue[tail++]=n;}
        }
      }
      groups.push(group);
    }
    if(!groups.length)return null;
    let regions=groups.map(g=>g.indices);
    if(regions.length===1) {
      const g=groups[0],mx=(g.minX+g.maxX)/2,my=(g.minY+g.maxY)/2;
      regions=[[],[],[],[]];for(const p of g.indices)regions[(p%w>mx?1:0)+((p/w|0)>my?2:0)].push(p);
      regions=regions.filter(g=>g.length);
    }
    // Keep every antialiased pixel, merging tiny islands instead of dropping ink.
    while(regions.length>12 || regions.length>2&&Math.min(...regions.map(g=>g.length))<3) {
      regions.sort((a,b)=>b.length-a.length);const small=regions.pop(),p=small[0];
      let best=0,distance=Infinity;
      regions.forEach((r,i)=>{const q=r[0],d=(p%w-q%w)**2+((p/w|0)-(q/w|0))**2;if(d<distance){distance=d;best=i;}});
      regions[best].push(...small);
    }
    const pieces=regions.map(region=>{
      let minX=w,minY=h,maxX=0,maxY=0;
      for(const p of region){const x=p%w,y=p/w|0;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
      const image=document.createElement('canvas');image.width=maxX-minX+1;image.height=maxY-minY+1;
      const imageCtx=image.getContext('2d'),data=imageCtx.createImageData(image.width,image.height);
      for(const p of region){const to=((p/w|0)-minY)*image.width+p%w-minX;data.data.set(pixels.data.subarray(p*4,p*4+4),to*4);}
      imageCtx.putImageData(data,0,0);
      return {image,left:minX/ratio-pad,top:minY/ratio-pad,width:image.width/ratio,height:image.height/ratio};
    });
    const result={pieces};cache.set(key,result);if(cache.size>32)cache.delete(cache.keys().next().value);
    return result;
  }

  function dispose(actor) {
    actor.anchor.classList.remove('is-stroke-split');actor.canvas.remove();actor.canvas.width=actor.canvas.height=1;actors.delete(actor.anchor);
  }
  function reset() {
    cancelAnimationFrame(frame);frame=0;pointer=null;
    for(const actor of actors.values())dispose(actor);
  }
  const spring=(part,key,velocity,target,dt)=>{
    const offset=part[key]-target,c=part[velocity]+15*offset,decay=Math.exp(-15*dt);
    part[key]=target+(offset+c*dt)*decay;part[velocity]=(part[velocity]-15*c*dt)*decay;
  };
  function tick(now) {
    frame=0;if(!actors.size||blocked()){reset();return;}
    const dt=Math.min(.05,Math.max(.001,(now-previous)/1000));previous=now;
    let moving=false;
    for(const actor of actors.values()){
    if(!actor.anchor.isConnected||actor.anchor.classList.contains('char-out')){dispose(actor);continue;}
    const {canvas,ctx,parts,rect,pad,ratio,color}=actor;let actorMoving=false,hasForce=false;
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,canvas.width/ratio,canvas.height/ratio);
    for(const part of parts) {
      const cx=part.left+part.width/2,cy=part.top+part.height/2;
      let tx=0,ty=0,rotation=0;
      if(pointer){
        const dx=rect.left+cx-pointer.x,dy=rect.top+cy-pointer.y,d=Math.hypot(dx,dy),reach=Math.max(48,rect.height*.95);
        if(d<reach){const strength=(1-d/reach)**2,push=Math.min(34,rect.height*.4)*strength;
          hasForce=true;const angle=d>.5?Math.atan2(dy,dx):part.angle;tx=Math.cos(angle)*push;ty=Math.sin(angle)*push;rotation=Math.sin(angle)*strength*.15;}
      }
      spring(part,'x','vx',tx,dt);spring(part,'y','vy',ty,dt);spring(part,'r','vr',rotation,dt);
      actorMoving ||= Math.abs(part.x-tx)+Math.abs(part.y-ty)+Math.abs(part.r-rotation)*20+Math.abs(part.vx)*.04+Math.abs(part.vy)*.04>.025;
      ctx.save();ctx.translate(pad+cx+part.x,pad+cy+part.y);ctx.rotate(part.r);ctx.drawImage(part.image,-part.width/2,-part.height/2,part.width,part.height);ctx.restore();
    }
    ctx.globalCompositeOperation='source-in';ctx.fillStyle=color;ctx.fillRect(0,0,canvas.width/ratio,canvas.height/ratio);ctx.globalCompositeOperation='source-over';
    if(!actorMoving&&!hasForce)dispose(actor);else moving ||= actorMoving;
    }
    if(moving)frame=requestAnimationFrame(tick);
  }
  function start(anchor,event) {
    if(actors.has(anchor)){pointer={x:event.clientX,y:event.clientY};if(!frame){previous=performance.now();frame=requestAnimationFrame(tick);}return;}
    const text=anchor.textContent;if(!ideograph.test(text)||Array.from(text).length!==1)return;
    const style=getComputedStyle(anchor),rect=anchor.getBoundingClientRect();
    if(!rect.width||!rect.height||parseFloat(style.opacity)<.99)return;
    const surface=anchor.closest('#heroTitle,#greetingContainer');
    if(surface?.getAnimations({subtree:true}).some(animation=>animation.playState==='running'))return;
    if(anchor.classList.contains('char-item')&&(!anchor.classList.contains('char-in')||style.transform!=='none'&&!/^matrix\(1, 0, 0, 1, 0, 0\)$/.test(style.transform)))return;
    const raster=rasterize(text,style,rect.width,rect.height);if(!raster)return;
    const pad=48,ratio=Math.min(devicePixelRatio||1,1.5),canvas=document.createElement('canvas');
    canvas.className='stroke-fragment-overlay';canvas.setAttribute('aria-hidden','true');canvas.dataset.pieces=raster.pieces.length;
    canvas.width=Math.ceil((rect.width+pad*2)*ratio);canvas.height=Math.ceil((rect.height+pad*2)*ratio);
    canvas.style.cssText=`position:fixed;pointer-events:none;z-index:2600;left:${rect.left-pad}px;top:${rect.top-pad}px;width:${rect.width+pad*2}px;height:${rect.height+pad*2}px;`;
    document.body.append(canvas);
    const actor={anchor,canvas,ctx:canvas.getContext('2d'),rect,pad,ratio,color:style.color,parts:raster.pieces.map((p,i)=>({...p,x:0,y:0,r:0,vx:0,vy:0,vr:0,angle:i*2.4}))};
    if(actors.size>=6)dispose(actors.values().next().value);actors.set(anchor,actor);
    pointer={x:event.clientX,y:event.clientY};
    // Draw the complete shape before hiding native ink, then join the one shared loop.
    if(frame)cancelAnimationFrame(frame);previous=performance.now();tick(previous);
    anchor.classList.add('is-stroke-split');
  }
  function leave(){pointer=null;if(actors.size&&!frame){previous=performance.now();frame=requestAnimationFrame(tick);}}
  function prepareDemo() {
    const source=document.getElementById('demo-src');if(!source||source.querySelector('.stroke-glyph'))return;
    const walker=document.createTreeWalker(source,NodeFilter.SHOW_TEXT),nodes=[];
    while(walker.nextNode())if(ideograph.test(walker.currentNode.textContent))nodes.push(walker.currentNode);
    for(const node of nodes){const fragment=document.createDocumentFragment();for(const char of Array.from(node.textContent)){
      if(ideograph.test(char)){const span=document.createElement('span');span.className='stroke-glyph';span.textContent=char;fragment.append(span);}else fragment.append(document.createTextNode(char));
    }node.replaceWith(fragment);}
  }
  document.addEventListener('pointermove',event=>{
    if(blocked()||event.pointerType==='touch'){if(actors.size)reset();return;}
    if(event.target.closest?.('#demo-src'))prepareDemo();
    const anchor=event.target.closest?.(selector);if(anchor&&ideograph.test(anchor.textContent))start(anchor,event);else leave();
  },{passive:true});
  document.addEventListener('pointerout',event=>{if(!event.relatedTarget)leave();},{passive:true});
  for(const event of ['scroll','resize','pagehide','blur'])addEventListener(event,reset,{passive:true});
  document.addEventListener('visibilitychange',reset);fine.addEventListener('change',reset);reduce.addEventListener('change',reset);
  let dark=root.classList.contains('dark');
  new MutationObserver(()=>{const next=root.classList.contains('dark');if(blocked()||next!==dark)reset();dark=next;}).observe(root,{attributes:true,attributeFilter:['class']});
  const geometryObserver=new ResizeObserver(()=>{if(actors.size)reset();});
  for(const node of document.querySelectorAll('.hero-core,#greetingContainer,#demo-src'))geometryObserver.observe(node);
  const contentObserver=new MutationObserver(()=>{
    for(const actor of actors.values())if(!actor.anchor.isConnected||actor.anchor.classList.contains('char-out'))dispose(actor);
    if(!actors.size){cancelAnimationFrame(frame);frame=0;}
  });
  for(const node of document.querySelectorAll('#greetingContainer,#demo-src'))contentObserver.observe(node,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  document.fonts?.addEventListener('loadingdone',()=>{reset();cache.clear();});
})();
