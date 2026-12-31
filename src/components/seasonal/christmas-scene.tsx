"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { SnowmanWorld } from "./snowman-world";
import { createSnowmanFollow, type SnowFollow } from "./snowman-follow";
import { anchorIndex, appendSnowball, hitBandSample, hitSnowman, makeSnowman, nextSnowStep, resolveFollowPoint, type SnowmanModel, type SnowSurfaceAPI, type SurfacePoint } from "./snowman-model";
const ChristmasTree=lazy(()=>import("./christmas-tree-3d").then(m=>({default:m.ChristmasTree})));
import styles from "./christmas-scene.module.css";

type XY = { x:number; y:number };
type SnowBand = { key:string; label:string; x:number; step:number; heights:Float32Array; tops:Float32Array; limit:number; text:boolean; collectable:boolean };
type Flake = { x:number; y:number; vx:number; vy:number; radius:number; turn:number; phase:number; alpha:number; near:boolean; active:boolean };
type SnowHandle = { key:string; x:number; y:number; name:string; index:number };
type Engine = SnowSurfaceAPI & { collect:(key:string,index:number)=>number; shake:(x:number,y:number)=>void; redraw:()=>void; handles:()=>void; setPaused:(value:boolean)=>void };
type SurfaceStore={values:WeakMap<Element,Map<string,Float32Array>>;ids:WeakMap<Element,number>;nextId:number};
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
function snowEngine(canvas:HTMLCanvasElement,host:HTMLElement,animated:boolean,interactive:boolean,onHandles:(list:SnowHandle[])=>void,onGeometry:()=>void,store:SurfaceStore):{api:Engine;dispose:()=>void}|null{
  const ctx=canvas.getContext("2d");if(!ctx)return null;
  const layer=document.createElement("canvas"),capCtx=layer.getContext("2d");if(!capCtx)return null;
  const sprite=flakeSprite(),storage=store.values,ids=store.ids,cache=new Map<string,Float32Array>();
  let bands:SnowBand[]=[],occluders:Box[]=[],bins:SnowBand[][]=[],pool:Flake[]=[];
  let w=0,h=0,dpr=1,frame=0,last=0,handleAt=0,measureTimer=0,indexTimer=0,disposed=false,paused=false,capDirty=true;
  const stepBin=38,tracked=new Set<Element>(),onScreen=new Set<Element>();
  const intersect=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{
    for(const entry of entries){if(entry.isIntersecting)onScreen.add(entry.target);else onScreen.delete(entry.target);}scheduleMeasure();
  },{root:null,rootMargin:"0px 0px 110px 0px",threshold:0}):undefined;
  function reindex(){
    if(disposed)return;
    const next=new Set<Element>();for(const el of document.querySelectorAll(SUPPORT_SELECTOR+","+TEXT_SELECTOR))if(!host.contains(el))next.add(el);
    for(const el of tracked)if(!next.has(el)){intersect?.unobserve(el);tracked.delete(el);onScreen.delete(el);}
    for(const el of next)if(!tracked.has(el)){tracked.add(el);if(intersect)intersect.observe(el);else onScreen.add(el);}
    scheduleMeasure();
  }
  function scheduleIndex(){if(disposed||indexTimer)return;indexTimer=window.setTimeout(()=>{indexTimer=0;reindex();},90);}

  const keyOf=(el:Element)=>{let k=ids.get(el);if(k===undefined){k=++store.nextId;ids.set(el,k);}return k;};
  function bandFor(el:Element,part:string,x:number,step:number,tops:Float32Array,limit:number,text:boolean,collectable:boolean) {
    let data=storage.get(el);if(!data){data=new Map();storage.set(el,data);}
    const old=data.get(part),id=keyOf(el),levels=old&&old.length===tops.length?old:resampleProfile(old,tops.length,id,limit);data.set(part,levels);
    if(!old&&text&&limit>=4)for(let i=0;i<levels.length;i++)levels[i]=Math.min(limit*.87,limit*.41+levels[i]*1.2);
    else if(!animated&&!old)for(let i=0;i<levels.length;i++)levels[i]*=1.55;
    const label=(el.getAttribute("aria-label")||el.textContent||el.tagName).trim().replace(/\s+/g," ").slice(0,36);
    return {key:id+":"+part,label,x,step,tops,heights:levels,limit,text,collectable};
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
      if(!visible(viewportBox(rect),w,h+110)||rect.width<33||rect.height<14||rect.height>h*1.45||rect.top<0||rect.top>h+100)continue;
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
      const r=el.getBoundingClientRect();if(!visible(viewportBox(r),w,h+110)||r.height<8||r.height>h*.7)continue;texts++;
      for(const [i,word] of textWords(el,Math.min(8,MAX_WORDS-words)).entries()){
        if(word.rect.top<=5||!visible(viewportBox(word.rect),w,h+110))continue;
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
    }capDirty=true;redraw();updateHandles();onGeometry();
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
  function point(b:SnowBand,index:number):SurfacePoint{
    return {x:b.x+index*b.step,y:b.tops[index]-Math.min(b.heights[index],b.limit),anchor:{key:b.key,u:index/Math.max(1,b.tops.length-1)},label:b.label};
  }
  const api:Engine={
    hit(x,y,tolerance=16){
      let best:SurfacePoint|null=null,d=Infinity;
      for(const b of bands){const hit=hitBandSample(b.tops,b.x,b.step,x,y,tolerance);if(hit&&hit.distance<d){best=point(b,hit.index);d=hit.distance;}}
      return best;
    },
    resolve(anchor){const b=bands.find(b=>b.key===anchor.key);if(!b)return null;const p=resolveFollowPoint(b,anchor);return p&&p.x>=-30&&p.x<=w+30&&p.y>=-30&&p.y<=h+100?p:null;},
    next(anchor,target,radius,occupied){return nextSnowStep(bands,anchor,target,radius,occupied);},
    step(anchor,direction){const b=bands.find(b=>b.key===anchor.key);if(!b)return null;const i=anchorIndex(b.tops,anchor.u);if(i===null)return null;
      for(let j=i+Math.sign(direction);j>=0&&j<b.tops.length&&Math.abs(j-i)<=4;j+=Math.sign(direction)){if(Number.isFinite(b.tops[j]))return point(b,j);}return null;},
    targets(){
      return bands.flatMap(b=>{const i=anchorIndex(b.tops,.5);if(i===null||b.tops[i]<45||b.tops[i]>h-15)return [];return [point(b,i)];});
    },
    exists(anchor){const id=Number(anchor.key.split(":")[0]);return [...tracked].some(el=>ids.get(el)===id&&el.isConnected);},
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

export type ChristmasSceneProps={animated?:boolean;interactive?:boolean};
/** Mounted once by the theme shell. All decorations are opt-in and scoped;
 * no listeners intercept scrolling or unrelated pointer/touch interactions. */
export function ChristmasScene({animated=true,interactive=true}:ChristmasSceneProps){
  const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),engine=useRef<Engine|null>(null);
  const follower=useRef<SnowFollow|null>(null);
  const store=useRef<SurfaceStore>({values:new WeakMap(),ids:new WeakMap(),nextId:0});
  const carry=useRef<HTMLDivElement>(null),tree=useRef<HTMLDivElement>(null);
  const drag=useRef<{handle:SnowHandle;pointer:number;x:number;y:number;moved:boolean}|null>(null);
  const suppressClick=useRef(0),handlesRef=useRef<SnowHandle[]>([]),serial=useRef(0),blockClick=useRef<{x:number;y:number;until:number}|null>(null);
  const modelsRef=useRef<SnowmanModel[]>([]),armedRef=useRef(0);
  const [models,setModels]=useState<SnowmanModel[]>([]),[armed,setArmedState]=useState(0),[geometry,setGeometry]=useState(0),[reserve,setReserve]=useState(0);
  const [handles,setHandles]=useState<SnowHandle[]>([]),[open,setOpen]=useState(false);
  const [paused,setPaused]=useState(false),[reduced,setReduced]=useState(false),[announcement,setAnnouncement]=useState("");
  const allowMotion=animated&&!reduced;
  const setArmed=useCallback((value:number)=>{armedRef.current=value;setArmedState(value);},[]);
  const putAway=useCallback(()=>{
    const amount=armedRef.current;
    setReserve(r=>r+amount);setArmed(0);setAnnouncement("Neve guardada para usar depois.");
  },[setArmed]);
  const changeModels=useCallback((next:SnowmanModel[])=>{modelsRef.current=next;setModels(next);},[]);
  const updateModel=useCallback((id:string,next:SnowmanModel)=>changeModels(modelsRef.current.map(m=>m.id===id?next:m)),[changeModels]);
  const locate=(m:SnowmanModel)=>engine.current?.resolve(m.anchor)??null;
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)"),sync=()=>setReduced(media.matches);
    sync();media.addEventListener("change",sync);return()=>media.removeEventListener("change",sync);
  },[]);
  useEffect(()=>{
    if(!host.current||!canvas.current)return;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches&&allowMotion)return;
    const runtime=snowEngine(canvas.current,host.current,allowMotion,interactive,list=>{
      if(drag.current)return;
      const old=handlesRef.current;
      if(old.length===list.length&&old.every((p,i)=>p.key===list[i].key&&p.index===list[i].index&&Math.abs(p.x-list[i].x)<1&&Math.abs(p.y-list[i].y)<1))return;
      handlesRef.current=list;setHandles(list);
    },()=>{
      follower.current?.geometryChanged();
      if(modelsRef.current.length&&engine.current){
        const still=modelsRef.current.filter(m=>engine.current!.exists(m.anchor));
        if(still.length!==modelsRef.current.length)changeModels(still);
      }
      if(modelsRef.current.length||armedRef.current>0)setGeometry(v=>v+1);
    },store.current);
    engine.current=runtime?.api??null;
    return()=>{runtime?.dispose();engine.current=null;};
  },[allowMotion,interactive,changeModels]);
  useEffect(()=>{
    if(!host.current||!interactive||!allowMotion)return;
    const follow=createSnowmanFollow({host:host.current,surface:()=>engine.current,models:()=>modelsRef.current,
      blocked:()=>armedRef.current>0||drag.current!==null,commit:anchors=>{
        changeModels(modelsRef.current.map(m=>{const a=anchors.get(m.id);return a?{...m,anchor:a}:m;}));
      }});
    follower.current=follow;return()=>{follow.dispose();follower.current=null;};
  },[allowMotion,interactive,changeModels]);
  useEffect(()=>engine.current?.setPaused(paused),[paused]);
  useEffect(()=>{const id=requestAnimationFrame(()=>engine.current?.handles());return()=>cancelAnimationFrame(id);},[open]);
  const choose=useCallback((x:number,y:number):{model?:SnowmanModel;surface?:SurfacePoint}|null=>{
    for(const model of [...modelsRef.current].reverse()){
      const at=engine.current?.resolve(model.anchor);
      if(at&&hitSnowman(model,x-at.x,y-at.y,12)){
        return model.radii.length<3?{model}:null;
      }
    }
    const surface=engine.current?.hit(x,y,18);return surface?{surface}:null;
  },[]);
  const install=useCallback((target:{model?:SnowmanModel;surface?:SurfacePoint},mass:number)=>{
    if(mass<=0)return false;
    if(target.model){
      const next=appendSnowball(target.model,mass);if(next===target.model)return false;
      updateModel(next.id,next);setAnnouncement(next.radii.length===2?"Duas bolas! Caíram dois galhos, dois olhos e uma cenoura.": "Três bolas! Chapéu e cachecol liberados.");return true;
    }
    if(target.surface){
      if(modelsRef.current.length>=24){setAnnouncement("Há 24 bonecos; retire um para construir outro.");return false;}
      const model=makeSnowman("man"+(++serial.current),target.surface.anchor,mass);changeModels([...modelsRef.current,model]);
      setAnnouncement("Primeira bola na superfície. Recolha outra para construir o boneco.");return true;
    }return false;
  },[changeModels,updateModel]);
  const placeOn=(id:string)=>{
    const m=modelsRef.current.find(x=>x.id===id);
    if(m&&armedRef.current>0&&install({model:m},armedRef.current))setArmed(0);
  };
  const collect=(h:SnowHandle)=>{
    const amount=engine.current?.collect(h.key,h.index)??0;if(amount<=0)return;
    setArmed(armedRef.current+amount);setAnnouncement("Bola de neve pronta. Toque no topo de uma letra, card ou no boneco; ou arraste outra bola.");
  };
  function beginDrag(e:ReactPointerEvent<HTMLButtonElement>,handle:SnowHandle){
    if(e.button!==0||drag.current)return;e.stopPropagation();
    drag.current={handle,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false};suppressClick.current=0;e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveDrag(e:ReactPointerEvent<HTMLButtonElement>){
    const d=drag.current;if(!d||e.pointerId!==d.pointer)return;
    if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
    d.moved=true;suppressClick.current=performance.now()+250;e.stopPropagation();
    if(carry.current){carry.current.hidden=false;carry.current.style.transform=`translate3d(${e.clientX-19}px,${e.clientY-19}px,0)`;carry.current.dataset.valid=choose(e.clientX,e.clientY)?"yes":"no";}
  }
  function endDrag(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
    const d=drag.current;if(!d||e.pointerId!==d.pointer)return;drag.current=null;if(carry.current)carry.current.hidden=true;
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
    if(d.moved&&!cancel){
      const target=choose(e.clientX,e.clientY);
      if(target){const amount=engine.current?.collect(d.handle.key,d.handle.index)??0;const total=amount+armedRef.current;
        if(!install(target,total))setArmed(total);else setArmed(0);}
      else setAnnouncement("A neve permanece onde estava. Procure uma borda ou o topo de uma letra.");
    }else if(!cancel)collect(d.handle);
    suppressClick.current=performance.now()+250;engine.current?.handles();
  }
  // When the user has explicitly collected snow, only a completed tap on
  // a real measured surface is intercepted; pan/scroll/cancel stay native.
  useEffect(()=>{
    if(!interactive||armed<=0)return;
    let down:{x:number;y:number;pointer:number}|null=null;
    const onDown=(e:PointerEvent)=>{
      if(e.button!==0||host.current?.contains(e.target as Node))return;
      down={x:e.clientX,y:e.clientY,pointer:e.pointerId};
    };
    const onMove=(e:PointerEvent)=>{if(down&&e.pointerId===down.pointer&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>8)down=null;};
    const onCancel=()=>{down=null;};
    const onUp=(e:PointerEvent)=>{
      if(!down||e.pointerId!==down.pointer)return;
      const d=down;down=null;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>8)return;
      const target=choose(e.clientX,e.clientY);if(!target||!install(target,armedRef.current))return;
      blockClick.current={x:e.clientX,y:e.clientY,until:performance.now()+400};e.preventDefault();e.stopPropagation();setArmed(0);
    };
    const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape"&&armedRef.current>0)putAway();};
    window.addEventListener("pointerdown",onDown,{passive:true,capture:true});window.addEventListener("pointermove",onMove,{passive:true,capture:true});
    window.addEventListener("pointerup",onUp,true);window.addEventListener("pointercancel",onCancel,true);window.addEventListener("keydown",onKey);
    return()=>{window.removeEventListener("pointerdown",onDown,true);window.removeEventListener("pointermove",onMove,true);window.removeEventListener("pointerup",onUp,true);
      window.removeEventListener("pointercancel",onCancel,true);window.removeEventListener("keydown",onKey);};
  },[armed,interactive,choose,install,putAway,setArmed]);
  useEffect(()=>{
    const onClick=(e:MouseEvent)=>{const b=blockClick.current;if(!b)return;blockClick.current=null;
      if(performance.now()<=b.until&&Math.hypot(e.clientX-b.x,e.clientY-b.y)<12){e.preventDefault();e.stopImmediatePropagation();}};
    window.addEventListener("click",onClick,true);return()=>window.removeEventListener("click",onClick,true);
  },[]);
  const shakeTree=()=>{if(!tree.current)return;const r=tree.current.getBoundingClientRect();engine.current?.shake(r.left+r.width*.5,r.top+r.height*.34);setAnnouncement("Neve solta dos ramos.");};
  // Geometry changes are tied to viewport motion, not every snowfall frame.
  // Reading this state makes all visible anchors resolve again after resize.
  void geometry;
  const targets=armed?engine.current?.targets()??[]:[];
  return <div className={styles.scene} ref={host} data-christmas-scene="" data-christmas-motion={allowMotion?"on":"off"}>
    <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
    {interactive&&<>
      <div className={styles.gatherLayer}>
        {handles.map(h=><button key={h.key} type="button" aria-label={h.name+"; toque para colher ou arraste a bola"} title={h.name}
          className={styles.gather} style={{left:h.x,top:h.y}} onPointerDown={e=>beginDrag(e,h)} onPointerMove={moveDrag}
          onPointerUp={e=>endDrag(e)} onPointerCancel={e=>endDrag(e,true)}
          onClick={e=>{e.stopPropagation();if(suppressClick.current>performance.now()){suppressClick.current=0;return;}collect(h);}}>
          <span className={styles.snowball} aria-hidden="true"/></button>)}
      </div>
      <div className={styles.carry} ref={carry} hidden aria-hidden="true"><span className={styles.snowball}/></div>
      <SnowmanWorld models={models} locate={locate} surface={engine.current} update={updateModel}
        remove={id=>changeModels(modelsRef.current.filter(m=>m.id!==id))} status={setAnnouncement} armed={armed>0} placeOn={placeOn} animated={allowMotion}/>
      {armed>0&&<div className={styles.placement} aria-label="Bola de neve pronta">
        <span className={styles.snowball} aria-hidden="true"/>
        <span><strong>Neve pronta</strong><small>Toque numa borda, letra ou boneco.</small></span>
        <label className={styles.placementPick}><span className={styles.srOnly}>Escolher superfície por teclado</span>
          <select value="" aria-label="Colocar bola em superfície" onChange={e=>{const v=e.target.value;
            if(v.startsWith("man:"))placeOn(v.slice(4));else{const p=targets[Number(v)];if(p&&install({surface:p},armedRef.current))setArmed(0);}}}>
            <option value="">Escolher local</option>
            {models.filter(m=>m.radii.length<3&&locate(m)).map(m=><option key={m.id} value={"man:"+m.id}>Adicionar ao boneco ({m.radii.length} bolas)</option>)}
            {targets.map((p,i)=><option key={p.anchor.key+":"+i} value={i}>{p.label||"Superfície"} ({i+1})</option>)}
          </select>
        </label>
        <button type="button" className={styles.cancelBuild} aria-label="Cancelar colocação de neve" onClick={putAway}>×</button>
      </div>}
      <aside className={styles.station} aria-label="Interações de Natal">
        <button type="button" className={styles.stationToggle} aria-expanded={open} aria-controls="rf-xmas-station-panel"
          onClick={()=>setOpen(v=>!v)} title={open?"Recolher painel de Natal":"Abrir árvore de Natal"}>
          <svg viewBox="0 0 32 32" className={styles.toggleTree} aria-hidden="true"><path d="M16 2L6 15H11L3 24H14V29H18V24H29L21 15H26Z" fill="#6da67c" stroke="#abd1a7" strokeWidth=".8"/><path d="M16 2L18 7H14Z" fill="#ffda8e"/><path d="M7 20L25 17" stroke="#e5c579" strokeWidth="1.2"/><circle cx="10" cy="19" r="1.7" fill="#ed8c91"/><circle cx="21" cy="18" r="1.7" fill="#ffe1a1"/></svg>
          <span>Natal<small>{models.length} boneco{models.length!==1?"s":""}</small></span><span className={styles.toggleChevron} aria-hidden="true">{open?"−":"+"}</span>
        </button>
        {open&&<div id="rf-xmas-station-panel" className={styles.panel}>
          <div className={styles.panelHead}><strong>Pequeno Natal</strong>{allowMotion&&<button className={styles.pause} type="button" onClick={()=>setPaused(x=>!x)} aria-pressed={paused}>{paused?"Retomar neve":"Pausar neve"}</button>}</div>
          <div className={styles.treeFull} ref={tree}><Suspense fallback={<p className={styles.instructions}>Carregando árvore...</p>}><ChristmasTree animated={allowMotion} onShake={shakeTree}/></Suspense></div>
          {reserve>0&&<button type="button" className={styles.shake} onClick={()=>{setArmed(armedRef.current+reserve);setReserve(0);setOpen(false);}}>Usar neve guardada</button>}
          <p className={styles.instructions}>Recolha neve e construa bonecos nas bordas e letras da página. Duas bolas liberam galhos, olhos e cenoura; a terceira, chapéu e cachecol.</p>
        </div>}
      </aside>
      <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
    </>}
  </div>;
}
