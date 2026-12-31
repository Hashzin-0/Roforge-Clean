"use client";
import {useEffect} from "react";

export type FireworkLight = {x:number;y:number; color:string; energy?:number; radius?:number};
type RGB = [number,number,number];
type Pulse = {x:number;y:number;rgb:RGB;energy:number;radius:number;at:number};
type Surface = {rect:DOMRect; path:Path2D; text?:{value:string;font:string;x:number;y:number}; kind:"edge"|"surface"|"text"};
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

const surfacesSelector='button, a[href], h1, h2, h3, h4, p, [role="button"], [data-firework-surface], [data-text], .layer-label, .catalog-card, .card, .cd, .pnl, article';
function geometry(el:Element,rect:DOMRect,style:CSSStyleDeclaration){
 const path=new Path2D();
 // Preserve CSS polygon clip paths (including chamfers) when supplied in px or %.
 const polygon=style.clipPath.match(/^polygon\((.*)\)$/);
 if(polygon){
  const points=polygon[1].replace(/^(evenodd|nonzero)\s*,\s*/,"").split(",")
   .map(p=>p.trim().match(/calc\([^)]*\)|[^\s]+/g)||[]);
  const val=(v:string,size:number)=>{
   const calc=v.match(/^calc\(\s*([\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)$/);
   if(calc)return +calc[1]*size/100+(calc[2]==="+"?1:-1)*+calc[3];
   return v.endsWith("%")?parseFloat(v)*size/100:parseFloat(v);
  };
  const coords=points.map(([x,y])=>[val(x,rect.width),val(y,rect.height)]);
  if(coords.length>=3&&coords.every(p=>p.every(Number.isFinite))){
   coords.forEach(([x,y],i)=>i?path.lineTo(rect.left+x,rect.top+y):path.moveTo(rect.left+x,rect.top+y));
   path.closePath();return path;
  }
 }
 const radius=(v:string)=>{
  const [x,y=x]=v.split(/\s+/),read=(s:string,size:number)=>s.endsWith("%")?parseFloat(s)*size/100:parseFloat(s)||0;
  return new DOMPoint(Math.min(read(x,rect.width),rect.width/2),Math.min(read(y,rect.height),rect.height/2));
 };
 const corners=[style.borderTopLeftRadius,style.borderTopRightRadius,style.borderBottomRightRadius,style.borderBottomLeftRadius].map(radius);
 const shape=style.getPropertyValue("corner-shape");
 if(shape.includes("bevel")){
  const [tl,tr,br,bl]=corners,x=rect.left,y=rect.top,w=rect.width,h=rect.height;
  path.moveTo(x+tl.x,y);path.lineTo(x+w-tr.x,y);path.lineTo(x+w,y+tr.y);
  path.lineTo(x+w,y+h-br.y);path.lineTo(x+w-br.x,y+h);path.lineTo(x+bl.x,y+h);
  path.lineTo(x,y+h-bl.y);path.lineTo(x,y+tl.y);path.closePath();
 }else path.roundRect(rect.left,rect.top,rect.width,rect.height,corners);
 return path;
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
  const invalidate=()=>{dirty=true;};
  const resize=()=>{
   width=window.innerWidth;height=window.innerHeight;
   const dpr=Math.min(window.devicePixelRatio||1,1.5);
   canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);dirty=true;
  };
  const measure=()=>{
   dirty=false;const result:Surface[]=[];
   for(const el of document.querySelectorAll(surfacesSelector)){
    if(result.length>=220)break;
    if(el===canvas||el.closest('[aria-hidden="true"], [data-firework-lighting]'))continue;
    const r=el.getBoundingClientRect();
    if(r.width<8||r.height<8||r.right<0||r.bottom<0||r.left>width||r.top>height)continue;
    const style=getComputedStyle(el);
    if(style.visibility==="hidden"||style.display==="none"||+style.opacity===0)continue;
    const isText=/^(H[1-4]|P)$/.test(el.tagName)||el.matches("[data-text],.layer-label");
    if(!isText){result.push({rect:r,path:geometry(el,r,style),kind:"surface"});continue;}
    // Measure each actual text node so multi-line and inline styles stay local.
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    let node:Node|null;
    while((node=walker.nextNode())&&result.length<220){
     const value=node.textContent||"";if(!value.trim())continue;
     const parent=node.parentElement;if(!parent)continue;
     const ts=getComputedStyle(parent),range=document.createRange();range.selectNodeContents(node);
     // A single-line node can be painted as text; multiline fallback is a
     // clipped local sheen rather than an inaccurate line of glyphs.
     const rects=Array.from(range.getClientRects());
     if(rects.length===1){
      const tr=rects[0];if(tr.width&&tr.height){
       const path=new Path2D();path.rect(tr.left,tr.top,tr.width,tr.height);
       result.push({rect:tr,path,kind:"text",text:{value,font:ts.font||`${ts.fontSize} ${ts.fontFamily}`,x:tr.left,y:tr.top+parseFloat(ts.fontSize)*.82}});
      }
     }else for(const tr of rects){if(!tr.width||!tr.height)continue;const path=new Path2D();path.rect(tr.left,tr.top,tr.width,tr.height);result.push({rect:tr,path,kind:"edge"});}
    }
   }
   surfaces=result;
  };
  const draw=(now:number)=>{
   raf=0;if(dead)return;
   if(reduced.matches||document.hidden){pulses=[];ctx.clearRect(0,0,width,height);return;}
   if(dirty)measure();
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
    for(const s of surfaces){
     const r=s.rect;
     const nx=clamp(p.x,r.left,r.right),ny=clamp(p.y,r.top,r.bottom);
     const dist=Math.hypot(nx-p.x,ny-p.y);
     const a=fireworkLightStrength(dist,p.radius,age,p.energy);
     if(a<.015)continue;
     ctx.save();ctx.clip(s.path);
     if(s.kind==="text"&&s.text){
      ctx.font=s.text.font;ctx.textBaseline="alphabetic";ctx.fillStyle=rgba(p.rgb,.42*a);
      ctx.shadowColor=rgba(p.rgb,.5*a);ctx.shadowBlur=7;ctx.fillText(s.text.value,s.text.x,s.text.y);
     }else{
      // Directional reflection follows the source and is clipped to the surface.
      const gx=clamp(p.x,r.left,r.right),gy=clamp(p.y,r.top,r.bottom);
      const span=Math.max(40,Math.min(220,Math.hypot(r.width,r.height)*.7));
      const g=ctx.createRadialGradient(gx,gy,0,gx,gy,span);
      g.addColorStop(0,rgba(p.rgb,.26*a));g.addColorStop(.45,rgba(p.rgb,.095*a));g.addColorStop(1,rgba(p.rgb,0));
      ctx.fillStyle=g;ctx.fillRect(r.left,r.top,r.width,r.height);
     }
     ctx.restore();
     if(s.kind==="surface"){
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
   if(!raf)raf=requestAnimationFrame(draw);
  };
  const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;pulses=[];ctx.clearRect(0,0,width,height);}};
  // Do not rescan the whole page for our own decorative animation or the
  // scrambler's changing glyphs. Real content and layout changes still
  // invalidate the cached geometry.
  const decoration='[data-firework-lighting], [data-ny-finale-layer], .rf-seasonal-sky, .rf-clock-dock';
  const isDecoration=(node:Node)=>Boolean((node instanceof Element?node:node.parentElement)?.closest(decoration));
  const observer=new MutationObserver(records=>{
   if(records.some(r=>!isDecoration(r.target)&&
    (r.type==="characterData"||[...r.addedNodes,...r.removedNodes].some(n=>!isDecoration(n)))))invalidate();
  });
  observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  resize();
  window.addEventListener(eventName,onLight);window.addEventListener("resize",resize);
  window.addEventListener("scroll",invalidate,{passive:true,capture:true});
  document.addEventListener("visibilitychange",visibility);
  return ()=>{dead=true;observer.disconnect();cancelAnimationFrame(raf);window.removeEventListener(eventName,onLight);window.removeEventListener("resize",resize);window.removeEventListener("scroll",invalidate,true);document.removeEventListener("visibilitychange",visibility);canvas.remove();};
 },[enabled]);
 return null;
}
