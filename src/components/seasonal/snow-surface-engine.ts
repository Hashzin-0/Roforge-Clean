import {anchorIndex,hitBandSample,nextSnowStep,resolveFollowPoint,type SnowSurfaceAPI,type SurfacePoint} from "./snowman-model";
import {surfacePaint,paintBranchOpacity} from "./firework-surface-geometry";
import {contentMotion,cssTop,projectOutline,svgOutline,topEnvelope,viewportFixed,type SnowRect} from "./snow-surface-geometry";

type Band={key:string;label:string;x:number;step:number;heights:Float32Array;tops:Float32Array;limit:number;fixed:boolean;dirty:boolean;sprite?:HTMLCanvasElement;spriteBox?:SnowRect};
type Binding={owner:Element;element:Element;measure:()=>SnowRect;fixed:boolean;band:Band;base:SnowRect;offsetX:number;offsetY:number;relative:Float32Array;last:SnowRect;svg?:SVGGeometryElement;outline?:NonNullable<ReturnType<typeof svgOutline>>;matrix?:string};
export type SnowSurfaceStore={values:WeakMap<Element,Map<string,Float32Array>>;ids:WeakMap<Element,number>;nextId:number};
export const createSnowSurfaceStore=():SnowSurfaceStore=>({values:new WeakMap(),ids:new WeakMap(),nextId:0});
export type SnowHit={key:string;index:number;x:number;y:number};
export type SnowEngine=SnowSurfaceAPI&{
 snowHit:(x:number,y:number,tolerance?:number)=>SnowHit|null;
 roll:(x:number,y:number,radius:number)=>number;
 collect:(key:string,index:number)=>number;shake:(x:number,y:number)=>void;
 redraw:()=>void;setPaused:(value:boolean)=>void;
};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function depositSnow(heights:Float32Array,index:number,mass:number,limit:number,tops?:Float32Array){
 const center=clamp(Math.round(index),0,heights.length-1);
 for(let dx=-2;dx<=2;dx++){const i=center+dx;if(i>=0&&i<heights.length&&(!tops||Number.isFinite(tops[i])))
  heights[i]=Math.min(limit,heights[i]+mass*(dx===0?.44:Math.abs(dx)===1?.22:.06));}
}
export function gatherSnow(heights:Float32Array,index:number,radius:number,reserve=.12){
 let mass=0;
 for(let i=Math.max(0,index-radius);i<Math.min(heights.length,index+radius+1);i++){
  const amount=Math.max(0,heights[i]-reserve),weight=1-Math.abs(i-index)/Math.max(1,radius+1);
  const collected=amount*weight;heights[i]-=collected;mass+=collected;
 }return mass;
}
export function detachSnowSegments(tops:Float32Array,heights:Float32Array,amount:number,capacity:number){
 const result:Array<{start:number;tops:Float32Array;heights:Float32Array}>=[];
 const fraction=clamp(amount,0,1),limit=Math.min(tops.length,heights.length);
 let i=0;
 while(i<limit&&result.length<capacity){
  while(i<limit&&(!Number.isFinite(tops[i])||heights[i]*fraction<.28))i++;
  if(i>=limit)break;
  const start=i;
  while(i<limit&&i-start<24&&Number.isFinite(tops[i])&&heights[i]*fraction>=.28)i++;
  const bottom=new Float32Array(i-start),depth=new Float32Array(i-start);
  for(let j=start;j<i;j++){
   const drop=heights[j]*fraction;heights[j]-=drop;
   depth[j-start]=drop;bottom[j-start]=tops[j]-heights[j];
  }
  result.push({start,tops:bottom,heights:depth});
 }
 return result;
}
const SUPPORT=[
 "[data-christmas-snow]",".rf-header-contour-edge",".rf-theme-cord svg circle",".rf-showcase-card",".rf-notched-card",".rf-catalog-reference .cd",
 ".rf-home-reference .pnl",".rf-home-reference .row",".rf-home-reference .cd",".rf-catalog-search-unit",
 ".adaptive-detail-content .profile-stage",".profile-workspace",".profile-stage",".profile-hero",
 ".profile-roadmap article",".profile-setting-card",".reference-footer",".legal-site-footer",
 ".studio-site-header",".studio-panel",".rf-catalog-filter-bar",".btn","button:not([aria-hidden=true])"
].join(",");
// Only real headings/highlight titles, including their animated glyph spans.
const TITLE="h1,h2,h3,h4,h5,h6,.section-title-motion,.roforge-section-title,.rf-site-reference-brand,.site-brand strong,[data-snow-title]";
const TEXT=TITLE.split(",").flatMap(selector=>[selector,selector+" *"]).join(",");
const EXCLUDE=".floating-robot,.roforge-voice-agent,.pullcord-knob,.roforge-cord-notch,[data-snow-exclude]";
const hasDirectText=(el:Element)=>Array.from(el.childNodes).some(n=>n.nodeType===Node.TEXT_NODE&&!!n.textContent?.trim());
const SVG_TEXT=".word-footer .rf-glyph";
const SELECT=[SUPPORT,TEXT,SVG_TEXT].join(",");
const OVERSCAN=220;
type SnowFragment={band:Band;vx:number;vy:number;dx:number;dy:number};
type Flake={x:number;y:number;vx:number;vy:number;radius:number;turn:number;alpha:number;near:boolean;active:boolean;falling:boolean;};
function sprite(){
 const c=document.createElement("canvas");c.width=c.height=32;const ctx=c.getContext("2d");if(!ctx)return c;
 ctx.translate(16,16);ctx.strokeStyle="#f8fcff";ctx.lineWidth=1.65;ctx.lineCap="round";
 for(let i=0;i<6;i++){ctx.save();ctx.rotate(i*Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-13);
  ctx.moveTo(0,-8);ctx.lineTo(-4,-4);ctx.moveTo(0,-8);ctx.lineTo(4,-4);ctx.stroke();ctx.restore();}
 ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,1.5,0,Math.PI*2);ctx.fill();return c;
}
function paintBand(ctx:CanvasRenderingContext2D,b:Band){
 const {tops,heights,step,x,limit}=b;let i=0;
 while(i<tops.length){
  while(i<tops.length&&(!Number.isFinite(tops[i])||heights[i]<.28))i++;
  const start=i;if(i>=tops.length)break;
  while(i<tops.length&&Number.isFinite(tops[i])&&heights[i]>=.28&&(i===start||Math.abs(tops[i]-tops[i-1])<=step*1.5))i++;
  const end=i-1;
  if(end===start){ctx.fillStyle="rgba(245,253,255,.95)";ctx.beginPath();ctx.ellipse(x+start*step,tops[start]-heights[start]*.4,step*.42,heights[start]*.5,0,0,Math.PI*2);ctx.fill();continue;}
  const y=tops[start],dep=Math.max(1,limit*.85),g=ctx.createLinearGradient(x,y-dep-1,x,y+2);
  g.addColorStop(0,"rgba(255,255,255,.96)");g.addColorStop(.42,"rgba(244,252,255,.98)");g.addColorStop(.86,"rgba(188,220,239,.93)");g.addColorStop(1,"rgba(121,169,197,.64)");
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x+start*step,tops[start]+.65);
  for(let j=start;j<=end;j++){
   const y=tops[j]-heights[j];if(j<end)ctx.quadraticCurveTo(x+j*step,y,x+(j+.5)*step,(y+tops[j+1]-heights[j+1])*.5);
   else ctx.lineTo(x+j*step,y+.5);
  }
  for(let j=end;j>=start;j--)ctx.lineTo(x+j*step,tops[j]+Math.min(1.1,heights[j]*.2));
  ctx.closePath();ctx.fill();
 }
}
function words(el:Element){
 const out:Array<{value:string;range:Range;root:Element;rect:DOMRect}>=[];
 // aria-hidden artwork can still be visibly animated (e.g. title glyphs).
 if(el.closest("svg,script,style,[hidden],.sr-only"))return out;
 if(typeof el.checkVisibility==="function"&&!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return out;
 const style=getComputedStyle(el);if(style.display==="none"||style.visibility==="hidden"||+style.opacity===0)return out;
 for(const node of el.childNodes){
  if(!(node instanceof Text)||!node.data.trim())continue;
  const parts=typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(node.data),p=>({value:p.segment,index:p.index})):Array.from(node.data.matchAll(/[^]/gu),m=>({value:m[0],index:m.index!}));
  for(const {value,index} of parts){
   if(!value.trim())continue;
   const range=document.createRange();range.setStart(node,index);range.setEnd(node,index+value.length);
   // Never bridge transparent gutters between wrapped line fragments.
   const rects=Array.from(range.getClientRects());
   if(rects.length===1&&rects[0].width>=1&&rects[0].height>=5)out.push({value,range,root:el,rect:rects[0]});
  }
 }
 return out;
}
const glyphCache=new Map<string,Float32Array>();
function glyph(value:string,rect:SnowRect,style:CSSStyleDeclaration){
 const step=2,w=Math.max(1,Math.ceil(rect.width)),h=Math.max(1,Math.ceil(rect.height));
 const font=[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(" ");
 const key=[font,style.textTransform,value,w,h].join("|");
 const cached=glyphCache.get(key);if(cached)return cached;
 if(w>1600||h>300)return null;
 const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d",{willReadFrequently:true});if(!ctx)return null;
 const text=style.textTransform==="uppercase"?value.toUpperCase():style.textTransform==="lowercase"?value.toLowerCase():value;
 ctx.font=font;ctx.textBaseline="alphabetic";ctx.fillStyle="#fff";
 const m=ctx.measureText(text),asc=m.fontBoundingBoxAscent||m.actualBoundingBoxAscent||h*.72,des=m.fontBoundingBoxDescent||m.actualBoundingBoxDescent||h*.16;
 ctx.letterSpacing=style.letterSpacing==="normal"?"0px":style.letterSpacing;
 ctx.save();ctx.scale(w/Math.max(1,ctx.measureText(text).width),1);ctx.fillText(text,0,(h-asc-des)*.5+asc);ctx.restore();
 const pixels=ctx.getImageData(0,0,w,h).data,tops=new Float32Array(Math.max(2,Math.ceil(w/step)));tops.fill(NaN);
 for(let i=0;i<tops.length;i++){
  const x=Math.min(w-1,i*step),x1=Math.min(w-1,x+1);
  for(let y=0;y<h;y++)if(Math.max(pixels[(y*w+x)*4+3],pixels[(y*w+x1)*4+3])>145){tops[i]=y;break;}
 }
 if(glyphCache.size>=1024)glyphCache.delete(glyphCache.keys().next().value!);
 glyphCache.set(key,tops);return tops;
}
const visible=(r:SnowRect,w:number,h:number)=>r.left+r.width>0&&r.left<w&&r.top+r.height>-OVERSCAN&&r.top<h+OVERSCAN;
const rectEqual=(a:SnowRect,b:SnowRect)=>Math.abs(a.left-b.left)<.03&&Math.abs(a.top-b.top)<.03&&Math.abs(a.width-b.width)<.03&&Math.abs(a.height-b.height)<.03;
const sameSize=(a:SnowRect,b:SnowRect)=>Math.abs(a.width-b.width)<.04&&Math.abs(a.height-b.height)<.04;

/** Native scrolling moves the document canvas with its content, even before
 * the next JS frame. Fixed/sticky surfaces are painted on a separate canvas.
 * Geometry reads are batched before any canvas/style writes. */
export function createSnowSurfaceEngine(canvas:HTMLCanvasElement,host:HTMLElement,animated:boolean,_interactive:boolean,
 store:SnowSurfaceStore,onGeometry:()=>void):{api:SnowEngine;dispose:()=>void}|null{
 const ctx=canvas.getContext("2d");if(!ctx)return null;
 const docCanvas=document.createElement("canvas"),dc=docCanvas.getContext("2d");if(!dc)return null;
 Object.assign(docCanvas.style,{position:"absolute",left:"0",top:"0",pointerEvents:"none",zIndex:"41"});
 docCanvas.setAttribute("aria-hidden","true");docCanvas.dataset.snowDocumentLayer="true";document.body.appendChild(docCanvas);
 const flake= sprite(),tracked=new Set<Element>(),near=new Set<Element>(),bindings:Binding[]=[];
 let bands:Band[]=[],flakes:Flake[]=[],shed:SnowFragment[]=[],w=0,h=0,dpr=1,frame=0,last=0,disposed=false,paused=false;
 let indexTimer=0,dirty=true,needsMeasure=true,scrollX=window.scrollX,scrollY=window.scrollY,docTop=0,docHeight=0;
 const rectCache=new Map<Element,SnowRect>(),svgBindings=new Set<SVGGeometryElement>();
 function readRect(el:Element){let r=rectCache.get(el);if(!r){r=el.getBoundingClientRect();rectCache.set(el,r);}return r;}
 let bins:Band[][]=[],occluderBins:SnowRect[][]=[];
 const moving=new Set<Element>();
 const animationTargets=new Set<Element>();
 const interest=new Set<Element>(),measureTargets=new Set<Element>();
 let fullMeasure=true,measuringOwner:Element|undefined;

 // A style mutation can affect a binding through an ancestor or a child.
 // Index those ancestors once; do not compare every binding with every
 // unrelated animation or mutation on the page on each frame.
 function related(el:Element){
  if(interest.has(el))return true;
  for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement)if(tracked.has(p))return true;
  return false;
 }
 function motionIndex(){
  const targets=new Set<Element>([...moving,...animationTargets]),ancestors=new Set<Element>();
  for(const target of targets){
   if(!target.isConnected){targets.delete(target);animationTargets.delete(target);continue;}
   for(let p=target.parentElement;p&&p!==document.body;p=p.parentElement)ancestors.add(p);
  }
  return (b:Binding)=>{
   if(b.fixed||ancestors.has(b.element))return true;
   for(let p:Element|null=b.element;p&&p!==document.body;p=p.parentElement)if(targets.has(p))return true;
   return false;
  };
 }
 function animationStart(e:Event){if(e.target instanceof Element&&related(e.target))animationTargets.add(e.target);}
 function animationEnd(e:Event){if(e.target instanceof Element&&related(e.target)){
  moving.add(e.target);
  if(!e.target.getAnimations().some(a=>a.playState==="running"&&a.effect instanceof KeyframeEffect&&
   a.effect.getKeyframes().some(k=>Object.keys(k).some(p=>/^(transform|translate|scale|rotate|width|height|top|left|--)/.test(p)))))animationTargets.delete(e.target);
  if(!frame&&!disposed)frame=requestAnimationFrame(renderFrame);
 }}

 const stepBin=38;
 const io=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{
  for(const e of entries){if(e.isIntersecting){if(!near.has(e.target)){near.add(e.target);if(e.target.matches(SUPPORT))ro?.observe(e.target);scheduleMeasure(e.target);}}
   else if(near.delete(e.target)){ro?.unobserve(e.target);scheduleMeasure(e.target);}}
 },{rootMargin:OVERSCAN+"px 0px",threshold:0}):undefined;
 const ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(entries=>{for(const e of entries)scheduleMeasure(e.target);}):undefined;
 function keyOf(el:Element){let id=store.ids.get(el);if(id===undefined){id=++store.nextId;store.ids.set(el,id);}return id;}
 function scheduleMeasure(target?:Element){
  if(target)measureTargets.add(target);else fullMeasure=true;
  needsMeasure=true;dirty=true;if(!frame&&!disposed)frame=requestAnimationFrame(renderFrame);
 }
 function bandFor(el:Element,part:string,x:number,step:number,tops:Float32Array,limit:number,fixed:boolean):Band{
  let data=store.values.get(el);if(!data){data=new Map();store.values.set(el,data);}
  const old=data.get(part),id=keyOf(el),n=tops.length;
  let heights=old;
  if(!heights||heights.length!==n){
   heights=new Float32Array(n);
   for(let i=0;i<n;i++){
    const u=i/Math.max(1,n-1);
    heights[i]=old?.length?old[Math.round(u*(old.length-1))]:limit*(.13+.13*Math.sin(id*3.1+u*19)**2+.12*Math.sin(u*41+id)**2);
   }
   if(!old&&part.startsWith("word"))for(let i=0;i<n;i++)heights[i]=Math.min(limit*.87,limit*.41+heights[i]*1.2);
   else if(!animated&&!old)for(let i=0;i<n;i++)heights[i]*=1.55;
   data.set(part,heights);
  }
  return {key:id+":"+part,label:(el.getAttribute("aria-label")||el.textContent||el.tagName).trim().replace(/\s+/g," ").slice(0,36),
   x,step,heights,tops,limit,fixed,dirty:true};
 }
 function addBinding(el:Element,part:string,source:SnowRect,measure:()=>SnowRect,tops:Float32Array,x:number,step:number,limit:number,svg?:SVGGeometryElement){
  if(source.width<1||source.height<1)return;
  const base=source;if(base.width<.1||base.height<.1)return;
  const fixed=viewportFixed(el),band=bandFor(el,part,x,step,tops,limit,fixed);
  const relative=new Float32Array(tops.length);for(let i=0;i<tops.length;i++)relative[i]=tops[i]-source.top;
  const matrix=svg?.getScreenCTM();
  bindings.push({owner:measuringOwner??el,element:el,measure,fixed,band,base,offsetX:x-base.left,offsetY:source.top-base.top,relative,last:base,
   svg,outline:svg?svgOutline(svg)??undefined:undefined,matrix:matrix?[matrix.a,matrix.b,matrix.c,matrix.d].join(","):undefined});
  bands.push(band);if(svg)svgBindings.add(svg);
 }
 function measure(){
  needsMeasure=false;
  const owners=fullMeasure?null:new Set(measureTargets);
  fullMeasure=false;measureTargets.clear();
  const keep=owners?bindings.filter(b=>!owners.has(b.owner)):[];
  bindings.length=0;bindings.push(...keep);bands=keep.map(b=>b.band);occluderBins=[];svgBindings.clear();
  for(const b of keep)if(b.svg)svgBindings.add(b.svg);
  for(const el of owners??near){
   measuringOwner=el;
   if(!near.has(el))continue;
   if(!el.isConnected||host.contains(el)||el.closest(EXCLUDE))continue;
   const raw=el.getBoundingClientRect(),isHeaderEdge=el.matches(".rf-header-contour-edge");
   const r=isHeaderEdge?{left:raw.left,top:raw.top,width:raw.width,height:Math.max(1,raw.height)}:raw;
   if(!visible(r,w,h)||r.width<1||r.height<1)continue;
   const style=getComputedStyle(el);
   if(style.visibility==="hidden"||style.display==="none"||+style.opacity===0||typeof el.checkVisibility==="function"&&!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
   let opacity=1;for(let a:Element|null=el;a&&opacity>0;a=a.parentElement)opacity=paintBranchOpacity(a,getComputedStyle(a),opacity);
   if(opacity<=0)continue;
   if(el.matches(".rf-header-contour-edge")){
    const step=2.5,n=Math.max(2,Math.ceil(r.width/step)),tops=new Float32Array(n).fill(r.top+.5);
    addBinding(el,"header-edge",r,()=>{const e=readRect(el);return {left:e.left,top:e.top,width:e.width,height:Math.max(1,e.height)};},tops,r.left+step*.35,step,4);continue;
   }
   if(el.matches(".rf-theme-cord svg circle")&&el instanceof SVGGeometryElement){
    const step=1.5,n=Math.max(2,Math.ceil(r.width/step)),x=r.left+.5;
    const shape=svgOutline(el),proj=shape&&projectOutline(el,shape);
    if(proj){
     const tops=topEnvelope(proj.points,x,step,n,proj.jump);
     addBinding(el,"actual-edge",r,()=>readRect(el),tops,x,step,3,el);
    }continue;
   }
   if(el.matches(SVG_TEXT)){
    const paths=el.querySelectorAll<SVGGeometryElement>("path[d]"),p=paths[paths.length-1];if(!p)continue;
    const sr=p.getBoundingClientRect(),shape=svgOutline(p),projected=shape&&projectOutline(p,shape);if(!projected||!visible(sr,w,h))continue;
    const step=2,x=sr.left+step*.35,n=Math.max(2,Math.ceil(sr.width/step));
    const tops=topEnvelope(projected.points,x,step,n,projected.jump);
    addBinding(p,"word-svg",sr,()=>p.getBoundingClientRect(),tops,x,step,clamp(sr.height*.16,2,7),p);continue;
   }
   if(el.matches(TEXT)&&hasDirectText(el)){
    for(const [i,word] of words(el).entries()){
     const g=glyph(word.value,word.rect,style);if(!g)continue;
     const tops=new Float32Array(g.length);for(let j=0;j<g.length;j++)tops[j]=word.rect.top+g[j];
     // A vertical filament or isolated antialiased pixel cannot bear snow.
     for(let j=0;j<g.length;j++)if(!Number.isFinite(g[j-1])&&!Number.isFinite(g[j+1]))tops[j]=NaN;
     if(!tops.some(Number.isFinite))continue;
     // Each animated elastic glyph is measured separately, not as a whole line.
     const parent=word.root,baseParent=parent.getBoundingClientRect(),initial=word.rect;
     const measure=()=>{
      const pr=readRect(parent),sx=pr.width/Math.max(.01,baseParent.width),sy=pr.height/Math.max(.01,baseParent.height);
      return {left:pr.left+(initial.left-baseParent.left)*sx,top:pr.top+(initial.top-baseParent.top)*sy,width:initial.width*sx,height:initial.height*sy};
     };
     addBinding(el,"word"+i,word.rect,measure,tops,word.rect.left,2,
      word.rect.height>=30?clamp(word.rect.height*.12,3,6):clamp(word.rect.height*.065,1.15,2.2));
    }
   }
   if(!el.matches(SUPPORT)||r.width<33||r.height<14||r.height>h*1.45)continue;
   const step=w<640?2.5:3,x=r.left+step*.35,n=Math.max(2,Math.ceil(r.width/step));
   const path=el.querySelector<SVGGeometryElement>(".rf-showcase-card-contour");
   const shape=path&&svgOutline(path),proj=path&&shape&&projectOutline(path,shape);
   const paint=surfacePaint(style);
   if(!proj&&!paint.fill&&!paint.border)continue;
   let tops:Float32Array;
   if(proj)tops=topEnvelope(proj.points,x,step,n,proj.jump);
   else{
    // CSS polygon() is already in border-box coordinates; preserve bevels.
    const clip=style.clipPath,match=/^polygon\((.*)\)$/i.exec(clip);
    let pts:Array<{x:number;y:number}>|undefined;
    if(match){
     const raw=match[1].replace(/^(?:nonzero|evenodd)\s*,/,"");
     const len=(s:string,size:number)=>{const a=s.trim();if(a.startsWith("calc(")){
       const p=a.slice(5,-1).match(/[+-]?\s*[\d.]+(?:px|%)/g)??[];
       return p.reduce((v,t)=>{const q=t.replace(/\s+/g,"");return v+(q.endsWith("%")?parseFloat(q)*size/100:parseFloat(q)||0);},0);
      }return a.endsWith("%")?parseFloat(a)*size/100:parseFloat(a)||0;};
     pts=raw.split(",").map(v=>v.trim().match(/calc\([^)]*\)|[^\s]+/g)??[]).filter(v=>v.length===2)
      .map(v=>({x:r.left+len(v[0],r.width),y:r.top+len(v[1],r.height)}));
     if(pts.length>2)pts.push(pts[0]);else pts=undefined;
    }
    if(pts)tops=topEnvelope(pts,x,step,n);
    else{tops=new Float32Array(n);for(let i=0;i<n;i++)tops[i]=cssTop(r,style,Math.min(r.left+r.width-1,x+i*step));}
   }
   // The card's SVG contour is projected from the actual path, not its
   // rectangular article bounds (including during perspective/tilt).
   addBinding(el,"box",r,()=>readRect(el),tops,x,step,w<640?8:11,path??undefined);
  }
  measuringOwner=undefined;dirty=true;onGeometry();
  return owners;
 }
 function resize(){
  const nw=document.documentElement.clientWidth||window.innerWidth,nh=window.innerHeight;
  const nd=Math.min(window.devicePixelRatio||1,1.75,Math.sqrt(2500000/Math.max(1,nw*nh)));
  if(w===nw&&h===nh&&dpr===nd)return;
  w=nw;h=nh;dpr=nd;
  canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);ctx!.setTransform(dpr,0,0,dpr,0,0);
  flakes=Array.from({length:(w<640?72:Math.min(160,Math.round(w/7)))+36},(_,i)=>newFlake(i<(w<640?72:Math.min(160,Math.round(w/7))),true));
  fullMeasure=true;needsMeasure=true;dirty=true;
 }
 function newFlake(active:boolean,randomY=false):Flake{
  const near=Math.random()>.78,radius=near?1.6+Math.random()*2.5:.55+Math.random()*1.45;
  return {x:Math.random()*w,y:randomY?Math.random()*h:-12-Math.random()*70,vx:Math.random()*20-10,
   vy:22+Math.random()*36+(near?15:0),radius,turn:Math.random()*6,alpha:.40+Math.random()*.45,near,active,falling:false};
 }
 function rebuildBins(){
  bins=Array.from({length:Math.ceil(w/stepBin)+2},()=>[]);
  occluderBins=Array.from({length:bins.length},()=>[]);
  for(const b of bindings){
   const r=b.last,from=clamp(Math.floor(r.left/stepBin),0,bins.length-1),to=clamp(Math.floor((r.left+r.width)/stepBin),0,bins.length-1);
   for(let i=from;i<=to;i++)occluderBins[i].push(r);
  }
  for(const b of bands){
   const from=clamp(Math.floor(b.x/stepBin),0,bins.length-1),to=clamp(Math.floor((b.x+(b.tops.length-1)*b.step)/stepBin),0,bins.length-1);
   for(let i=from;i<=to;i++)bins[i].push(b);
  }
 }
 function shedBand(b:Band,amount:number,dx:number,dy:number){
  // Transfer the exact upper layer of each connected snow strip. This uses
  // its own sampled relief and location, not newly generated snowflakes.
  const capacity=384-shed.length;
  if(capacity<=0)return false;
  const fragments=detachSnowSegments(b.tops,b.heights,amount,capacity);
  for(const part of fragments){
   const band:Band={key:b.key,label:b.label,x:b.x+part.start*b.step,step:b.step,
    tops:part.tops,heights:part.heights,limit:b.limit,fixed:true,dirty:true};
   shed.push({band,dx:0,dy:0,vx:clamp(-dx*10,-100,100),vy:Math.max(0,-dy*8)+18});
  }
  return fragments.length>0;
 }
 function sync(){
  rectCache.clear();
  const sx=window.scrollX,sy=window.scrollY,dx=sx-scrollX,dy=sy-scrollY;
  const rebuilding=needsMeasure;
  let changed=needsMeasure;
  const rebuilt=needsMeasure?measure():undefined;
  if(rebuilding&&rebuilt===null){
   animationTargets.clear();
   for(const a of document.getAnimations()){const effect=a.effect;
    if(a.playState==="running"&&effect instanceof KeyframeEffect&&effect.target instanceof Element&&related(effect.target)&&effect.getKeyframes().some(k=>Object.keys(k).some(p=>/^(transform|translate|scale|rotate|width|height|top|left|--)/.test(p))))animationTargets.add(effect.target);
   }
  }
  // All DOM reads first. Range geometry follows the actual transformed glyph.
  // Determine targeted binding elements once, rather than walking the same
  // animation ancestry for every sampled glyph and frame.
  const readMoving=motionIndex();
  const updates: Array<{binding:Binding;r:SnowRect;shapeChanged:boolean}>=[];
  for(const b of bindings){
   const justMeasured=rebuilt===null||rebuilt?.has(b.owner);
   if(justMeasured)continue;
   const movingNow=readMoving(b);
   const r=movingNow?b.measure():{...b.last,left:b.last.left-dx,top:b.last.top-dy},d=movingNow?b.svg?.getAttribute("d"):undefined;
   const shapeChanged=!!b.svg&&d!==undefined&&d!==b.outline?.d;
   if(shapeChanged){b.outline=svgOutline(b.svg!)??undefined;b.band.dirty=true;dirty=true;}
   if(shapeChanged||!rectEqual(r,b.last))updates.push({binding:b,r,shapeChanged});
  }
  for(const {binding:b,r,shapeChanged} of updates){
   const old=b.last,motion=contentMotion(r.left-old.left,r.top-old.top,dx,dy,b.fixed);
   const xscale=r.width/b.base.width,yscale=r.height/b.base.height;
   if(!Number.isFinite(xscale)||!Number.isFinite(yscale)||xscale<=0||yscale<=0)continue;
   const speed=Math.hypot(motion.x,motion.y);
   if(speed>.22&&animated&&shedBand(b.band,Math.min(1,speed*.24),motion.x,motion.y)){
    b.band.dirty=true;dirty=true;
   }
   const shiftX=b.band.x;
   b.band.x=r.left+b.offsetX*xscale;
   const originalStep=(b as Binding&{initialStep?:number}).initialStep??b.band.step/(b.last.width/b.base.width||1);
   (b as Binding&{initialStep?:number}).initialStep=originalStep;b.band.step=originalStep*xscale;
   let projected=false;
   // SVG notches can change without changing the card's bounding box.
   // Translation alone reuses the raster; rotation/scale/path morphs
   // reproject the original contour, including concave corners.
   if(b.svg&&b.outline){
    const m=b.svg.getScreenCTM(),signature=m?[m.a,m.b,m.c,m.d].join(","):undefined;
    if(shapeChanged||!sameSize(old,r)||signature!==b.matrix){
     const proj=projectOutline(b.svg,b.outline);
     if(proj){b.band.tops.set(topEnvelope(proj.points,b.band.x,b.band.step,b.band.tops.length,proj.jump));projected=true;}
    }
    b.matrix=signature;
    if(!projected)for(let i=0;i<b.band.tops.length;i++)b.band.tops[i]+=r.top-old.top;
   }else for(let i=0;i<b.band.tops.length;i++)b.band.tops[i]=r.top+b.relative[i]*yscale;
   // Pure translations can reuse the already rasterized snow strip.
   const movedShape=!sameSize(old,r)||projected;
   if(movedShape)b.band.dirty=true;
   else if(b.band.spriteBox){
    b.band.spriteBox={...b.band.spriteBox,left:b.band.spriteBox.left+b.band.x-shiftX,top:b.band.spriteBox.top+r.top-old.top};
   }
   // Pure document scroll is handled by the compositor.
   if(!b.fixed&&(speed>.03||movedShape))dirty=true;
   b.last=r;changed=true;
  }
  if(dx||dy)changed=true;
  moving.clear();scrollX=sx;scrollY=sy;
  if(changed)rebuildBins();
 }
 function raster(b:Band){
  if(!b.dirty&&b.sprite&&b.spriteBox)return;
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<b.tops.length;i++)if(Number.isFinite(b.tops[i])){lo=Math.min(lo,b.tops[i]-b.heights[i]-3);hi=Math.max(hi,b.tops[i]+3);}
  if(!Number.isFinite(lo)||hi<=lo){b.sprite=undefined;b.spriteBox=undefined;b.dirty=false;return;}
  const box={left:b.x-4,top:lo,width:Math.max(1,(b.tops.length-1)*b.step+8),height:Math.max(1,hi-lo)};
  const width=Math.ceil(box.width*dpr),height=Math.ceil(box.height*dpr);
  const c=b.sprite??document.createElement("canvas");if(c.width!==width)c.width=width;if(c.height!==height)c.height=height;
  const g=c.getContext("2d");if(!g)return;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,width,height);
  g.setTransform(dpr,0,0,dpr,-box.left*dpr,-box.top*dpr);paintBand(g,b);
  b.sprite=c;b.spriteBox=box;b.dirty=false;
 }
 function paintCaps(){
  const total=Math.max(h,document.body.offsetHeight,document.documentElement.clientHeight);
  // Keep a document-anchored overscan tile stable across ordinary scroll
  // frames. The browser scrolls this layer together with the underlying DOM.
  const height=Math.min(total,h+3*OVERSCAN);
  const top=clamp(Math.floor((scrollY-OVERSCAN)/OVERSCAN)*OVERSCAN,0,Math.max(0,total-height));
  const offset=scrollY-top;
  if(docCanvas.width!==Math.ceil(w*dpr)||docCanvas.height!==Math.ceil(height*dpr)){
   docCanvas.width=Math.ceil(w*dpr);docCanvas.height=Math.ceil(height*dpr);dirty=true;
  }
  if(top!==docTop||height!==docHeight){docTop=top;docHeight=height;dirty=true;}
  if(!dirty)return;
  docCanvas.style.top=top+"px";docCanvas.style.width=w+"px";docCanvas.style.height=height+"px";
  dc!.setTransform(dpr,0,0,dpr,0,0);dc!.clearRect(0,0,w,height);
  for(const b of bands){
   if(b.fixed)continue;
   raster(b);if(!b.sprite||!b.spriteBox)continue;const s=b.spriteBox;
   dc!.drawImage(b.sprite,s.left,s.top+offset,s.width,s.height);
  }
  dirty=false;
 }
 function drawFlake(f:Flake){
  ctx!.globalAlpha=f.alpha*(f.near?.75:.95);
  if(f.near){ctx!.save();ctx!.translate(f.x,f.y);ctx!.rotate(f.turn);const s=f.radius*2.8;ctx!.drawImage(flake,-s*.5,-s*.5,s,s);ctx!.restore();}
  else{ctx!.fillStyle="#f2f7ff";ctx!.beginPath();ctx!.arc(f.x,f.y,f.radius,0,Math.PI*2);ctx!.fill();}
 }
 function landing(f:Flake,prev:number){
  const list=bins[clamp(Math.floor(f.x/stepBin),0,bins.length-1)]??[];let landed:Band|undefined,at=0,top=Infinity;
  for(const b of list){const j=Math.round((f.x-b.x)/b.step);if(j<0||j>=b.tops.length||!Number.isFinite(b.tops[j]))continue;
   const y=b.tops[j]-b.heights[j];if(prev<=y&&f.y+f.radius>=y&&y<top){landed=b;at=j;top=y;}}
  if(!landed)return false;
  depositSnow(landed.heights,at,f.radius*(landed.key.includes(":word")?.25:.69),landed.limit,landed.tops);landed.dirty=true;dirty=true;return true;
 }
 function renderFrame(time:number){
  frame=0;if(disposed||document.hidden)return;
  resize();sync();
  if(animated&&!paused){
   const dt=last?Math.min(.05,Math.max(0,(time-last)/1000)):0;last=time;
   for(let i=0;i<flakes.length;i++){
    const f=flakes[i];if(!f.active)continue;const py=f.y;f.x+=(f.vx+Math.sin(time*.0008+i)*13)*dt;f.y+=f.vy*dt;f.turn+=dt*(f.near?.45:.18);
    if(f.x< -14)f.x=w+12;if(f.x>w+14)f.x=-12;
    if(f.y>h+15||landing(f,py))Object.assign(f,newFlake(i<flakes.length-36,false));
   }
   for(const f of shed){f.vy+=115*dt;f.dx+=f.vx*dt;f.dy+=f.vy*dt;}
   shed=shed.filter(f=>!f.band.spriteBox||f.band.spriteBox.top+f.dy<h+30);
  }else last=0;
  paintCaps();
  // Fixed canvas also carries transient flakes; clear only once per frame.
  ctx!.setTransform(dpr,0,0,dpr,0,0);ctx!.clearRect(0,0,w,h);
  for(const b of bands)if(b.fixed){raster(b);if(b.sprite&&b.spriteBox){const s=b.spriteBox;ctx!.drawImage(b.sprite,s.left,s.top,s.width,s.height);}}
  if(animated){
   for(const f of flakes)if(f.active&&f.y>=0&&f.y<=h&&!(occluderBins[clamp(Math.floor(f.x/stepBin),0,occluderBins.length-1)]??[]).some(r=>f.x>r.left&&f.x<r.left+r.width&&f.y>r.top&&f.y<r.top+r.height))drawFlake(f);
   for(const f of shed){raster(f.band);const box=f.band.spriteBox;
    if(f.band.sprite&&box)ctx!.drawImage(f.band.sprite,box.left+f.dx,box.top+f.dy,box.width,box.height);
   }
  }
  ctx!.globalAlpha=1;
  if(animated&&!paused)frame=requestAnimationFrame(renderFrame);
 }
 function wake(){dirty=true;if(!frame&&!disposed&&!document.hidden)frame=requestAnimationFrame(renderFrame);}
 function point(b:Band,i:number):SurfacePoint{return {x:b.x+i*b.step,y:b.tops[i]-Math.min(b.heights[i],b.limit),anchor:{key:b.key,u:i/Math.max(1,b.tops.length-1)},label:b.label};}
 function snowHit(x:number,y:number,tolerance=10):SnowHit|null{
  let hit:SnowHit|null=null,dist=Infinity;
  for(const b of bins[clamp(Math.floor(x/stepBin),0,bins.length-1)]??[]){
   const i=Math.round((x-b.x)/b.step);if(i<0||i>=b.tops.length||!Number.isFinite(b.tops[i])||b.heights[i]<.28)continue;
   const p=point(b,i),d=Math.hypot(p.x-x,p.y-y);if(d<=tolerance&&d<dist){hit={key:b.key,index:i,x:p.x,y:p.y};dist=d;}
  }return hit;
 }
 const api:SnowEngine={
  snowHit,
  roll(x,y,radius){
   const hit=snowHit(x,y,Math.max(10,radius*.65));if(!hit)return 0;
   const b=bands.find(v=>v.key===hit.key);if(!b)return 0;
   const mass=gatherSnow(b.heights,hit.index,Math.max(1,Math.round(radius*.48/b.step)));
   if(mass){b.dirty=true;wake();}return mass;
  },
  hit(x,y,tolerance=16){
   let best:SurfacePoint|null=null,d=Infinity;
   for(const b of bins[clamp(Math.floor(x/stepBin),0,bins.length-1)]??[]){
    const hit=hitBandSample(b.tops,b.x,b.step,x,y,tolerance+b.limit);
    if(!hit)continue;const p=point(b,hit.index),dist=Math.hypot(p.x-x,p.y-y);
    if(dist<=tolerance&&dist<d){best=p;d=dist;}
   }return best;
  },
  resolve(anchor){const b=bands.find(v=>v.key===anchor.key);return b?resolveFollowPoint(b,anchor):null;},
  step(anchor,direction){const b=bands.find(v=>v.key===anchor.key);if(!b||!direction)return null;
   const i=anchorIndex(b.tops,anchor.u);if(i===null)return null;
   for(let j=i+Math.sign(direction);j>=0&&j<b.tops.length&&Math.abs(j-i)<=4;j+=Math.sign(direction))if(Number.isFinite(b.tops[j]))return point(b,j);
   return null;},
  next(anchor,target,radius,occupied){return nextSnowStep(bands,anchor,target,radius,occupied);},
  targets(){return bands.flatMap(b=>{
   let at=-1,best=Infinity;
   for(let i=0;i<b.tops.length;i++){
    const y=b.tops[i]-b.heights[i];
    if(!Number.isFinite(y)||b.heights[i]<.28||y<45||y>h-15)continue;
    const d=Math.abs(i-(b.tops.length-1)/2);
    if(d<best){best=d;at=i;}
   }
   return at<0?[]:[point(b,at)];
  });},
  exists(anchor){const id=Number(anchor.key.split(":")[0]);return [...tracked,...bindings.map(b=>b.element)].some(el=>store.ids.get(el)===id&&el.isConnected);},
  collect(key,index){const b=bands.find(v=>v.key===key);if(!b)return 0;const mass=gatherSnow(b.heights,index,Math.max(4,Math.round(34/b.step)));if(mass){b.dirty=true;wake();}return mass;},
  shake(x,y){if(!animated)return;for(let i=flakes.length-36;i<flakes.length;i++){const f=flakes[i],a=-1.1+Math.random()*2.2;Object.assign(f,{x:x+Math.sin(a)*18,y:y+Math.random()*22,vx:Math.sin(a)*68,vy:42+Math.random()*50,radius:.8+Math.random()*2,alpha:.87,near:Math.random()>.8,active:true});}wake();},
  redraw:wake,setPaused(value){paused=value;last=0;if(paused){cancelAnimationFrame(frame);frame=0;wake();}else wake();}
 };
 function reindex(){
  if(disposed)return;const next=new Set(Array.from(document.querySelectorAll(SELECT)).filter(el=>
   !host.contains(el)&&!docCanvas.contains(el)&&!el.closest(EXCLUDE)&&(el.matches(SUPPORT)||el.matches(SVG_TEXT)||hasDirectText(el))));
  for(const el of tracked)if(!next.has(el)){io?.unobserve(el);ro?.unobserve(el);tracked.delete(el);near.delete(el);}
  for(const el of next)if(!tracked.has(el)){tracked.add(el);if(io)io.observe(el);else{near.add(el);if(el.matches(SUPPORT))ro?.observe(el);}}
  interest.clear();
  for(const el of tracked)for(let p:Element|null=el;p&&p!==document.body;p=p.parentElement)interest.add(p);
  scheduleMeasure();wake();
 }
 function queueIndex(){if(!indexTimer&&!disposed)indexTimer=window.setTimeout(()=>{indexTimer=0;reindex();},120);}
 function onResize(){resize();scheduleMeasure();wake();}
 function onScroll(event:Event){if(event.target instanceof Element&&related(event.target))moving.add(event.target);if(!frame&&!disposed&&!document.hidden)frame=requestAnimationFrame(renderFrame);}
 function onVisibility(){if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;}else{last=0;onResize();}}
 const observer=new MutationObserver(records=>{
  // Card notches are animated by their own RAF. Synchronize the snow in the
  // mutation microtask before paint, rather than one frame after the card.
  let changed=false;
  for(const r of records)if(r.type==="attributes"&&r.target instanceof Element&&related(r.target)){moving.add(r.target);changed=true;}
  if(changed&&!frame&&!disposed&&!document.hidden)frame=requestAnimationFrame(renderFrame);
  if(records.some(r=>r.type==="attributes"&&r.target instanceof SVGGeometryElement&&
    svgBindings.has(r.target))){
   if(!frame&&!disposed)frame=requestAnimationFrame(renderFrame);
  }
  if(records.some(r=>{
   if(r.type==="attributes"||host.contains(r.target)||r.target===docCanvas)return false;
   if(r.type==="characterData")return !!r.target.parentElement?.closest(TEXT);
   return [...r.addedNodes,...r.removedNodes].some(n=>
    n instanceof Text?!!n.textContent?.trim():n instanceof Element&&(n.matches(SELECT)||!!n.querySelector(SELECT)));
  }))queueIndex();
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["d","transform","style","class","open","hidden"]});
 document.addEventListener("animationstart",animationStart,true);document.addEventListener("transitionrun",animationStart,true);
 document.addEventListener("animationend",animationEnd,true);document.addEventListener("transitionend",animationEnd,true);
 document.addEventListener("animationcancel",animationEnd,true);document.addEventListener("transitioncancel",animationEnd,true);
 window.addEventListener("scroll",onScroll,{passive:true,capture:true});window.addEventListener("resize",onResize,{passive:true});
 document.addEventListener("visibilitychange",onVisibility);
 document.fonts?.ready.then(()=>{if(!disposed){scheduleMeasure();wake();}});
 resize();reindex();if(!animated)wake();
 return {api,dispose(){disposed=true;cancelAnimationFrame(frame);window.clearTimeout(indexTimer);
  io?.disconnect();ro?.disconnect();observer.disconnect();document.removeEventListener("animationstart",animationStart,true);document.removeEventListener("transitionrun",animationStart,true);document.removeEventListener("animationend",animationEnd,true);document.removeEventListener("transitionend",animationEnd,true);document.removeEventListener("animationcancel",animationEnd,true);document.removeEventListener("transitioncancel",animationEnd,true);docCanvas.remove();window.removeEventListener("scroll",onScroll,true);
  window.removeEventListener("resize",onResize);document.removeEventListener("visibilitychange",onVisibility);
  ctx.clearRect(0,0,w,h);bindings.length=0;bands=[];flakes=[];shed=[];}};
}
