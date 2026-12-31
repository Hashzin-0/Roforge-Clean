"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import styles from "./christmas-scene.module.css";

type XY = { x:number; y:number };
type SnowBand = { key:string; x:number; step:number; heights:Float32Array; tops:Float32Array; limit:number; text:boolean; collectable:boolean };
type Flake = { x:number; y:number; vx:number; vy:number; radius:number; turn:number; phase:number; alpha:number; near:boolean; active:boolean };
type SnowHandle = { key:string; x:number; y:number; name:string; index:number };
type Engine = { collect:(key:string,index:number)=>number; shake:(x:number,y:number)=>void; redraw:()=>void; handles:()=>void; setPaused:(value:boolean)=>void };
type Box = { left:number;right:number;top:number;bottom:number };
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const SUPPORT_SELECTOR = [
  "[data-christmas-snow]","header.rf-site-reference-header",".site-header",".rf-showcase-card",
  ".rf-home-reference .pnl",".rf-home-reference .row",".rf-home-reference .cd",
  ".rf-catalog-search-unit",".adaptive-detail-content .profile-stage",".profile-workspace",
  ".profile-stage",".profile-hero",".profile-roadmap article",".profile-setting-card",".reference-footer",".legal-site-footer",
  ".studio-site-header",".studio-panel",".rf-catalog-filter-bar",".btn","button:not([aria-hidden=true])",
].join(",");
const TEXT_SELECTOR="h1,h2,h3,.rf-showcase-title,.rf-stat strong,.rf-site-reference-brand";
const MAX_SUPPORTS=44,MAX_TEXT=14,MAX_WORDS=25;
const viewportBox=(r:DOMRect):Box=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom});
const visible=(r:Box,w:number,h:number)=>r.right>1&&r.left<w-1&&r.bottom>0&&r.top<h;
function resampleProfile(previous:Float32Array|undefined,n:number,seed:number,limit:number) {
  const result=new Float32Array(n);
  for(let i=0;i<n;i++){
    const t=i/Math.max(1,n-1);
    if(previous?.length){const at=t*(previous.length-1),a=Math.floor(at);result[i]=previous[a]*(1-(at-a))+previous[Math.min(previous.length-1,a+1)]*(at-a);}
    else result[i]=limit*(.13+.13*Math.sin(seed*3.1+t*19)**2+.12*Math.sin(t*41+seed)**2);
  }return result;
}
/** Supports store one value per sample, rather than an individual DOM flake.
 * Snow landing and gathering operate on this shared persistent height field. */
export function depositSnow(heights:Float32Array,index:number,mass:number,limit:number) {
  const center=clamp(Math.round(index),0,heights.length-1);
  for(let dx=-2;dx<=2;dx++){
    const i=center+dx;if(i<0||i>=heights.length)continue;
    heights[i]=Math.min(limit,heights[i]+mass*(dx===0?.44:Math.abs(dx)===1?.22:.06));
  }
}
export function gatherSnow(heights:Float32Array,index:number,radius:number,reserve=.12) {
  let mass=0;
  for(let i=Math.max(0,index-radius);i<Math.min(heights.length,index+radius+1);i++){
    const amount=Math.max(0,heights[i]-reserve);const weight=1-Math.abs(i-index)/Math.max(1,radius+1);
    const collected=amount*weight;heights[i]-=collected;mass+=collected;
  }return mass;
}
function polygonSurface(points:XY[],x:number) {
  let top=Infinity;
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1];if(x<Math.min(a.x,b.x)||x>Math.max(a.x,b.x))continue;
    if(Math.abs(a.x-b.x)<.0001)top=Math.min(top,a.y,b.y);
    else top=Math.min(top,a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x));
  }
  return Number.isFinite(top)?top:NaN;
}
function cssLength(v:string,size:number):number{
  if(v.startsWith("calc(")){
    const parts=v.slice(5,-1).match(/[+-]?\s*[\d.]+(?:px|%)/g)??[];
    return parts.reduce((sum,part)=>sum+cssLength(part.replace(/\s+/g,""),size),0);
  }
  return v.endsWith("%")?parseFloat(v)/100*size:parseFloat(v)||0;
}
function clipPolygon(clip:string,r:DOMRect):XY[]|undefined {
  const match=/^polygon\((.*)\)$/i.exec(clip);
  if(!match){
    const path=/^path\((?:nonzero,\s*|evenodd,\s*)?["'](.*)["']\)$/i.exec(clip);
    if(!path)return;
    try{const p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d",path[1]);const n=Math.min(320,Math.max(32,Math.ceil(r.width))),length=p.getTotalLength();
      if(length<=0)return;return Array.from({length:n+1},(_,i)=>{const q=p.getPointAtLength(length*i/n);return {x:r.left+q.x,y:r.top+q.y};});}catch{return;}
  }
  const raw=match[1].replace(/^(?:nonzero|evenodd)\s*,\s*/,"");
  const pts:XY[]=[];for(const p of raw.split(",")){const a=p.trim().match(/calc\([^)]*\)|[+-]?[\d.]+(?:px|%)?/g)??[];if(a.length!==2)return;pts.push({x:r.left+cssLength(a[0],r.width),y:r.top+cssLength(a[1],r.height)});}
  return pts.length>2?[...pts,pts[0]]:undefined;
}
/** Reuse real SVG card/header geometry when it exists. No rectangular
 * overlay overwrites bevels, notches, nor the SVG contour of the site. */
function svgSurface(el:Element,r:DOMRect,step:number):XY[]|undefined {
  const svg=el.querySelector<SVGElement>(".rf-showcase-card-contour,.rf-header-contour-lip");
  if(!svg)return;const p=typeof SVGGeometryElement!=="undefined"&&svg instanceof SVGGeometryElement?svg:svg.querySelector<SVGGeometryElement>("path");
  if(!p||typeof p.getTotalLength!=="function")return;
  try{
    const m=p.getScreenCTM(),l=p.getTotalLength();if(!m||l<=0)return;
    const pts:XY[]=[];const count=Math.min(320,Math.max(30,Math.ceil(r.width/step)*4));
    for(let i=0;i<=count;i++){const q=p.getPointAtLength(l*i/count),t=new DOMPoint(q.x,q.y).matrixTransform(m);pts.push({x:t.x,y:t.y});}
    const min=Math.min(...pts.map(q=>q.y));
    // The header's protrusion is a separate bottom contour, not its top.
    if(Math.abs(min-r.top)>Math.max(9,r.height*.22))return;
    return pts;
  }catch{return;}
}
function boxTop(r:DOMRect,style:CSSStyleDeclaration,x:number){
  const radius=(key:string)=>{const v=style.getPropertyValue(key).split(/\s+/);return [Math.min(r.width/2,cssLength(v[0],r.width)),Math.min(r.height/2,cssLength(v[1]||v[0],r.height))] as const;};
  const [ll,lh]=radius("border-top-left-radius"),[rl,rh]=radius("border-top-right-radius");
  const corner=style.getPropertyValue("corner-shape").trim().split(/\s+/);
  function curve(dist:number,w:number,h:number,kind:string){if(w<=0||dist>=w)return 0;
    const u=clamp(dist/w,0,1);if(kind==="bevel")return h*(1-u);if(kind==="notch")return h;
    if(kind==="scoop")return h*Math.sqrt(Math.max(0,1-u*u));
    return h*(1-Math.sqrt(Math.max(0,1-(1-u)**2)));
  }
  return r.top+Math.max(curve(x-r.left,ll,lh,corner[0]||"round"),curve(r.right-x,rl,rh,corner[1]||corner[0]||"round"));
}
function textWords(el:Element,max:number) {
  const words:{value:string;rect:DOMRect;root:Element}[]=[];
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()&&words.length<max){
    const node=walker.currentNode as Text,parent=node.parentElement;if(!parent||!node.data.trim()||parent.closest("[aria-hidden='true']"))continue;
    const s=getComputedStyle(parent);if(s.display==="none"||s.visibility==="hidden"||Number(s.opacity)===0)continue;
    const re=/\S+/gu;let m:RegExpExecArray|null;
    while((m=re.exec(node.data))&&words.length<max){
      const range=document.createRange();range.setStart(node,m.index);range.setEnd(node,m.index+m[0].length);
      const rect=range.getBoundingClientRect();if(rect.width<2||rect.height<7)continue;
      words.push({value:m[0],rect,root:parent});
    }
  }return words;
}
/** Rasterize only each measured visible word; the first covered pixel is a
 * real glyph support edge (counters/glyph gaps remain empty). Cached per
 * word+font+dimensions so scrolling doesn't rerasterize the same text. */
function glyphTops(word:string,rect:DOMRect,style:CSSStyleDeclaration,cache:Map<string,Float32Array>) {
  const step=2,cols=Math.max(2,Math.ceil(rect.width/step)),h=Math.ceil(rect.height),w=Math.ceil(rect.width);
  const font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,key=[font,style.letterSpacing,style.textTransform,word,w,h].join("|");
  let hit=cache.get(key);if(hit)return hit;
  if(w>1200||h>250)return;
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const ctx=c.getContext("2d",{willReadFrequently:true});if(!ctx)return;
  let rendered=word;if(style.textTransform==="uppercase")rendered=word.toUpperCase();else if(style.textTransform==="lowercase")rendered=word.toLowerCase();
  ctx.font=font;ctx.textBaseline="alphabetic";ctx.fillStyle="#fff";
  const m=ctx.measureText(rendered),asc=m.fontBoundingBoxAscent||m.actualBoundingBoxAscent||h*.72,des=m.fontBoundingBoxDescent||m.actualBoundingBoxDescent||h*.16;
  ctx.save();ctx.scale(w/Math.max(1,m.width),1);ctx.fillText(rendered,0,(h-asc-des)*.5+asc);ctx.restore();
  const pixels=ctx.getImageData(0,0,w,h).data;hit=new Float32Array(cols);hit.fill(NaN);
  for(let i=0;i<cols;i++){const x=Math.min(w-1,i*step),x1=Math.min(w-1,x+1);for(let y=0;y<h;y++){if(Math.max(pixels[(y*w+x)*4+3],pixels[(y*w+x1)*4+3])>145){hit[i]=y;break;}}}
  if(cache.size>160)cache.delete(cache.keys().next().value!);cache.set(key,hit);return hit;
}
function colorSnow(ctx:CanvasRenderingContext2D,x:number,y:number,depth:number){
  const g=ctx.createLinearGradient(x,y-depth-1,x,y+2);g.addColorStop(0,"rgba(255,255,255,.96)");g.addColorStop(.42,"rgba(244,252,255,.98)");g.addColorStop(.86,"rgba(188,220,239,.93)");g.addColorStop(1,"rgba(121,169,197,.64)");return g;
}
function paintSnowBand(ctx:CanvasRenderingContext2D,band:SnowBand) {
  const {tops,heights,step,x,limit}=band;
  let i=0;
  while(i<tops.length){
    while(i<tops.length&&(!Number.isFinite(tops[i])||heights[i]<.28))i++;
    const start=i;if(i>=tops.length)break;
    while(i<tops.length&&Number.isFinite(tops[i])&&heights[i]>=.28)i++;
    const end=i-1;
    if(end===start){ctx.fillStyle="rgba(245,253,255,.95)";ctx.beginPath();ctx.ellipse(x+start*step,tops[start]-heights[start]*.4,step*.54,heights[start]*.56,0,0,Math.PI*2);ctx.fill();continue;}
    const y0=tops[start],dep=Math.max(1,limit*.85);ctx.fillStyle=colorSnow(ctx,x+start*step,y0,dep);
    ctx.beginPath();ctx.moveTo(x+start*step-step*.3,tops[start]+.65);
    for(let j=start;j<=end;j++){
      const y=tops[j]-heights[j];if(j<end){const nx=x+(j+.5)*step,ny=(y+tops[j+1]-heights[j+1])*.5;ctx.quadraticCurveTo(x+j*step,y,nx,ny);}
      else ctx.lineTo(x+j*step+step*.25,y+.5);
    }
    for(let j=end;j>=start;j--)ctx.lineTo(x+j*step,tops[j]+Math.min(1.1,heights[j]*.2));
    ctx.closePath();ctx.fill();
  }
}
function flakeSprite() {
  const c=document.createElement("canvas");c.width=32;c.height=32;const ctx=c.getContext("2d");if(!ctx)return c;
  ctx.translate(16,16);ctx.strokeStyle="#f8fcff";ctx.lineWidth=1.65;ctx.lineCap="round";
  for(let i=0;i<6;i++){
    ctx.save();ctx.rotate(i*Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-13);ctx.moveTo(0,-8);ctx.lineTo(-4,-4);ctx.moveTo(0,-8);ctx.lineTo(4,-4);ctx.stroke();ctx.restore();
  }
  ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,1.5,0,Math.PI*2);ctx.fill();return c;
}
const average=(arr:Float32Array)=>arr.length?arr.reduce((s,x)=>s+x,0)/arr.length:0;

/** A single canvas, one fixed pool of flakes. Geometry is remeasured only
 * after scroll/resize/navigation/DOM changes, never inside the animation.
 * Stable per-element arrays make snow survive scrolling away and back. */
function snowEngine(canvas:HTMLCanvasElement,host:HTMLElement,animated:boolean,interactive:boolean,onHandles:(list:SnowHandle[])=>void):{api:Engine;dispose:()=>void}|null{
  const ctx=canvas.getContext("2d");if(!ctx)return null;
  const layer=document.createElement("canvas"),capCtx=layer.getContext("2d");if(!capCtx)return null;
  const sprite=flakeSprite(),storage=new WeakMap<Element,Map<string,Float32Array>>(),ids=new WeakMap<Element,number>(),cache=new Map<string,Float32Array>();
  let nextId=0,bands:SnowBand[]=[],occluders:Box[]=[],bins:SnowBand[][]=[],pool:Flake[]=[];
  let w=0,h=0,dpr=1,frame=0,last=0,handleAt=0,measureTimer=0,indexTimer=0,disposed=false,paused=false,capDirty=true;
  const stepBin=38,tracked=new Set<Element>(),onScreen=new Set<Element>();
  const intersect=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{
    for(const entry of entries){if(entry.isIntersecting)onScreen.add(entry.target);else onScreen.delete(entry.target);}scheduleMeasure();
  },{root:null,rootMargin:"0px",threshold:0}):undefined;
  function reindex(){
    if(disposed)return;
    const next=new Set<Element>();for(const el of document.querySelectorAll(SUPPORT_SELECTOR+","+TEXT_SELECTOR))if(!host.contains(el))next.add(el);
    for(const el of tracked)if(!next.has(el)){intersect?.unobserve(el);tracked.delete(el);onScreen.delete(el);}
    for(const el of next)if(!tracked.has(el)){tracked.add(el);if(intersect)intersect.observe(el);else onScreen.add(el);}
    scheduleMeasure();
  }
  function scheduleIndex(){if(disposed||indexTimer)return;indexTimer=window.setTimeout(()=>{indexTimer=0;reindex();},90);}

  const keyOf=(el:Element)=>{let k=ids.get(el);if(k===undefined){k=++nextId;ids.set(el,k);}return k;};
  function bandFor(el:Element,part:string,x:number,step:number,tops:Float32Array,limit:number,text:boolean,collectable:boolean) {
    let data=storage.get(el);if(!data){data=new Map();storage.set(el,data);}
    const old=data.get(part),id=keyOf(el),levels=old&&old.length===tops.length?old:resampleProfile(old,tops.length,id,limit);data.set(part,levels);
    if(!old&&text&&limit>=4)for(let i=0;i<levels.length;i++)levels[i]=Math.min(limit*.87,limit*.41+levels[i]*1.2);
    else if(!animated&&!old)for(let i=0;i<levels.length;i++)levels[i]*=1.55;
    return {key:id+":"+part,x,step,tops,heights:levels,limit,text,collectable};
  }
  function resize(){
    const nw=document.documentElement.clientWidth||window.innerWidth,nh=window.innerHeight;
    if(w===nw&&h===nh)return;
    w=nw;h=nh;dpr=Math.min(window.devicePixelRatio||1,1.75,Math.sqrt(2_500_000/Math.max(1,w*h)));
    canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);ctx!.setTransform(dpr,0,0,dpr,0,0);
    layer.width=canvas.width;layer.height=canvas.height;capCtx!.setTransform(dpr,0,0,dpr,0,0);capDirty=true;
    const desired=w<640?72:Math.min(160,Math.round(w/7));
    pool=Array.from({length:desired+36},(_,i)=>makeFlake(i<desired,true));last=0;
  }
  function makeFlake(active=true,randomY=false):Flake{
    const near=Math.random()>.78,radius=near?1.6+Math.random()*2.5:.55+Math.random()*1.45;
    return {x:Math.random()*w,y:randomY?Math.random()*h:-12-Math.random()*70,vx:Math.random()*20-10,vy:22+Math.random()*36+(near?15:0),radius,turn:Math.random()*6,phase:Math.random()*6,alpha:.40+Math.random()*.45,near,active};
  }
  function measure(){
    if(disposed)return;resize();bands=[];occluders=[];
    let supports=0;
    const candidates=[...onScreen].filter(el=>el.matches(SUPPORT_SELECTOR));
    for(const el of candidates){
      if(supports>=MAX_SUPPORTS||host.contains(el))continue;
      const rect=el.getBoundingClientRect();
      if(!visible(viewportBox(rect),w,h)||rect.width<33||rect.height<14||rect.height>h*1.45||rect.top<0||rect.top>h-12)continue;
      const style=getComputedStyle(el);if(style.visibility==="hidden"||style.display==="none"||Number(style.opacity)<.3)continue;
      const step=w<640?5:6,cols=Math.max(2,Math.ceil(rect.width/step)),pts=clipPolygon(style.clipPath,rect)??svgSurface(el,rect,step);
      const tops=new Float32Array(cols);for(let i=0;i<cols;i++){
        const x=Math.min(rect.right-1,rect.left+(i+.35)*step);
        tops[i]=pts?polygonSurface(pts,x):boxTop(rect,style,x);
      }
      const collectable=rect.width>=96&&!el.matches("header,.site-header,button,a,input,select,textarea,[role=button],[role=tab]")&&!el.closest("header");
      bands.push(bandFor(el,"box",rect.left+step*.35,step,tops,w<640?8:11,false,collectable));supports++;
      occluders.push(viewportBox(rect));
    }
    let texts=0,words=0;
    for(const el of onScreen){
      if(!el.matches(TEXT_SELECTOR))continue;
      if(texts>=MAX_TEXT||words>=MAX_WORDS||host.contains(el)||el.closest("button,input,select,textarea,[contenteditable=true]"))continue;
      const r=el.getBoundingClientRect();if(!visible(viewportBox(r),w,h)||r.height<8||r.height>h*.7)continue;texts++;
      for(const [i,word] of textWords(el,Math.min(8,MAX_WORDS-words)).entries()){
        if(word.rect.top<=5||!visible(viewportBox(word.rect),w,h))continue;
        const g=glyphTops(word.value,word.rect,getComputedStyle(word.root),cache);if(!g)continue;
        const tops=new Float32Array(g.length);
        for(let j=0;j<g.length;j++)tops[j]=word.rect.top+g[j]!;
        bands.push(bandFor(el,"word"+i,word.rect.left,2,tops,(word.rect.height>=30?clamp(word.rect.height*.16,4,7):Math.min(2.2,Math.max(1.15,word.rect.height*.065))),true,false));words++;
        occluders.push(viewportBox(word.rect));if(words>=MAX_WORDS)break;
      }
    }
    bins=Array.from({length:Math.ceil(w/stepBin)+2},()=>[]);
    for(const b of bands){
      const from=clamp(Math.floor(b.x/stepBin),0,bins.length-1),to=clamp(Math.floor((b.x+b.tops.length*b.step)/stepBin),0,bins.length-1);
      for(let i=from;i<=to;i++)bins[i].push(b);
    }capDirty=true;redraw();updateHandles();
  }
  function scheduleMeasure(){if(disposed||measureTimer)return;measureTimer=window.setTimeout(()=>{measureTimer=0;measure();},45);}
  function updateHandles(){
    if(!interactive||document.hidden)return;
    const out:SnowHandle[]=[];
    const blocked=Array.from(host.querySelectorAll(`.${styles.panel},.${styles.stationToggle}`)).map(el=>el.getBoundingClientRect());
    for(const band of bands.filter(b=>b.collectable).sort((a,b)=>average(b.heights)-average(a.heights))){
      if(out.length>=3)break;
      // Reserve only a small hit zone on actual snow above the surface.
      let best=-1,value=0;const candidates:{i:number;mass:number}[]=[];
      for(let i=3;i<band.heights.length-3;i++){
        const x=band.x+i*band.step,y=band.tops[i];if(!Number.isFinite(y)||y<76||y>h-100||x<28||x>w-28||blocked.some(r=>x>r.left-22&&x<r.right+22&&y-9>r.top-22&&y-9<r.bottom+22))continue;
        const mass=band.heights[i]*.4+(band.heights[i-1]+band.heights[i+1])*.3;
        if(mass>1.05)candidates.push({i,mass});
      }
      // Only test the few heaviest deposits against existing controls.
      for(const c of candidates.sort((a,b)=>b.mass-a.mass).slice(0,5)){
        const x=band.x+c.i*band.step,y=band.tops[c.i],behind=document.elementFromPoint(x,y-14);
        if(behind?.closest("button,a,input,select,textarea,[contenteditable=true],[role=button],[role=tab]")&&!host.contains(behind))continue;
        best=c.i;value=c.mass;break;
      }
      if(best<0||value<(animated?1.65:1.05))continue;
      const x=band.x+best*band.step,y=band.tops[best]-9;
      if(out.some(o=>Math.hypot(o.x-x,o.y-y)<65))continue;
      out.push({key:band.key,index:best,x,y,name:"Recolher neve acumulada"});
    }
    onHandles(out);
  }
  function landing(f:Flake,prev:number){
    const index=clamp(Math.floor(f.x/stepBin),0,bins.length-1);let landed:SnowBand|undefined,at=0,top=Infinity;
    for(const b of bins[index]??[]){
      const j=Math.round((f.x-b.x)/b.step);if(j<0||j>=b.tops.length||!Number.isFinite(b.tops[j]))continue;
      const y=b.tops[j]-b.heights[j];if(prev<=y&&f.y+f.radius>=y&&y<top){landed=b;at=j;top=y;}
    }
    if(!landed)return false;
    depositSnow(landed.heights,at,f.radius*(landed.text?.25:.69),landed.limit);capDirty=true;return true;
  }
  function redraw(){
    if(!w||!h)return;ctx!.clearRect(0,0,w,h);
    if(animated){
      for(const f of pool){
        if(!f.active||f.y<0||f.y>h)continue;
        // Distant flurries are behind content, not an opaque fullscreen veil.
        if(occluders.some(r=>f.x>r.left&&f.x<r.right&&f.y>r.top&&f.y<r.bottom))continue;
        ctx!.globalAlpha=f.alpha*(f.near?.75:.95);
        if(f.near){ctx!.save();ctx!.translate(f.x,f.y);ctx!.rotate(f.turn);const s=f.radius*2.8;ctx!.drawImage(sprite,-s*.5,-s*.5,s,s);ctx!.restore();}
        else{ctx!.fillStyle="#f2f7ff";ctx!.beginPath();ctx!.arc(f.x,f.y,f.radius,0,Math.PI*2);ctx!.fill();}
      }
    }
    ctx!.globalAlpha=1;
    if(capDirty){capCtx!.clearRect(0,0,w,h);for(const b of bands)paintSnowBand(capCtx!,b);capDirty=false;}
    ctx!.drawImage(layer,0,0,w,h);
  }
  function tick(time:number){
    frame=0;if(disposed||!animated||paused||document.hidden)return;
    const dt=last?Math.min(.05,(time-last)/1000):0;last=time;
    for(let i=0;i<pool.length;i++){
      const f=pool[i];if(!f.active)continue;const py=f.y;f.x+=(f.vx+Math.sin(time*.0008+f.phase)*13)*dt;f.y+=f.vy*dt;f.turn+=dt*(f.near?.45:.18);
      if(f.x<-14)f.x=w+12;if(f.x>w+14)f.x=-12;
      if(f.y>h+15||landing(f,py)){const respawn=i<pool.length-36;Object.assign(f,makeFlake(respawn,false));}
    }
    redraw();if(time-handleAt>900){handleAt=time;updateHandles();}
    frame=requestAnimationFrame(tick);
  }
  function start(){if(!frame&&animated&&!paused&&!document.hidden&&!disposed)frame=requestAnimationFrame(tick);}
  function visibility(){if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;}else{measure();start();}}
  const api:Engine={
    collect(key,index){
      const band=bands.find(b=>b.key===key);if(!band)return 0;
      const mass=gatherSnow(band.heights,index,Math.max(4,Math.round(34/band.step)));capDirty=true;redraw();updateHandles();return mass;
    },
    shake(x,y){
      if(!animated)return;
      for(let i=pool.length-36;i<pool.length;i++){const f=pool[i],angle=(-1.1+Math.random()*2.2);Object.assign(f,{x:x+Math.sin(angle)*18,y:y+Math.random()*22,vx:Math.sin(angle)*68,vy:42+Math.random()*50,radius:.8+Math.random()*2.0,alpha:.87,near:Math.random()>.8,active:true});}
      start();
    },redraw,handles:updateHandles,setPaused(value){paused=value;last=0;if(paused){cancelAnimationFrame(frame);frame=0;}else start();},
  };
  const resizeObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(scheduleMeasure):undefined;resizeObserver?.observe(document.body);
  const observer=new MutationObserver(records=>{if(records.some(r=>!host.contains(r.target)&&[...Array.from(r.addedNodes),...Array.from(r.removedNodes)].some(n=>n.nodeType===Node.ELEMENT_NODE)))scheduleIndex();});
  observer.observe(document.body,{childList:true,subtree:true});
  window.addEventListener("scroll",scheduleMeasure,{passive:true,capture:true});window.addEventListener("resize",scheduleMeasure,{passive:true});
  document.addEventListener("visibilitychange",visibility);reindex();measure();start();
  return {api,dispose:()=>{disposed=true;cancelAnimationFrame(frame);window.clearTimeout(measureTimer);window.clearTimeout(indexTimer);observer.disconnect();resizeObserver?.disconnect();intersect?.disconnect();tracked.clear();onScreen.clear();
    window.removeEventListener("scroll",scheduleMeasure,true);window.removeEventListener("resize",scheduleMeasure);document.removeEventListener("visibilitychange",visibility);
    pool=[];bands=[];bins=[];cache.clear();ctx.clearRect(0,0,w,h);}};
}

type OrnamentTool="light"|"ruby"|"gold"|"ice"|"star"|"bell"|"remove";
type Decoration=Exclude<OrnamentTool,"light"|"remove">;
const ornaments=[{x:50,y:24},{x:27,y:45},{x:73,y:46},{x:50,y:63},{x:23,y:82},{x:77,y:81}] as const;
const decoration:Record<Decoration,{color:string;label:string}>={
  ruby:{color:"#e8898a",label:"Enfeite carmim"},gold:{color:"#f6d48b",label:"Enfeite ouro"},
  ice:{color:"#92d8cd",label:"Enfeite verde gelo"},star:{color:"#e9c777",label:"Estrela dourada"},
  bell:{color:"#efc478",label:"Sino dourado"},
};
type Placed={kind:Decoration;lit:boolean}|null;
const defaultOrnaments:readonly Placed[]=[{kind:"star",lit:true},{kind:"ruby",lit:true},{kind:"gold",lit:true},null,{kind:"ice",lit:true},null];
const paletteTools:readonly {id:OrnamentTool;title:string}[]=[
  {id:"light",title:"Acender/apagar"},{id:"ruby",title:"Bola carmim"},{id:"gold",title:"Bola dourada"},
  {id:"ice",title:"Bola gelo"},{id:"star",title:"Estrela"},{id:"bell",title:"Sino"},{id:"remove",title:"Retirar"},
];
function OrnamentIcon({kind}:{kind:OrnamentTool}){
  return <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    {kind==="star"?<path d="M10 1.6L12.3 7.2L18.4 7.6L13.7 11.5L15.1 17.5L10 14.2L4.9 17.5L6.3 11.5L1.6 7.6L7.7 7.2Z" fill="currentColor" stroke="#fff3" strokeWidth=".6"/>:
    kind==="bell"?<><path d="M7 4Q10 1 13 4L14.2 11L17 14H3L5.8 11Z" fill="currentColor" stroke="#fff3" strokeWidth=".7"/><circle cx="10" cy="16" r="1.7" fill="currentColor"/></>:
    kind==="remove"?<path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>:
    kind==="light"?<><circle cx="10" cy="10" r="3.1" fill="currentColor"/><path d="M10 1V4M10 16V19M1 10H4M16 10H19M3.6 3.6L5.8 5.8M14.2 14.2L16.4 16.4M16.4 3.6L14.2 5.8M5.8 14.2L3.6 16.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></>:
    <><path d="M8 3H12V6H8Z" fill="#dccb95"/><circle cx="10" cy="11.5" r="6.1" fill="currentColor"/><ellipse cx="7.6" cy="8.7" rx="1.7" ry="2.4" fill="#fff7" transform="rotate(25 7.6 8.7)"/></>}
  </svg>;
}
function TreeArt(){
  return <svg className={styles.treeArt} viewBox="0 0 152 218" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="rf-xmas-trunk" x1="0" x2="1"><stop stopColor="#4b3020"/><stop offset=".48" stopColor="#9c6f3f"/><stop offset="1" stopColor="#33241c"/></linearGradient>
      <linearGradient id="rf-xmas-pine1" x1=".05" y1=".07" x2=".83" y2=".92"><stop stopColor="#72a47b"/><stop offset=".38" stopColor="#376548"/><stop offset="1" stopColor="#123b2b"/></linearGradient>
      <linearGradient id="rf-xmas-pine2" x1=".1" y1=".02" x2=".92" y2="1"><stop stopColor="#5a8661"/><stop offset=".42" stopColor="#2f6247"/><stop offset="1" stopColor="#0b2d23"/></linearGradient>
      <linearGradient id="rf-xmas-snow" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff"/><stop offset=".55" stopColor="#e2f0f1"/><stop offset="1" stopColor="#a5cbd2"/></linearGradient>
      <radialGradient id="rf-xmas-star"><stop stopColor="#fff8bc"/><stop offset=".56" stopColor="#f0cb77"/><stop offset="1" stopColor="#a66929"/></radialGradient>
    </defs>
    <ellipse cx="76" cy="207" rx="63" ry="7" fill="#cde1e8" opacity=".14"/>
    <path d="M67 165C69 182 65 198 62 207H90C84 193 84 176 85 165Z" fill="url(#rf-xmas-trunk)"/>
    <g fill="url(#rf-xmas-pine2)">
      <path d="M76 85C55 121 20 149 9 176Q23 175 19 183Q31 179 28 187Q45 182 43 189Q55 183 61 190Q76 183 92 191Q94 182 107 189Q112 180 125 184Q124 175 141 178C112 149 92 117 76 85Z"/>
      <path d="M75 59C61 94 31 119 19 144Q30 140 29 150Q42 145 39 151Q51 149 49 155Q62 150 70 158Q84 154 92 158Q98 149 111 153Q112 144 130 148C110 123 83 94 75 59Z" fill="url(#rf-xmas-pine1)"/>
      <path d="M76 31C61 67 40 90 28 117Q39 114 36 120Q47 116 49 122Q58 119 69 127Q78 121 87 127Q92 119 104 123Q105 115 118 117C97 91 84 56 76 31Z"/>
      <path d="M77 14C66 41 49 62 42 82Q50 80 49 87Q61 83 62 91Q77 84 86 93Q92 85 108 86C93 66 84 38 77 14Z" fill="url(#rf-xmas-pine1)"/>
    </g>
    <g fill="none" stroke="#a4b998" strokeWidth="1.65" opacity=".57" strokeLinecap="round">
      <path d="M76 29Q64 51 54 63M77 54Q61 82 43 89M79 64Q92 91 107 98M76 96Q57 121 39 130M79 93Q98 124 116 135M77 130Q44 162 24 163M79 145Q109 167 126 173"/>
      {[0,1,2,3].map(i=><path key={i} d={`M${35+i*9} ${165-i*6}l-7 2m${11+i*8} ${-10-i*3}l-4 5`} strokeWidth=".8"/>)}
    </g>
    <g fill="url(#rf-xmas-snow)">
      <path d="M41 80Q50 79 58 74Q65 72 63 77Q60 82 69 84Q60 89 50 86Q43 88 41 80Z"/>
      <path d="M28 116Q39 112 45 106Q54 100 58 107Q49 113 57 116Q66 117 66 121Q57 125 48 120Q39 122 36 119Z"/>
      <path d="M93 116Q100 113 106 116L118 117Q111 123 104 122Q99 119 93 120Z"/>
      <path d="M19 144Q29 142 38 136Q47 131 45 140Q45 144 56 147Q44 151 35 147Q27 151 19 144Z"/>
      <path d="M9 176Q23 175 30 169Q39 166 44 169Q47 173 58 175Q46 182 35 177Q28 182 18 180Z"/>
      <path d="M96 180Q111 171 122 174Q131 172 141 178Q133 184 123 181Q114 186 105 182Z"/>
    </g>
    <g fill="none" stroke="#d6ab67" strokeWidth="1.5" opacity=".9"><path d="M49 75Q72 88 96 79M37 115Q72 136 111 118M22 155Q76 180 126 157"/></g>
    <path d="M77 2L81 13L93 13L84 20L87 32L77 25L66 32L70 20L61 13L73 13Z" fill="url(#rf-xmas-star)" stroke="#efd897" strokeWidth="1.2"/>
  </svg>;
}
function Snowman({progress}:{progress:number}){
  const scale=[clamp(progress*3,0,1),clamp(progress*3-1,0,1),clamp(progress*3-2,0,1)];
  const body=[{cx:54,cy:114,r:31,fill:scale[0]},{cx:54,cy:73,r:23,fill:scale[1]},{cx:54,cy:39,r:17,fill:scale[2]}];
  return <svg viewBox="0 0 108 153" className={styles.snowmanArt} aria-hidden="true" focusable="false">
    <defs><radialGradient id="rf-xmas-snowman" cx=".36" cy=".22" r=".83"><stop stopColor="#fff"/><stop offset=".56" stopColor="#f3fbff"/><stop offset=".86" stopColor="#a9c8de"/><stop offset="1" stopColor="#7d9cb6"/></radialGradient><linearGradient id="rf-xmas-scarf"><stop stopColor="#e58687"/><stop offset=".6" stopColor="#a73f4c"/><stop offset="1" stopColor="#702b37"/></linearGradient></defs>
    <ellipse cx="54" cy="145" rx="38" ry="4" fill="#b2d7e6" opacity=".25"/>
    {body.map(b=><g key={b.cy}><circle cx={b.cx} cy={b.cy} r={b.r} fill="none" stroke="#c3e3ec" strokeDasharray="3 5" opacity=".38"/><circle cx={b.cx} cy={b.cy+b.r*(1-b.fill)} r={b.r*b.fill} fill="url(#rf-xmas-snowman)" opacity={b.fill>0?1:0}/></g>)}
    {scale[1]>.82&&<><g stroke="#775136" strokeWidth="2.5" strokeLinecap="round" fill="none"><path d="M35 73L16 58L7 56M16 58L16 48M73 72L95 59L102 48M95 59L104 59"/></g><circle cx="54" cy="82" r="2.1" fill="#42515b"/><circle cx="54" cy="95" r="2.1" fill="#42515b"/></>}
    {scale[2]>.85&&<><path d="M37 56Q54 63 71 56L68 65Q54 70 40 64Z" fill="url(#rf-xmas-scarf)"/><path d="M62 63L71 82L78 79L69 62Z" fill="#a73f4c"/><circle cx="48" cy="37" r="1.8" fill="#26333c"/><circle cx="60" cy="37" r="1.8" fill="#26333c"/>
    <path d="M54 41L68 43L55 46Z" fill="#ed9c45"/><path d="M48 49Q54 53 60 49" fill="none" stroke="#485057" strokeWidth="1.2" strokeLinecap="round"/><path d="M35 22H73L69 26H39Z" fill="#29373e"/><path d="M44 5H65L69 23H40Z" fill="#35464e"/><path d="M42 17H67L69 22H40Z" fill="#b14854"/></>}
  </svg>;
}

export type ChristmasSceneProps={animated?:boolean;interactive?:boolean};
/** Mounted once by the theme shell. All decorations are opt-in and scoped;
 * no listeners intercept scrolling or unrelated pointer/touch interactions. */
export function ChristmasScene({animated=true,interactive=true}:ChristmasSceneProps){
  const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),engine=useRef<Engine|null>(null);
  const carry=useRef<HTMLDivElement>(null),drop=useRef<HTMLDivElement>(null),tree=useRef<HTMLDivElement>(null);
  const drag=useRef<{handle:SnowHandle;pointer:number;x:number;y:number;moved:boolean}|null>(null);
  const suppressClick=useRef(0),handlesRef=useRef<SnowHandle[]>([]),lastTreeDrag=useRef<{x:number;pointer:number}|null>(null);
  const [handles,setHandles]=useState<SnowHandle[]>([]),[open,setOpen]=useState(false),[mass,setMass]=useState(0);
  const [placed,setPlaced]=useState<readonly Placed[]>(defaultOrnaments),[tool,setTool]=useState<OrnamentTool>("light"),[paused,setPaused]=useState(false),[reduced,setReduced]=useState(false);
  const decorate=(i:number)=>{
    const current=placed[i];
    if(tool==="remove"){if(current){setPlaced(a=>a.map((o,j)=>j===i?null:o));setAnnouncement("Enfeite retirado da árvore.");}return;}
    if(tool==="light"&&current){setPlaced(a=>a.map((o,j)=>j===i&&o?{...o,lit:!o.lit}:o));setAnnouncement(current.lit?"Enfeite apagado.":"Enfeite aceso.");return;}
    const kind=tool==="light"?"gold":tool;
    setPlaced(a=>a.map((o,j)=>j===i?{kind,lit:true}:o));setAnnouncement(decoration[kind].label+" colocado no ramo.");
  };
  const [shaking,setShaking]=useState(false),[announcement,setAnnouncement]=useState("");
  const allowMotion=animated&&!reduced,progress=clamp(mass/145,0,1);
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)"),sync=()=>setReduced(media.matches);
    sync();media.addEventListener("change",sync);return()=>media.removeEventListener("change",sync);
  },[]);
  useEffect(()=>{
    if(!host.current||!canvas.current)return;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches&&allowMotion)return;
    const runtime=snowEngine(canvas.current,host.current,allowMotion,interactive,list=>{
      // No shifting captured hitboxes while a snowball is mid-drag.
      if(drag.current)return;
      const old=handlesRef.current;
      if(old.length===list.length&&old.every((p,i)=>p.key===list[i].key&&p.index===list[i].index&&Math.abs(p.x-list[i].x)<1&&Math.abs(p.y-list[i].y)<1))return;
      handlesRef.current=list;setHandles(list);
    });
    engine.current=runtime?.api??null;return()=>{runtime?.dispose();engine.current=null;};
  },[allowMotion,interactive]);
  useEffect(()=>engine.current?.setPaused(paused),[paused]);
  useEffect(()=>{const id=requestAnimationFrame(()=>engine.current?.handles());return()=>cancelAnimationFrame(id);},[open]);
  const addSnow=(h:SnowHandle)=>{
    const collected=engine.current?.collect(h.key,h.index)??0;
    if(collected>0){setMass(m=>Math.min(145,m+collected));setOpen(true);setAnnouncement("Neve recolhida para o boneco de neve.");}
  };
  function beginDrag(e:ReactPointerEvent<HTMLButtonElement>,handle:SnowHandle){
    if(e.button!==0||drag.current)return;e.stopPropagation();
    drag.current={handle,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false};suppressClick.current=0;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveDrag(e:ReactPointerEvent<HTMLButtonElement>){
    const d=drag.current;if(!d||e.pointerId!==d.pointer)return;
    if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
    if(!d.moved){d.moved=true;setOpen(true);suppressClick.current=performance.now()+250;}
    e.stopPropagation();
    if(carry.current){carry.current.hidden=false;carry.current.style.transform=`translate3d(${e.clientX-19}px,${e.clientY-19}px,0)`;}
    const box=drop.current?.getBoundingClientRect();
    drop.current?.classList.toggle(styles.dropActive,!!box&&e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom);
  }
  function endDrag(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
    const d=drag.current;if(!d||e.pointerId!==d.pointer)return;drag.current=null;drop.current?.classList.remove(styles.dropActive);
    if(carry.current)carry.current.hidden=true;
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
    if(d.moved){
      const box=drop.current?.getBoundingClientRect(),inside=box&&e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom;
      if(!cancel&&inside)addSnow(d.handle);
      else setAnnouncement("Neve permanece onde estava.");
      suppressClick.current=performance.now()+250;
    }else if(!cancel){
      // Pointer up is the actual activation. The hitbox may move as the
      // pile shrinks, so do not depend on a synthesized mobile click.
      suppressClick.current=performance.now()+250;addSnow(d.handle);
    }engine.current?.handles();
  }
  const shakeTree=()=>{
    if(!tree.current)return;
    const r=tree.current.getBoundingClientRect();engine.current?.shake(r.left+r.width*.5,r.top+r.height*.34);
    if(allowMotion)setShaking(true);
    setAnnouncement("Árvore balançada, neve solta dos ramos.");
  };
  return <div className={styles.scene} ref={host} data-christmas-scene="" data-christmas-motion={allowMotion?"on":"off"}>
    <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
    {interactive&&<>
      <div className={styles.gatherLayer}>
        {handles.map(h=><button key={h.key} type="button" aria-label={h.name+"; toque para juntar ou arraste até o boneco"} title={h.name}
          className={styles.gather} style={{left:h.x,top:h.y}} onPointerDown={e=>beginDrag(e,h)} onPointerMove={moveDrag}
          onPointerUp={e=>endDrag(e)} onPointerCancel={e=>endDrag(e,true)}
          onClick={e=>{e.stopPropagation();if(suppressClick.current>performance.now()){suppressClick.current=0;return;}addSnow(h);}}>
          <span className={styles.snowball} aria-hidden="true"/></button>)}
      </div>
      <div className={styles.carry} ref={carry} hidden aria-hidden="true"><span className={styles.snowball}/></div>
      <aside className={styles.station} aria-label="Interações de Natal">
        <button type="button" className={styles.stationToggle} aria-expanded={open} aria-controls="rf-xmas-station-panel"
          onClick={()=>setOpen(v=>!v)} title={open?"Recolher painel de Natal":"Abrir árvore e boneco de neve"}>
          <svg viewBox="0 0 32 32" className={styles.toggleTree} aria-hidden="true"><path d="M16 2L6 15H11L3 24H14V29H18V24H29L21 15H26Z" fill="#6da67c" stroke="#abd1a7" strokeWidth=".8"/><path d="M16 2L18 7H14Z" fill="#ffda8e"/><path d="M7 20L25 17" stroke="#e5c579" strokeWidth="1.2"/><circle cx="10" cy="19" r="1.7" fill="#ed8c91"/><circle cx="21" cy="18" r="1.7" fill="#ffe1a1"/></svg>
          <span>Natal<small>{Math.round(progress*100)}% de neve</small></span><span className={styles.toggleChevron} aria-hidden="true">{open?"−":"+"}</span>
        </button>
        {open&&<div id="rf-xmas-station-panel" className={styles.panel}>
          <div className={styles.panelHead}><strong>Pequeno Natal</strong>{allowMotion&&<button className={styles.pause} type="button" onClick={()=>setPaused(x=>!x)} aria-pressed={paused}>{paused?"Retomar neve":"Pausar neve"}</button>}</div>
          <div className={styles.stationContent}>
            <div className={styles.treeColumn}>
              <div className={styles.tree + (shaking?" "+styles.shaking:"")} ref={tree} onAnimationEnd={()=>setShaking(false)}>
                <TreeArt/>
                {ornaments.map((o,i)=>{const item=placed[i],info=item?decoration[item.kind]:undefined;
                  return <button type="button" key={i} aria-label={info?.label??"Ramo vazio "+(i+1)} aria-pressed={item?.lit??false}
                    title={info?.label??"Colocar enfeite"} className={styles.ornament}
                    style={{left:o.x+"%",top:o.y+"%","--bulb":info?.color??"#b8d2bd"} as CSSProperties}
                    onClick={()=>decorate(i)}>
                    {item?<span className={item.lit?styles.ornamentLit:styles.ornamentUnlit}><OrnamentIcon kind={item.kind}/></span>:
                    <span className={styles.emptyAnchor} aria-hidden="true">+</span>}
                  </button>;})}
              </div>
              <button type="button" className={styles.shake} onClick={shakeTree}
                onPointerDown={e=>{lastTreeDrag.current={x:e.clientX,pointer:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);}}
                onPointerMove={e=>{const d=lastTreeDrag.current;if(d&&d.pointer===e.pointerId&&Math.abs(e.clientX-d.x)>15){d.x=e.clientX;shakeTree();}}}
                onPointerUp={()=>{lastTreeDrag.current=null;}} onPointerCancel={()=>{lastTreeDrag.current=null;}}>Balançar árvore</button>
            </div>
            <div className={styles.drop} ref={drop} aria-label="Solte aqui a neve para construir o boneco">
              <Snowman progress={progress}/>
              <span>{Math.round(progress*100)}%</span>
              <progress max={100} value={Math.round(progress*100)} aria-label="Boneco de neve concluído"/>
              {progress>=1&&<button className={styles.reset} type="button" onClick={()=>{setMass(0);setAnnouncement("Um novo boneco de neve pode ser criado.");}}>Novo boneco</button>}
            </div>
          </div>
          <div className={styles.palette} role="group" aria-label="Enfeites da árvore">
            {paletteTools.map(p=><button type="button" className={styles.paletteTool} key={p.id}
              aria-label={p.title} title={p.title} aria-pressed={tool===p.id}
              style={{"--tool-color":p.id in decoration?decoration[p.id as Decoration].color:"#e8c982"} as CSSProperties}
              onClick={()=>{setTool(p.id);setAnnouncement(p.title+" selecionado. Escolha um ramo da árvore.");}}><OrnamentIcon kind={p.id}/></button>)}
          </div>
          <p className={styles.instructions}>Escolha um enfeite e toque num ramo. Recolha a neve dos cantos ou arraste-a até o boneco.</p>
        </div>}
      </aside>
      <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
    </>}
  </div>;
}
