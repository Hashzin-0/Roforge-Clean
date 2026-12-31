"use client";
import {useEffect} from "react";
import {elementSurface,hasPaint,paintBranchOpacity} from "./firework-surface-geometry";
import {cssLength} from "./snow-surface-geometry";

export type FireworkLight = {x:number;y:number; color:string; energy?:number; radius?:number};
type RGB = [number,number,number];
type Pulse = {x:number;y:number;rgb:RGB;energy:number;radius:number;at:number};
type Affine=readonly [number,number,number,number,number,number];
type Surface = {rect:DOMRect; path?:Path2D; fill?:boolean; border?:boolean; text?:{value:string;font:string;x:number;y:number;letterSpacing:string;direction:CanvasDirection;matrix:Affine;opacity:number;clip?:readonly [number,number,number,number];glyphs?:{value:string;offset:number}[]}; opacity?:number; kind:"surface"|"text"};
type SurfaceLight={surface:Surface;gx:number;gy:number;dist:number;span:number};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));

/** Colors are supplied by the same burst palette used to paint the fireworks. */
export function fireworkLightRGB(color:string):RGB {
 const hex=color.match(/^#([\da-f]{6}|[\da-f]{3})$/i);
 if(hex){const h=hex[1].length===3?hex[1].split("").map(c=>c+c).join(""):hex[1];
  return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)) as RGB;}
 const rgb=color.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
 if(rgb)return rgb.slice(1,4).map(n=>clamp(+n,0,255)) as RGB;
 const hsl=color.match(/^hsla?\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i);
 if(hsl){const h=((+hsl[1]%360)+360)%360/60,s=clamp(+hsl[2]/100,0,1),l=clamp(+hsl[3]/100,0,1);
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h%2-1)),m=l-c/2;
  const v=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];
  return v.map(n=>Math.round((n+m)*255)) as RGB;}
 return [255,181,94];
}
/** Inverse-square-like spatial falloff with a finite smooth boundary. */
export function fireworkLightStrength(distance:number,radius:number,age:number,energy=1){
 if(age<0||age>=1600||radius<=0||distance>=radius)return 0;
 const d=clamp(distance/radius,0,1),t=clamp(age/1600,0,1);
 return clamp(energy,0,2)*(1-d*d)**2/(1+4*d*d)*(1-t)**1.7;
}
const eventName="roforge:new-year-firework-light";
/** Viewport coordinates (CSS pixels), at the actual explosion, not launch. */
export function emitFireworkLight(light:FireworkLight){
 if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent(eventName,{detail:light}));
}

const surfacesSelector='button, a[href], h1, h2, h3, h4, p, [role="button"], [data-firework-surface], [data-text], .layer-label, .catalog-card, .rf-showcase-card, .card, .cd, .pnl, article';
const textSelector='button, a[href], h1, h2, h3, h4, p, [role="button"], [data-text], .layer-label';
function transformedText(value:string,style:CSSStyleDeclaration){
 if(style.textTransform==="uppercase")return value.toLocaleUpperCase();
 if(style.textTransform==="lowercase")return value.toLocaleLowerCase();
 if(style.textTransform==="capitalize")return value.replace(/\b\p{L}/gu,s=>s.toLocaleUpperCase());
 return value;
}
/** DOM Range rectangles are viewport AABBs. Recover the local run size
 * from the composed linear transform, then anchor its oriented corners
 * to that rectangle instead of drawing a horizontal copy of a rotated glyph. */
export function textPlacement(rect:{left:number;top:number;width:number;height:number},linear:Pick<DOMMatrix,"a"|"b"|"c"|"d">,width:number,height:number){
 const {a,b,c,d}=linear,aa=Math.abs(a),ab=Math.abs(b),ac=Math.abs(c),ad=Math.abs(d);
 const det=aa*ad-ab*ac;
 let w=width,h=height;
 if(Math.abs(det)>.00001){
  const localW=(rect.width*ad-rect.height*ac)/det,localH=(aa*rect.height-ab*rect.width)/det;
  if(localW>0&&localH>0){w=localW;h=localH;}
 }
 const xMin=Math.min(0,a*w,c*h,a*w+c*h),yMin=Math.min(0,b*w,d*h,b*w+d*h);
 const sx=rect.width/(aa*w+ac*h||rect.width),sy=rect.height/(ab*w+ad*h||rect.height);
 const matrix:Affine=[a*sx,b*sy,c*sx,d*sy,rect.left-xMin*sx,rect.top-yMin*sy];
 return {matrix,width:w,height:h};
}
function angleDegrees(value:string){
 const v=parseFloat(value)||0;
 return value.endsWith("grad")?v*.9:value.endsWith("rad")?v*180/Math.PI:value.endsWith("turn")?v*360:v;
}
/** Cache one style/matrix/opacity walk per distinct ancestor per measurement.
 * Individual CSS rotate/scale properties are not included in transform's
 * computed matrix, so compose them in CSS order as well. */
type TextAncestors={matrix:DOMMatrix;opacity:number};
function textAncestors(parent:Element,cache:WeakMap<Element,TextAncestors>):TextAncestors{
 const old=cache.get(parent);if(old)return old;
 const style=getComputedStyle(parent);
 const above=parent.parentElement?textAncestors(parent.parentElement,cache):{matrix:new DOMMatrix(),opacity:1};
 let local=new DOMMatrix();
 if(style.display!=="inline"&&style.display!=="contents"){
  const rotation=style.rotate.split(/\s+/);
  if(style.rotate&&style.rotate!=="none"){
   const angle=angleDegrees(rotation.at(-1)??"0");
   if(rotation.length===1||rotation[0]==="z")local.rotateSelf(angle);
   else if(rotation[0]==="x")local.rotateAxisAngleSelf(1,0,0,angle);
   else if(rotation[0]==="y")local.rotateAxisAngleSelf(0,1,0,angle);
   else if(rotation.length===4)local.rotateAxisAngleSelf(+rotation[0],+rotation[1],+rotation[2],angle);
  }
  if(style.scale&&style.scale!=="none"){const [x,y=x,z="1"]=style.scale.split(/\s+/);const n=(s:string)=>s.endsWith("%")?parseFloat(s)/100:parseFloat(s);local.scaleSelf(n(x),n(y),n(z));}
  if(style.transform&&style.transform!=="none")local=local.multiply(new DOMMatrix(style.transform));
 }
 const result={matrix:above.matrix.multiply(local),opacity:paintBranchOpacity(parent,style,above.opacity)};
 cache.set(parent,result);return result;
}
function textClip(style:CSSStyleDeclaration,w:number,h:number):readonly [number,number,number,number]|undefined{
 const inset=style.clipPath.match(/^inset\(([^)]*)\)/);
 if(!inset)return;
 const [t,r=t,b=t,l=r]=inset[1].split(/\s+/);
 const top=cssLength(t,h),left=cssLength(l,w);
 return [left,top,Math.max(0,w-left-cssLength(r,w)),Math.max(0,h-top-cssLength(b,h))];
}
function rgba(rgb:RGB,a:number){return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(a,0,1)})`}

/** Screen-space light transport: surface-local sheen, directional rim and actual
 * text glyphs. Geometry is measured once per invalidation, never per frame. */
export function FireworkLightingLayer({enabled=true}:{enabled?:boolean}){
 useEffect(()=>{
  if(!enabled)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas=document.createElement("canvas");
  canvas.setAttribute("aria-hidden","true");
  Object.assign(canvas.style,{position:"fixed",inset:"0",width:"100%",height:"100%",pointerEvents:"none",zIndex:"40",mixBlendMode:"screen"});
  canvas.dataset.fireworkLighting="true";document.body.appendChild(canvas);
  const ctx=canvas.getContext("2d",{alpha:true,desynchronized:true});
  if(!ctx){canvas.remove();return;}
  let width=0,height=0,raf=0,dirty=true,dead=false;
  let surfaces:Surface[]=[];let pulses:Pulse[]=[];
  let animatedTitles:Element[]=[];
  const candidates=new Set<Element>(),near=new Set<Element>(),pendingTargets=new Set<Element>();
  let inventoryDirty=true,viewportDirty=true;
  const decoration='[data-firework-lighting], [data-ny-finale-layer], .rf-seasonal-sky, .rf-clock-dock, [data-new-year-cursor-fireworks]';
  const isDecoration=(node:Node)=>Boolean((node instanceof Element?node:node.parentElement)?.closest(decoration));
  const sizeObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(entries=>{
   for(const entry of entries)if(near.has(entry.target))pendingTargets.add(entry.target);
  }):null;
  const onIntersect=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(entry.isIntersecting){near.add(entry.target);pendingTargets.add(entry.target);sizeObserver?.observe(entry.target);}
    else{near.delete(entry.target);sizeObserver?.unobserve(entry.target);surfaceCache.delete(entry.target);viewportDirty=true;}
   }
  },{rootMargin:"120px 0px"}):null;
  const index=(el:Element)=>{
   if(candidates.has(el)||isDecoration(el))return;
   candidates.add(el);onIntersect?.observe(el);
  };
  const addSubtree=(target:Element)=>{
   if(target.matches(surfacesSelector))index(target);
   for(const child of target.querySelectorAll(surfacesSelector))index(child);
  };

  const surfaceCache=new Map<Element,Surface[]>();
  const geometryAnimations=new Map<Animation,{target:Element;layout:boolean}>();
  const trackAnimation=(animation:Animation)=>{
   const effect=animation.effect;
   if(!(effect instanceof KeyframeEffect)||!(effect.target instanceof Element))return;
   const target=effect.target;
   if(isDecoration(target)||!target.closest(surfacesSelector)&&!target.querySelector(surfacesSelector))return;
   // Ignore paint-only animations. Only geometry, clipping and visibility
   // changes can invalidate measured outlines or the position of glyphs.
   const keys=[...new Set(effect.getKeyframes().flatMap(frame=>Object.keys(frame)))];
   if(!keys.some(key=>/^(transform|translate|rotate|scale|perspective|width|height|min|max|top|right|bottom|left|inset|margin|padding|border|corner|clipPath|font|letterSpacing|lineHeight|gap|grid|flex|display|visibility|opacity|--)/.test(key)))return;
   const layout=keys.some(key=>/^(width|height|min|max|margin|padding|font|letterSpacing|lineHeight|gap|grid|flex|display)/.test(key));
   geometryAnimations.set(animation,{target,layout});
  };
  const animationsChanged=(event:Event)=>{
   if(event.target instanceof Element&&!isDecoration(event.target)){
    event.target.getAnimations().forEach(trackAnimation);
    pendingTargets.add(event.target);
   }
  };
  const animationEnded=(event:Event)=>{
   if(event.target instanceof Element&&!isDecoration(event.target))pendingTargets.add(event.target);
  };
  const geometryMoving=()=>{
   const targets=new Set<Element>();
   for(const [animation,{target,layout}] of geometryAnimations){
    if(!target.isConnected||animation.playState==="finished"||animation.playState==="idle"){
     geometryAnimations.delete(animation);pendingTargets.add(layout?target.parentElement??target:target);continue;
    }
    if(animation.playState!=="running"&&!animation.pending)continue;
    targets.add(layout?target.parentElement??target:target);
   }
   for(const title of animatedTitles)if(title.isConnected&&title.classList.contains("is-playing"))targets.add(title);
   return targets;
  };
  // A pulse's origin/radius and measured surface bounds do not move during
  // its life. Cache their intersections until geometry is invalidated.
  // The per-frame temporal intensity and every canvas draw remain unchanged.
  const intersections=new WeakMap<Pulse,{version:Surface[];lit:SurfaceLight[]}>();
  const litSurfaces=(pulse:Pulse)=>{
   const cached=intersections.get(pulse);
   if(cached?.version===surfaces)return cached.lit;
   const lit:SurfaceLight[]=[];
   for(const surface of surfaces){
    const r=surface.rect,gx=clamp(pulse.x,r.left,r.right),gy=clamp(pulse.y,r.top,r.bottom);
    const dist=Math.hypot(gx-pulse.x,gy-pulse.y);
    // A pulse never contributes outside its radius, even at maximum energy.
    if(dist>=pulse.radius)continue;
    lit.push({surface,gx,gy,dist,span:Math.max(40,Math.min(220,Math.hypot(r.width,r.height)*.7))});
   }
   intersections.set(pulse,{version:surfaces,lit});return lit;
  };
  const invalidate=()=>{viewportDirty=true;};
  const resize=()=>{
   width=window.innerWidth;height=window.innerHeight;
   const dpr=Math.min(window.devicePixelRatio||1,1.5);
   canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);viewportDirty=true;
  };
  const measure=(targets:Set<Element>)=>{
   const ancestorCache=new WeakMap<Element,TextAncestors>();
   let elements=new Set<Element>();
   if(inventoryDirty){
    inventoryDirty=false;
    for(const el of document.querySelectorAll(surfacesSelector))index(el);
    // Prime the first frame, before IntersectionObserver's async delivery.
    elements=new Set(candidates);
   }else if(viewportDirty){
    elements=new Set(onIntersect?near:candidates);
   }
   for(const target of targets){
    if(!target.isConnected||isDecoration(target))continue;
    const nearest=target.closest(surfacesSelector);
    if(nearest){index(nearest);elements.add(nearest);}
    if(target.matches(surfacesSelector)){index(target);elements.add(target);}
    for(const child of target.querySelectorAll(surfacesSelector)){
     const known=candidates.has(child);index(child);if(!onIntersect||near.has(child)||!known)elements.add(child);
    }
   }
   viewportDirty=false;
   const measureElement=(el:Element)=>{
    const result:Surface[]=[];
    if(el===canvas||el.closest('[aria-hidden="true"], [data-firework-lighting]'))return result;
    const r=el.getBoundingClientRect();
    if(r.right>=0&&r.bottom>=-120&&r.left<=width&&r.top<=height+120)near.add(el);
    if(r.width<8||r.height<8||r.right<0||r.bottom<0||r.left>width||r.top>height)return result;
    const style=getComputedStyle(el);
    if(style.visibility==="hidden"||style.display==="none"||+style.opacity===0)return result;
    const surfaceOpacity=textAncestors(el,ancestorCache).opacity;
    if(surfaceOpacity<=0)return result;
    const actual=elementSurface(el,r,style);
    if(actual)result.push({rect:r,...actual,kind:"surface",opacity:surfaceOpacity});
    // Transparent actions/links and headings contribute glyphs only, never
    // their rectangular layout, and each text node is visited just once.
    if(!el.matches(textSelector))return result;
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    let node:Node|null;
    while((node=walker.nextNode())){
     const parent=node.parentElement,value=node.textContent||"";
     if(!parent||!value.trim()||parent.closest(textSelector)!==el)continue;
     // The accessible title is hidden while its real animated glyphs are
     // intentionally aria-hidden. Illuminate the visible glyphs, not the
     // duplicate accessible source or other decorative text.
     if(parent.closest('[aria-hidden="true"]')&&!parent.closest(".section-title-overlay"))continue;
     const ts=getComputedStyle(parent);
     if(ts.visibility==="hidden"||ts.display==="none"||+ts.opacity===0||(!hasPaint(ts.color)&&!ts.backgroundClip.includes("text")))continue;
     const {matrix:linear,opacity}=textAncestors(parent,ancestorCache);

     if(opacity<=0)continue;
     const range=document.createRange();range.selectNodeContents(node);
     const rects=Array.from(range.getClientRects());
     ctx.font=ts.font||`${ts.fontSize} ${ts.fontFamily}`;
     const font=ctx.font,letterSpacing=ts.letterSpacing==="normal"?"0px":ts.letterSpacing;
     ctx.letterSpacing=letterSpacing;
     const metrics=ctx.measureText("Mg"),ascent=metrics.fontBoundingBoxAscent||parseFloat(ts.fontSize)*.8;
     const descent=metrics.fontBoundingBoxDescent||parseFloat(ts.fontSize)*.2;
     const direction=ts.direction==="rtl"?"rtl":"ltr";
     const add=(text:string,tr:DOMRect)=>{
      if(!tr.width||!tr.height||!text.trim())return;
      const value=transformedText(text,ts);
      let localWidth=ctx.measureText(value).width,glyphs:NonNullable<NonNullable<Surface["text"]>["glyphs"]>|undefined;
      // Legacy/mobile Canvas implementations may expose letterSpacing
      // without accepting its setter. Preserve explicit spacing using a
      // measured grapheme run only in that case, not in every text draw.
      const spacing=parseFloat(letterSpacing)||0;
      if(spacing){
       const nativeSpacing=ctx.letterSpacing===letterSpacing;
       ctx.letterSpacing="0px";
       const parts=typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(value),p=>p.segment):Array.from(value);
       let prefix="";glyphs=parts.map((part,i)=>{
        const offset=ctx.measureText(prefix).width+spacing*i;prefix+=part;return {value:part,offset};
       });
       if(!nativeSpacing)localWidth+=spacing*parts.length;
       ctx.letterSpacing=letterSpacing;
      }
      const placement=textPlacement(tr,linear,localWidth,ascent+descent);
      result.push({rect:tr,kind:"text",text:{value,font,letterSpacing,direction,
       x:direction==="rtl"?placement.width:0,y:(placement.height-ascent-descent)/2+ascent,
       matrix:placement.matrix,opacity,clip:textClip(ts,placement.width,placement.height),glyphs}});
     };
     if(rects.length===1){add(value,rects[0]);continue;}
     // Preserve wrapped text as actual runs. Range coordinates select the
     // real line after browser wrapping, including alternate fonts and spans.
     let start=0,run="",line:DOMRect|null=null;
     for(const char of value){
      range.setStart(node,start);start+=char.length;range.setEnd(node,start);
      const tr=range.getBoundingClientRect();
      if(!tr.width||!tr.height)continue;
      if(line&&Math.abs(tr.top-line.top)>.5){add(run,line);run="";line=null;}
      if(line)line=new DOMRect(Math.min(line.left,tr.left),Math.min(line.top,tr.top),Math.max(line.right,tr.right)-Math.min(line.left,tr.left),Math.max(line.bottom,tr.bottom)-Math.min(line.top,tr.top));
      else line=tr;
      run+=char;
     }
     if(line)add(run,line);
    }
    return result;
   };
   for(const el of elements)surfaceCache.set(el,measureElement(el));
   // Remove disconnected nodes; never retain detached menus or old routes.
   for(const el of candidates)if(!el.isConnected){onIntersect?.unobserve(el);sizeObserver?.unobserve(el);candidates.delete(el);near.delete(el);surfaceCache.delete(el);}
   for(const el of surfaceCache.keys())if(onIntersect&&!near.has(el))surfaceCache.delete(el);
   surfaces=[...surfaceCache.values()].flat();
   animatedTitles=animatedTitles.filter(title=>title.isConnected&&title.classList.contains("is-playing"));
   for(const target of [...targets,...elements]){
    const title=target.closest(".section-title-motion.is-playing");
    if(title&&!animatedTitles.includes(title))animatedTitles.push(title);
   }
   pendingTargets.clear();dirty=false;
  };
  const draw=(now:number)=>{
   raf=0;if(dead)return;
   if(reduced.matches||document.hidden){pulses=[];ctx.clearRect(0,0,width,height);return;}
   const moving=geometryMoving();
   for(const target of pendingTargets)moving.add(target);
   if(dirty||inventoryDirty||viewportDirty||moving.size)measure(moving);
   ctx.clearRect(0,0,width,height);ctx.globalCompositeOperation="screen";
   pulses=pulses.filter(p=>now-p.at<1600);
   for(const p of pulses){
    const age=now-p.at;
    const strength=fireworkLightStrength(0,p.radius,age,p.energy);
    if(!strength)continue;
    // A diffuse atmospheric cone at the explosion, independent of UI hitboxes.
    const halo=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.radius);
    halo.addColorStop(0,rgba(p.rgb,.085*strength));halo.addColorStop(.32,rgba(p.rgb,.038*strength));halo.addColorStop(1,rgba(p.rgb,0));
    ctx.fillStyle=halo;ctx.fillRect(p.x-p.radius,p.y-p.radius,2*p.radius,2*p.radius);
    for(const {surface:s,gx,gy,dist,span} of litSurfaces(p)){
     const r=s.rect;
     const a=fireworkLightStrength(dist,p.radius,age,p.energy)*(s.opacity??1);
     if(a<.015)continue;
     ctx.save();
     if(s.kind==="text"&&s.text){
      ctx.font=s.text.font;ctx.textBaseline="alphabetic";ctx.direction=s.text.direction;ctx.textAlign=s.text.direction==="rtl"?"right":"left";
      ctx.transform(...s.text.matrix);
      if(s.text.clip){ctx.beginPath();ctx.rect(...s.text.clip);ctx.clip();}
      ctx.letterSpacing=s.text.letterSpacing;ctx.fillStyle=rgba(p.rgb,.42*a*s.text.opacity);
      if(s.text.glyphs&&ctx.letterSpacing!==s.text.letterSpacing){const sign=s.text.direction==="rtl"?-1:1;
       ctx.letterSpacing="0px";
       for(const glyph of s.text.glyphs)ctx.fillText(glyph.value,s.text.x+sign*glyph.offset,s.text.y);
      }else ctx.fillText(s.text.value,s.text.x,s.text.y);
     }else if(s.fill&&s.path){
      ctx.clip(s.path);
      // Directional reflection follows the source and is clipped to the surface.
      const g=ctx.createRadialGradient(gx,gy,0,gx,gy,span);
      g.addColorStop(0,rgba(p.rgb,.26*a));g.addColorStop(.45,rgba(p.rgb,.095*a));g.addColorStop(1,rgba(p.rgb,0));
      ctx.fillStyle=g;ctx.fillRect(r.left,r.top,r.width,r.height);
     }
     ctx.restore();
     if(s.kind==="surface"&&s.border&&s.path){
      // Specular rim: same outline as the element rather than a rectangular overlay.
      ctx.save();ctx.strokeStyle=rgba(p.rgb,.45*a);ctx.lineWidth=1.3;ctx.stroke(s.path);ctx.restore();
     }
    }
   }
   ctx.globalCompositeOperation="source-over";
   if(pulses.length)raf=requestAnimationFrame(draw);
  };
  const onLight=(e:Event)=>{
   const d=(e as CustomEvent<FireworkLight>).detail;
   if(!d||reduced.matches||document.hidden||!Number.isFinite(d.x)||!Number.isFinite(d.y))return;
   const now=performance.now();
   pulses.push({x:d.x,y:d.y,rgb:fireworkLightRGB(d.color),energy:clamp(d.energy??1,0,2),radius:clamp(d.radius??Math.max(width,height)*.65,80,1800),at:now});
   if(pulses.length>8)pulses.shift();
   if(!raf){
    // One initial inventory per active lighting session, then only track
    // the animation/transition events and the small relevant set above.
    geometryAnimations.clear();document.getAnimations().forEach(trackAnimation);
    viewportDirty=true;raf=requestAnimationFrame(draw);
   }
  };
  const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;pulses=[];ctx.clearRect(0,0,width,height);}};
  // Collect only affected branches; overlay paint/style mutations do not
  // invalidate unrelated cards or glyphs. A real new node is indexed once.
  const observer=new MutationObserver(records=>{
   for(const r of records){
    if(isDecoration(r.target)||inventoryDirty)continue;
    const target=r.target instanceof Element?r.target:r.target.parentElement;
    if(!target)continue;
    if(r.type==="childList"){
     for(const node of r.addedNodes)if(node instanceof Element&&!isDecoration(node)){
      addSubtree(node);
      if(raf)node.getAnimations({subtree:true}).forEach(trackAnimation);
     }
     for(const node of r.removedNodes)if(node instanceof Element&&!isDecoration(node)&&!target.closest(".section-title-motion,.rf-elastic-label"))viewportDirty=true;
    }
    if(target===document.body||target===document.documentElement){
     viewportDirty=true;continue;
    }
    if(target.closest(surfacesSelector)||target.querySelector(surfacesSelector)){
     pendingTargets.add(target);
     // A real text/layout edit can move siblings, but no global inventory.
     if(!target.closest(".section-title-motion,.rf-elastic-label")&&
       (r.type==="childList"||r.type==="characterData"||r.attributeName==="open"||r.attributeName==="hidden"))viewportDirty=true;
    }
   }
  });
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["class","style","d","transform","viewBox","open","hidden","aria-hidden"]});
  resize();
  window.addEventListener(eventName,onLight);window.addEventListener("resize",resize);
  window.addEventListener("scroll",invalidate,{passive:true,capture:true});
  document.addEventListener("animationstart",animationsChanged,true);
  document.addEventListener("transitionrun",animationsChanged,true);
  document.addEventListener("animationend",animationEnded,true);
  document.addEventListener("transitionend",animationEnded,true);
  document.addEventListener("visibilitychange",visibility);
  return ()=>{dead=true;observer.disconnect();onIntersect?.disconnect();sizeObserver?.disconnect();geometryAnimations.clear();cancelAnimationFrame(raf);window.removeEventListener(eventName,onLight);window.removeEventListener("resize",resize);window.removeEventListener("scroll",invalidate,true);document.removeEventListener("animationstart",animationsChanged,true);document.removeEventListener("transitionrun",animationsChanged,true);document.removeEventListener("animationend",animationEnded,true);document.removeEventListener("transitionend",animationEnded,true);document.removeEventListener("visibilitychange",visibility);canvas.remove();};
 },[enabled]);
 return null;
}
