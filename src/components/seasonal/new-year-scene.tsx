"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./new-year-scene.module.css";
import {createNewYearDomDistortion} from "./new-year-distortion-dom";
import {getNewYearAudio} from "./new-year-audio";
import {NewYearCursorFireworks} from "./new-year-cursor-fireworks";
import {CEREMONY_BURSTS_MS} from "./new-year-ceremony-track";
import {browserTimeZone,createUtcClock,nextLocalNewYear,zonedCalendar} from "@/lib/utc-clock";
import {YEAR_ROLL_MS,GREETING_START_MS,greetingGlyphs,greetingSequence,greetingLineRanges,waveDelayAfterYearRoll,yearRollProgress} from "@/lib/header-clock";
import {NewYearGreeting} from "@/components/new-year-greeting";
import {pickFireworkComposition,paintFireworkComposition,compositionLightEvents,type FireworkComposition} from "@/lib/firework-composition";
import {emitFireworkLight} from "./new-year-firework-lighting";
import {NewYearFinale} from "./new-year-finale";
import {FINALE_CLOCK_IN,FINALE_END} from "@/lib/new-year-finale";

const TAU=Math.PI*2;
type Countdown={days:number;hours:number;minutes:number;seconds:number;remaining:number};
type Star={x:number;y:number;radius:number;phase:number;speed:number;warm:boolean};
type Pulse={x:number;y:number;started:number};
type SkyFirework={x:number;y:number;fromX:number;fromY:number;radius:number;launch:number;burst:number;
 composition:FireworkComposition;lights:ReturnType<typeof compositionLightEvents>;lit:number};
type Stage={w:number;h:number;dpr:number;cx:number;cy:number;radius:number};
type ProtectedText={value:string;font:string;letterSpacing:string};
type ProtectedBox={x:number;y:number;w:number;h:number;weight:number;radius:number;clip?:string;text?:ProtectedText};
const protectedSelector=[
  "header","nav","article","[role=dialog]","[role=menu]","[role=listbox]","[role=tablist]","[data-christmas-snow]",
  ".cd",".pnl","[class*=card i]","[class*=panel i]","[class*=modal i]","[class*=popover i]",
  "button","a","input","select","textarea","summary","[role=button]","[role=tab]","[role=switch]","[contenteditable=true]",
  "img","picture","video","canvas","svg","h1","h2","h3","h4","h5","h6","p","label","span","strong","small","em","li","pre","code","blockquote",
].join(",");
const controlSelector="button,a,input,select,textarea,summary,[role=button],[role=tab],[role=switch],[role=menuitem],[contenteditable=true]";
const opaqueSelector="header,nav,article,.cd,.pnl,[role=dialog],[role=menu],[role=listbox],[role=tablist],[data-christmas-snow],img,picture,video,canvas,svg";
function alphaBackground(color:string){
  if(color==="transparent")return 0;
  const a=color.match(/rgba\([^)]*,\s*([\d.]+)\s*\)$/)||color.match(/\/\s*([\d.]+)(%?)\s*\)$/);
  return a?Number(a[1])/(a[2]==="%"?100:1):1;
}
function shapeRadius(style:CSSStyleDeclaration,r:DOMRect){
  const value=style.borderTopLeftRadius.split(/\s+/)[0]||"0";
  return Math.min(r.width/2,r.height/2,value.endsWith("%")?parseFloat(value)*Math.min(r.width,r.height)/100:parseFloat(value)||0);
}
function addBox(boxes:ProtectedBox[],r:DOMRect,root:DOMRect,weight:number,pad:number,radius=0,clip?:string){
  const x=r.left-root.left-pad,y=r.top-root.top-pad,w=r.width+pad*2,h=r.height+pad*2;
  if(w<=0||h<=0||x+w<=0||y+h<=0||x>=root.width||y>=root.height)return;
  boxes.push({x,y,w,h,weight,radius:radius+pad,clip});
}
/** Mask only the browser's visible content, not its background containers.
 * Text runs receive a small readable margin; opaque cards/controls have their
 * real box or explicit polygon clipped out of the transparent sky. */
function collectOcclusion(elements:Iterable<Element>,root:HTMLElement,rect:DOMRect){
  const boxes:ProtectedBox[]=[],covered=new Set<Element>();
  const ordered=Array.from(elements); // DOM order already places parents first.
  for(const el of ordered){
    if(!el.isConnected||root.contains(el)||el.contains(root))continue;
    // Opaque cards, artwork and navigation already have a mask: do not
    // duplicate every descendant's text ranges on scroll. Interactive
    // controls are still measured independently for unusual clipped shapes.
    const control=el.matches(controlSelector);
    let ancestor=el.parentElement,underMask=false;
    while(ancestor){if(covered.has(ancestor)){underMask=true;break;}ancestor=ancestor.parentElement;}
    if(underMask&&!control)continue;
    const r=el.getBoundingClientRect();
    if(!r.width||!r.height||r.right<=rect.left||r.bottom<=rect.top||r.left>=rect.right||r.top>=rect.bottom)continue;
    const style=getComputedStyle(el);
    if(style.display==="none"||style.visibility==="hidden"||Number(style.opacity)===0)continue;
    const classText=typeof el.className==="string"?el.className:"";
    const namedSurface=/(?:^|[-_ ])(?:card|panel|modal|popover)(?:[-_ ]|$)/i.test(classText)&&!/(?:grid|wrapper|container|list|carousel|stack|section)/i.test(classText);
    const opaque=el.matches(opaqueSelector)||namedSurface&&(alphaBackground(style.backgroundColor)>.025||style.backgroundImage!=="none"||style.borderTopWidth!=="0px");
    if(control||opaque){
      const layers=el.matches("header,nav,[role=dialog],[role=menu],[role=listbox],[role=tablist]");
      const mark=layers?500:control?110:2;
      addBox(boxes,r,rect,mark,control?3:0,shapeRadius(style,r),style.clipPath.startsWith("polygon(")?style.clipPath:undefined);
      covered.add(el);continue;
    }
    // Draw the real text glyph silhouettes rather than masking a rectangle
    // behind every line. Ranges measure actual word placement, then Canvas
    // recreates font, width and vertical alignment with a narrow 2px safety
    // halo. Opaque ancestors were skipped above, bounding the layout work.
    const direct=Array.from(el.childNodes).filter(n=>n.nodeType===Node.TEXT_NODE&&n.textContent?.trim());
    if(!direct.length)continue;
    const font=style.font||`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const range=document.createRange();
    try{
      for(const node of direct){
        const value=node.textContent??"";
        for(const match of value.matchAll(/\S+/gu)){
          const start=match.index??0,word=match[0],end=start+word.length;
          range.setStart(node,start);range.setEnd(node,end);
          const runs=Array.from(range.getClientRects()).filter(q=>q.width&&q.height);
          if(runs.length!==1){for(const run of runs)addBox(boxes,run,rect,15,1,1);continue;}
          const run=runs[0],x=run.left-rect.left,y=run.top-rect.top;
          if(x+run.width<0||y+run.height<0||x>rect.width||y>rect.height)continue;
          const display=style.textTransform==="uppercase"?word.toLocaleUpperCase():style.textTransform==="lowercase"?word.toLocaleLowerCase():
            style.textTransform==="capitalize"?word[0].toLocaleUpperCase()+word.slice(1):word;
          boxes.push({x,y,w:run.width,h:run.height,weight:15,radius:0,
            text:{value:display,font,letterSpacing:style.letterSpacing}});
        }
      }
    }finally{range.detach();}
  }
  return boxes;
}
function paintOcclusion(ctx:CanvasRenderingContext2D,boxes:ProtectedBox[],w:number,h:number){
  ctx.clearRect(0,0,w,h);ctx.fillStyle="#fff";
  for(const b of boxes){
    if(b.text){
      ctx.save();ctx.font=b.text.font;ctx.textAlign="left";ctx.textBaseline="alphabetic";
      if("letterSpacing" in ctx)ctx.letterSpacing=b.text.letterSpacing==="normal"?"0px":b.text.letterSpacing;
      const q=ctx.measureText(b.text.value),asc=q.fontBoundingBoxAscent??q.actualBoundingBoxAscent,des=q.fontBoundingBoxDescent??q.actualBoundingBoxDescent;
      const scale=b.w/(q.width||b.w);
      if(scale>=.4&&scale<=2.5){
        const baseline=b.y+(b.h-asc-des)/2+asc;
        ctx.translate(b.x,baseline);ctx.scale(scale,1);
        ctx.strokeStyle="#fff";ctx.fillStyle="#fff";ctx.lineWidth=3.2;ctx.lineJoin="round";ctx.lineCap="round";
        ctx.strokeText(b.text.value,0,0);ctx.fillText(b.text.value,0,0);ctx.restore();continue;
      }
      ctx.restore();
    }
    if(b.clip){
      const match=/^polygon\((.*)\)$/.exec(b.clip),body=match?.[1].replace(/^(?:evenodd|nonzero)\s*,\s*/,"");
      const points=body?.split(",").map(point=>point.trim().split(/\s+/));
      if(points&&points.length>2&&points.every(p=>p.length===2&&p.every(v=>/^[+-]?[\d.]+(?:px|%)?$/.test(v)))){
        const size=(v:string,n:number)=>v.endsWith("%")?parseFloat(v)*n/100:parseFloat(v);
        ctx.beginPath();points.forEach(([x,y],i)=>{const px=b.x+size(x,b.w),py=b.y+size(y,b.h);if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);});ctx.closePath();ctx.fill();continue;
      }
    }
    ctx.beginPath();
    if(b.radius>0&&typeof ctx.roundRect==="function")ctx.roundRect(b.x,b.y,b.w,b.h,Math.min(b.radius,b.w/2,b.h/2));
    else ctx.rect(b.x,b.y,b.w,b.h);
    ctx.fill();
  }
}
/** The environmental clock is anchored to the sky, not repositioned around
 * controls. The content mask reveals whichever parts of the same celestial
 * instrument are behind gaps as the user moves through the page. */
export function skyClockLayout(w:number,h:number,compact=false){
  const mobile=w<600;
  const radius=mobile?Math.min(w*.48,h*.31):Math.min(w*.30,h*.405,compact?410:460);
  return {cx:w*(mobile?.50:.66),cy:h*(mobile?.39:.43),radius:Math.max(1,radius)};
}
export function isBackgroundTap(start:{x:number;y:number;at:number;travel:number},end:{x:number;y:number;at:number}){
  return end.at-start.at<=750&&start.travel<=10&&Math.hypot(end.x-start.x,end.y-start.y)<=10;
}
/** Preserve the 30Hz phase instead of resetting the timebase to the last
 * vsync. At 60Hz, 2×16.666... can be fractionally less than 33.333...; resetting
 * the timestamp used to skip the third vsync and permanently lose a frame.
 * The small tolerance absorbs clock rounding/jitter, and a stalled/hidden
 * tab resumes once without replaying missed animation frames. */
export const NEW_YEAR_FRAME_PERIOD=1000/30;
export function newYearFrameDeadline(now:number,deadline:number|null){
  const interval=NEW_YEAR_FRAME_PERIOD,tolerance=1.5;
  if(deadline===null||!Number.isFinite(deadline)||now-deadline>interval*2)
    return {draw:true,deadline:now+interval};
  if(now<deadline-tolerance)return {draw:false,deadline};
  const elapsed=Math.max(0,now-deadline);
  return {draw:true,deadline:deadline+interval*(1+Math.floor(elapsed/interval))};
}

export type NewYearSceneProps={
  className?:string;
  compact?:boolean;
  /** Disable visual motion without disabling the clock or keyboard/touch interaction. */
  animated?:boolean;
  /** Inline has its own space. Ambient overlays the containing layout without capturing pointer events. */
  mode?:"inline"|"ambient";
  /** An injectable local target, primarily useful for previews and tests. */
  target?:Date;
  onMidnight?:()=>void;
  onCeremonyFinished?:(year:number)=>void;
  /** Authorized caller mounts a separate ephemeral preview. It has an
   * independent five-second virtual countdown and never alters real time. */
  preview?:boolean;
  onPreviewEnd?:()=>void;
};

/** The target is midnight in the visitor's IANA time zone, evaluated
 * against synchronized UTC. No fixed country offset or device wall clock. */
export function localNewYear(now:Date,zone=browserTimeZone()):Date {
  return new Date(nextLocalNewYear(now.getTime(),zone));
}
export function countdownParts(nowMs:number,targetMs:number):Countdown {
  const remaining=Math.max(0,targetMs-nowMs),whole=Math.ceil(remaining/1000);
  return {remaining,days:Math.floor(whole/86400),hours:Math.floor(whole%86400/3600),minutes:Math.floor(whole%3600/60),seconds:whole%60};
}
export function clockAngles(anchor:Date,nowMs:number,zone=browserTimeZone()){
  const p=zonedCalendar(anchor.getTime(),zone);
  const elapsed=Math.floor(nowMs/1000)-Math.floor(anchor.getTime()/1000),sec=p.second+elapsed;
  const minute=p.minute+sec/60,hour=p.hour%12+minute/60;
  return {hour:hour*30,minute:minute*6,second:sec*6};
}
export function previewNewYearWindow(realStartMs:number,zone=browserTimeZone()){
  const targetMs=localNewYear(new Date(realStartMs),zone).getTime(),realTargetMs=realStartMs+12000;
  return {targetMs,realTargetMs,offset:targetMs-realTargetMs,realEndMs:realTargetMs+FINALE_END};
}
const pad=(n:number)=>String(n).padStart(2,"0");
function randomGenerator(seed:number){
  return ()=>{
    seed+=0x6D2B79F5;
    let t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function newStars(n:number):Star[]{
  const rand=randomGenerator(20271231);
  return Array.from({length:n},()=>({x:rand(),y:rand(),radius:.35+rand()**3*1.8,phase:rand()*TAU,speed:.45+rand()*.95,warm:rand()>.74}));
}
function paintBackground(ctx:CanvasRenderingContext2D,w:number,h:number,mode:"inline"|"ambient"){
  ctx.clearRect(0,0,w,h);
  // These radial fields are prepared only when the canvas is resized; the
  // animation loop reuses their bitmap rather than rebuilding expensive gradients.
  if(mode==="inline"){
    ctx.fillStyle="#070a15";ctx.fillRect(0,0,w,h);
  }
  const aurora=ctx.createRadialGradient(w*.13,h*.18,0,w*.25,h*.30,Math.max(w,h)*.63);
  aurora.addColorStop(0,mode==="inline"?"rgba(50,72,158,.26)":"rgba(50,72,158,.085)");
  aurora.addColorStop(.49,mode==="inline"?"rgba(47,29,110,.11)":"rgba(47,29,110,.045)");aurora.addColorStop(1,"rgba(22,14,44,0)");
  ctx.fillStyle=aurora;ctx.fillRect(0,0,w,h);
  const bloom=ctx.createRadialGradient(w*.86,h*.68,0,w*.80,h*.65,Math.max(w,h)*.47);
  bloom.addColorStop(0,mode==="inline"?"rgba(229,116,58,.14)":"rgba(229,116,58,.065)");
  bloom.addColorStop(.52,mode==="inline"?"rgba(123,46,94,.08)":"rgba(123,46,94,.029)");bloom.addColorStop(1,"rgba(31,20,57,0)");
  ctx.fillStyle=bloom;ctx.fillRect(0,0,w,h);
  // Low-frequency diffuse nebula strands; each stroke belongs to a smooth
  // continuous curve, not a field of repeated decorative icons.
  ctx.save();ctx.globalAlpha=.18;ctx.lineWidth=1;
  for(let i=0;i<9;i++){
    const off=(i-4)*h*.036;
    ctx.strokeStyle=i%3===0?"#9b7ad7":"#506fa8";ctx.beginPath();ctx.moveTo(-w*.05,h*.60+off);
    ctx.bezierCurveTo(w*.16,h*.12+off,w*.42,h*.97+off,w*.64,h*.44+off);
    ctx.bezierCurveTo(w*.83,h*.06+off,w*.96,h*.69+off,w*1.05,h*.29+off);ctx.stroke();
  }
  ctx.restore();
}


type ClockState={count:Countdown;angles:ReturnType<typeof clockAngles>;year:number;anchor:Date;targetMs:number;zone:string;now:()=>number;preview:boolean;synced:boolean};
type SkyColors={cold:string;warm:string;soft:string;hour:string;minute:string;second:string};
const skyColors=(light:boolean):SkyColors=>light?
  {cold:"91,105,157",warm:"163,87,36",soft:"109,93,148",hour:"#97521e",minute:"#384e83",second:"#be6c2e"}:
  {cold:"145,179,239",warm:"241,179,105",soft:"126,108,210",hour:"#f8d9a6",minute:"#d0e3ff",second:"#ffbd72"};
const rgba=(color:string,alpha:number)=>`rgba(${color},${alpha})`;
function ring(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,color:string,width=1){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
}
function polar(r:number,a:number){return {x:Math.sin(a)*r,y:-Math.cos(a)*r};}
/** Static astronomical engraving: no filled circle or card surface. The
 * layered open rings and tick marks belong to the same background canvas
 * as the nebula, including the portions extending beyond the viewport. */
function paintClockPlate(ctx:CanvasRenderingContext2D,stage:Stage,colors:SkyColors,light:boolean){
  const {cx,cy,radius:r}=stage;
  ctx.save();ctx.translate(cx,cy);
  const haze=ctx.createRadialGradient(0,0,r*.18,0,0,r*1.58);
  haze.addColorStop(0,rgba(colors.cold,light?.032:.055));
  haze.addColorStop(.58,rgba(colors.soft,light?.048:.092));
  haze.addColorStop(.80,rgba(colors.warm,light?.016:.032));haze.addColorStop(1,rgba(colors.warm,0));
  ctx.fillStyle=haze;ctx.beginPath();ctx.arc(0,0,r*1.58,0,TAU);ctx.fill();
  ring(ctx,0,0,r*1.42,rgba(colors.cold,.15),.7);
  ring(ctx,0,0,r*1.26,rgba(colors.soft,.30),.9);
  ring(ctx,0,0,r*1.135,rgba(colors.warm,.42),1.15);
  ring(ctx,0,0,r*1.10,rgba(colors.cold,.37),.9);
  ring(ctx,0,0,r,rgba(colors.warm,.62),1.35);
  ring(ctx,0,0,r*.962,rgba(colors.cold,.40),.9);
  ring(ctx,0,0,r*.77,rgba(colors.cold,.22),.75);
  ring(ctx,0,0,r*.63,rgba(colors.soft,.18),.65);
  ctx.setLineDash([3,5]);ring(ctx,0,0,r*1.19,rgba(colors.cold,.30),.7);ctx.setLineDash([]);
  // Deliberate interrupted arcs suggest separate mechanical rings and give
  // the visual room to extend beyond the stage rather than an enclosing UI.
  for(let j=0;j<4;j++){
    const a=j*TAU/4+.11;
    ctx.strokeStyle=rgba(j%2?colors.cold:colors.warm,.47);
    ctx.lineWidth=Math.max(1.1,r*.008);
    ctx.beginPath();ctx.arc(0,0,r*1.30,a,a+TAU*.105);ctx.stroke();
    const p=polar(r*1.30,a+Math.PI*.5);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a+Math.PI*.5);
    ctx.fillStyle=rgba(colors.warm,.71);ctx.fillRect(-2,-2,4,4);ctx.restore();
  }
  for(let i=0;i<60;i++){
    const a=i*TAU/60,major=i%5===0,p=polar(r*(major?.827:.916),a),q=polar(r*.95,a);
    ctx.strokeStyle=rgba(major?colors.warm:colors.cold,major?.86:.48);
    ctx.lineWidth=major?Math.max(1.4,r*.008):Math.max(.65,r*.0032);
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
    if(i%5===0){
      const point=polar(r*1.135,a);
      ctx.fillStyle=rgba(colors.warm,.70);ctx.beginPath();ctx.arc(point.x,point.y,Math.max(1.1,r*.006),0,TAU);ctx.fill();
    }
  }
  const numerals=["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];
  ctx.font=`500 ${Math.max(10,r*.075)}px Georgia,serif`;
  ctx.textAlign="center";ctx.textBaseline="middle";
  for(let i=0;i<12;i++){
    const p=polar(r*.76,i*TAU/12);
    ctx.fillStyle=rgba(i%3===0?colors.warm:colors.cold,i%3===0?.87:.52);
    ctx.fillText(numerals[i],p.x,p.y);
  }
  for(let i=0;i<12;i++){
    const angle=(i+.5)*TAU/12,p=polar(r*1.265,angle),q=polar(r*1.37,angle);
    ctx.strokeStyle=rgba(colors.cold,.22);ctx.lineWidth=.75;
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
  }
  ctx.restore();
}
/** Real clockwork geometry, drawn as translucent mechanical silhouettes:
 * gears mesh into the instrument's outer arcs, without a background box. */
function gear(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,teeth:number,angle:number,color:string){
  if(r<1)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();
  for(let i=0;i<teeth;i++)for(let j=0;j<4;j++){
    const a=(i+j/4)*TAU/teeth,rad=r*(j===1||j===2?1:.84);
    const px=Math.cos(a)*rad,py=Math.sin(a)*rad;
    if(i===0&&j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=Math.max(.7,r*.018);ctx.stroke();
  ring(ctx,0,0,r*.66,color,.75);ring(ctx,0,0,r*.24,color,1.1);
  for(let i=0;i<5;i++){
    const a=i*TAU/5,p=polar(r*.27,a),q=polar(r*.63,a);
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
  }
  ctx.restore();
}
function drawHand(ctx:CanvasRenderingContext2D,cx:number,cy:number,len:number,angle:number,color:string,width:number,tail:number){
  const a=angle*Math.PI/180,tip=polar(len,a),back=polar(tail,a+Math.PI);
  ctx.lineCap="round";ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();ctx.moveTo(cx+back.x,cy+back.y);ctx.lineTo(cx+tip.x,cy+tip.y);ctx.stroke();
}
/** Real wall-clock time and countdown are engraved onto the same instrument,
 * not mounted as a floating button or a separate UI reminder. */
function paintLivingClock(ctx:CanvasRenderingContext2D,stage:Stage,colors:SkyColors,clock:ClockState|null,wallMs:number,t:number,energy:number,focused:boolean,light:boolean,animated:boolean){
  const {cx,cy,radius:r}=stage;
  const localNow=wallMs;
  const elapsed=clock?Math.floor(localNow/1000)-Math.floor(clock.anchor.getTime()/1000):0;
  const angle=clock?{hour:clock.angles.hour+elapsed/120,minute:clock.angles.minute+elapsed*.1,
    second:clock.angles.second+elapsed*6}:{hour:0,minute:0,second:0};
  const count=clock?countdownParts(localNow,clock.targetMs):null,done=count?.remaining===0;
  const gears=[
    {x:cx-r*.98,y:cy+r*.62,r:r*.235,teeth:15,angle:t*.11},
    {x:cx-r*.67,y:cy+r*.84,r:r*.18,teeth:12,angle:-t*.14+.26},
    {x:cx+r*.94,y:cy-r*.49,r:r*.21,teeth:14,angle:-t*.12+.19},
    {x:cx+r*1.20,y:cy-r*.19,r:r*.145,teeth:10,angle:t*.17+.41},
  ];
  for(const [i,g] of gears.entries())gear(ctx,g.x,g.y,g.r,g.teeth,g.angle,rgba(i%2?colors.cold:colors.warm,.38+energy*.22));
  if(focused||energy>.02){
    ring(ctx,cx,cy,r*1.045,rgba(colors.warm,(focused?.75:.25)+energy*.25),Math.max(1,r*.006));
    ring(ctx,cx,cy,r*1.065,rgba(colors.cold,.20+energy*.36),1);
  }
  // Thin rotating gold sweep and constellations indicate active clockwork.
  ctx.strokeStyle=rgba(colors.warm,.26+energy*.33);ctx.lineWidth=Math.max(.8,r*.0047);
  ctx.beginPath();ctx.arc(cx,cy,r*1.165,t*.12,t*.12+Math.PI*.66);ctx.stroke();
  const sweep=polar(r*1.165,t*.12+Math.PI*.66+Math.PI*.5);
  ctx.fillStyle=rgba(colors.warm,.88);ctx.beginPath();ctx.arc(cx+sweep.x,cy+sweep.y,Math.max(1.7,r*.008),0,TAU);ctx.fill();
  drawHand(ctx,cx,cy,r*.46,angle.hour,colors.hour,Math.max(2,r*.014),r*.075);
  drawHand(ctx,cx,cy,r*.65,angle.minute,colors.minute,Math.max(1.4,r*.007),r*.09);
  drawHand(ctx,cx,cy,r*.81,angle.second,colors.second,Math.max(.85,r*.0034),r*.15);
  const tip=polar(r*.81,angle.second*Math.PI/180);
  ctx.fillStyle=rgba(colors.warm,.86);ctx.beginPath();ctx.arc(cx+tip.x,cy+tip.y,Math.max(1.8,r*.008),0,TAU);ctx.fill();
  ring(ctx,cx,cy,r*.064,rgba(colors.cold,.68),1);
  ring(ctx,cx,cy,r*.04,rgba(colors.warm,.84),1.2);
  ctx.fillStyle=colors.hour;ctx.beginPath();ctx.arc(cx,cy,Math.max(2,r*.015),0,TAU);ctx.fill();
  if(clock&&count){
    ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=rgba(colors.warm,.91);
    const size=Math.max(19,r*.14),year=String(clock.year);
    ctx.font=`500 ${size}px Georgia,serif`;
    ctx.shadowColor=rgba(colors.warm,light?.08:.21);ctx.shadowBlur=6;
    // Keep the year clear of the hands, above their maximum reach. The
    // final digit rolls upward on the first bell, not during the countdown.
    const yearY=cy-r*.92,roll=localNow-clock.targetMs;
    if(roll>=0&&roll<YEAR_ROLL_MS){
      const p=yearRollProgress(roll),ease=p*p*(3-2*p),prefix=year.slice(0,-1);
      const width=ctx.measureText(year).width,last=ctx.measureText(year.slice(-1)).width;
      const x=cx-width/2,dx=x+width-last;
      ctx.textAlign="left";ctx.fillText(prefix,x,yearY);
      ctx.save();ctx.beginPath();ctx.rect(dx-1,yearY-size*.65,last+2,size*1.3);ctx.clip();
      ctx.fillText(String(clock.year-1).slice(-1),dx,yearY-ease*size*1.3);
      ctx.fillText(year.slice(-1),dx,yearY+(1-ease)*size*1.3);ctx.restore();
      ctx.textAlign="center";
    }else ctx.fillText(year,cx,yearY);
    ctx.shadowBlur=0;
    ctx.fillStyle=rgba(colors.cold,.89);ctx.font=`600 ${Math.max(10,r*.043)}px system-ui,sans-serif`;
    ctx.fillText(clock.preview?"PRÉVIA DA VIRADA":done?"UMA NOVA ÓRBITA":"ATÉ MEIA-NOITE LOCAL",cx,cy+r*.29);
    ctx.fillStyle=colors.hour;
    const time=`${count.days?`${pad(count.days)}d `:""}${pad(count.hours)}:${pad(count.minutes)}:${pad(count.seconds)}`;
    ctx.font=`600 ${Math.max(14,r*.088)}px ui-monospace,monospace`;
    if(done){
      const since=localNow-clock.targetMs,elapsed=since-GREETING_START_MS;
      if(elapsed>=0){
        const phase=greetingSequence(elapsed,animated,clock.year);
        const chars=Array.from(phase.text);
        const size=Math.max(14,r*.088),charWidth=ctx.measureText("M").width||size*.6;
        const maxChars=Math.floor(r*1.45/charWidth);
        const lines=greetingLineRanges(phase.text,maxChars);
        const widthsOfLines=lines.map(line=>(line.end-line.start)*charWidth);
        const width=Math.max(...widthsOfLines),left=cx-width/2,y=cy+r*.92;
        ctx.save();
        if(phase.beam){
          const cut=left+width*phase.wipe;
          ctx.beginPath();ctx.rect(cut,y-size*2,Math.max(0,left+width-cut),size*4);ctx.clip();
        }
        const glyphs=phase.moving?greetingGlyphs(phase.age,animated,phase.text):null;
        lines.forEach((line,row)=>{
          let x=cx-widthsOfLines[row]/2;
          const lineY=y+(row-(lines.length-1)/2)*size*1.2;
          ctx.textAlign="left";
          if(!glyphs){ctx.fillText(chars.slice(line.start,line.end).join(""),x,lineY);return;}
          for(let i=line.start;i<line.end;i++){
            const g=glyphs[i];
            ctx.save();ctx.globalAlpha=g.opacity;ctx.translate(x,lineY+g.y*size);ctx.scale(g.scale,g.scale);
            ctx.fillText(g.char,0,0);ctx.restore();x+=charWidth;
          }
        });
        ctx.restore();
        if(phase.beam){
          const cut=left+width*phase.wipe;
          ctx.save();ctx.shadowColor=rgba(colors.warm,1);ctx.shadowBlur=12;
          ctx.fillStyle=rgba(colors.warm,.9);ctx.fillRect(cut-1,y-size*lines.length*.65,2,size*lines.length*1.3);ctx.restore();
        }
      }
    }else ctx.fillText(time,cx,cy+r*.42);
    ctx.restore();
  }
}
export function NewYearScene({className="",compact=false,animated=true,mode="inline",target,onMidnight,onCeremonyFinished,preview=false,onPreviewEnd}:NewYearSceneProps){
  const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const waveCanvas=useRef<HTMLCanvasElement>(null),fireworksCanvas=useRef<HTMLCanvasElement>(null);
  const [clock,setClock]=useState<ClockState|null>(null);
  const [ceremonyStarted,setCeremonyStarted]=useState(false);
  const clockRef=useRef<ClockState|null>(null),motionReduced=useRef(false);
  const pulseRef=useRef<(x?:number,y?:number)=>void>(()=>{});
  const redrawRef=useRef<(()=>void)|null>(null),midnightRef=useRef<((elapsed:number)=>void)|null>(null);
  const prepareDistortionRef=useRef<(()=>boolean)|null>(null);
  const audioRef=useRef<{controller:ReturnType<typeof getNewYearAudio>;lease:number;now:()=>number}|null>(null);
  const keyboardFocused=useRef(false);
  const callback=useRef(onMidnight);callback.current=onMidnight;
  const finishedCallback=useRef(onCeremonyFinished);finishedCallback.current=onCeremonyFinished;
  const previewCallback=useRef(onPreviewEnd);previewCallback.current=onPreviewEnd;
  const targetTime=target?.getTime();

  useEffect(()=>{
    const utc=createUtcClock(),startMono=performance.now();
    let zone=browserTimeZone();
    const simulated=preview?previewNewYearWindow(utc.now(),zone):null;
    const getNow=()=>simulated?simulated.targetMs-12000+(performance.now()-startMono):utc.now();
    const targetFor=()=>simulated?.targetMs??(typeof targetTime==="number"&&Number.isFinite(targetTime)?
      targetTime:localNewYear(new Date(getNow()),zone).getTime());
    let at=targetFor(),runId=preview?"preview:"+startMono:"live:"+at;
    let delivered=false,prepared=false,ended=false,previous=getNow(),timer=0,endTimer=0,dead=false,nearSync=false,clockReady=preview;
    const controller=getNewYearAudio();let lease=controller.start(runId);
    controller.prepareInteractions(lease);
    const audioSession={controller,lease,now:getNow};audioRef.current=audioSession;
    const finishPreview=()=>{if(!dead&&!ended){ended=true;previewCallback.current?.();}};
    if(simulated)endTimer=window.setTimeout(finishPreview,12000+FINALE_END+500);
    const unlock=(event:Event)=>{void controller.unlock(event);};
    window.addEventListener("pointerdown",unlock,{capture:true,passive:true});
    window.addEventListener("pointerup",unlock,{capture:true,passive:true});
    window.addEventListener("keydown",unlock,true);
    const refreshTarget=()=>{
      if(preview)return;
      const next=targetFor();
      if(next===at)return;
      controller.stop(lease);at=next;runId="live:"+at;lease=controller.start(runId);
      audioSession.lease=lease;controller.prepareInteractions(lease);
      delivered=false;prepared=false;nearSync=false;previous=getNow();
      setCeremonyStarted(false);
    };
    const tick=()=>{
      if(dead)return;
      refreshTarget();
      const now=getNow(),count=countdownParts(now,at),anchor=new Date(now);
      const value={count,angles:clockAngles(anchor,now,zone),year:zonedCalendar(now,zone).year,
        anchor,targetMs:at,zone,now:getNow,preview,synced:preview||utc.synced()};
      clockRef.current=value;setClock(value);redrawRef.current?.();
      if(clockReady)controller.update({nowMs:now,targetMs:at,runId,lease,visible:!document.hidden,clockRevision:preview?0:utc.revision()});
      if(!preview&&!nearSync&&at-now<=60000&&at-now>10000){
        nearSync=true;requestSync();
      }
      if(!prepared&&at>now&&at-now<=12000)prepared=prepareDistortionRef.current?.()??false;
      if(clockReady&&!delivered&&previous<at&&now>=at){
        delivered=true;
        if(now-at<=1250&&!document.hidden){setCeremonyStarted(true);midnightRef.current?.(now-at);}
        if(!preview)callback.current?.();
      }
      previous=now;
      if(simulated&&now>=at+FINALE_END+250){finishPreview();return;}
      const nextSecond=(Math.floor(now/1000)+1)*1000-now,until=at>now?at-now:Infinity;
      timer=window.setTimeout(tick,Math.max(1,Math.min(nextSecond,until)));
    };
    function requestSync(){
      if(preview||dead||document.hidden)return;
      void utc.sync().then(()=>{
        if(dead)return;
        if(!clockReady){clockReady=true;previous=getNow();}
        zone=browserTimeZone();window.clearTimeout(timer);tick();
      }).catch(()=>{
        if(dead||clockReady)return;
        clockReady=true;previous=getNow();window.clearTimeout(timer);tick();
      });
    }
    tick();requestSync();
    // One low-frequency refresh avoids device-clock drift during long visits.
    const syncTimer=window.setInterval(requestSync,900000);
    const visible=()=>{
      controller.setVisible(!document.hidden,lease);
      if(!document.hidden){window.clearTimeout(timer);tick();requestSync();}
    };
    document.addEventListener("visibilitychange",visible);
    return ()=>{
      dead=true;window.clearTimeout(timer);window.clearInterval(syncTimer);if(endTimer)window.clearTimeout(endTimer);
      utc.dispose();document.removeEventListener("visibilitychange",visible);
      window.removeEventListener("pointerdown",unlock,true);window.removeEventListener("pointerup",unlock,true);window.removeEventListener("keydown",unlock,true);
      controller.stop(lease);if(audioRef.current===audioSession)audioRef.current=null;
    };
  },[targetTime,preview]);

  useEffect(()=>{
    const element=root.current,c=canvas.current,wave=waveCanvas.current,foreground=fireworksCanvas.current;
    if(!element||!c||!wave||!foreground)return;
    const ctx=c.getContext("2d",{alpha:true,desynchronized:true});if(!ctx)return;
    const fx=foreground.getContext("2d",{alpha:true,desynchronized:true});if(!fx)return;
    const distortion=createNewYearDomDistortion(wave);
    const ambient=mode==="ambient";
    const bg=document.createElement("canvas"),bgCtx=bg.getContext("2d",{alpha:true});if(!bgCtx)return;
    const mask=document.createElement("canvas"),maskCtx=mask.getContext("2d",{alpha:true});if(!maskCtx)return;
    const reducedQuery=window.matchMedia("(prefers-reduced-motion: reduce)");
    motionReduced.current=!animated||reducedQuery.matches;
    const rand=randomGenerator(3127007),stage:Stage={w:0,h:0,dpr:1,cx:0,cy:0,radius:0};
    let light=ambient&&document.documentElement.dataset.theme==="light",colors=skyColors(light);
    const pulses:Pulse[]=[],fireworks:SkyFirework[]=[];
    let previousComposition:FireworkComposition|undefined;
    let stars:Star[]=[],raf=0,visible=true,dead=false,burstUntil=0,ceremonyStart=0,burstIndex=0,launchIndex=0;
    let deadline:number|null=null,waveTimer=0,clockPlateVisible=true;
    let candidateObserver:IntersectionObserver|null=null,dirtyFrame=0,refreshCandidates=true,occlusionPending=false;
    let candidates:Element[]=[],protectedBoxes:ProtectedBox[]=[];
    const visibleCandidates=new Set<Element>();let maskSignature="",maskReady=!ambient,maskRevision=0,fxVisible=false;
    const cancel=()=>{if(raf){cancelAnimationFrame(raf);raf=0;}deadline=null;};
    let reducedPulse:{x:number;y:number}|null=null;
    const paintStatic=()=>{
      paintBackground(bgCtx,stage.w,stage.h,mode);
      if(ambient&&clockPlateVisible)paintClockPlate(bgCtx,stage,colors,light);
    };
    // A mask update and an animation tick share the same RAF/paint.
    // This avoids two full Canvas submissions in one vsync while scrolling,
    // but still redraws immediately on that refresh whenever the mask moved.
    const flushOcclusion=()=>{
      if(!ambient||dead||!stage.w||!stage.h||!occlusionPending)return false;
      occlusionPending=false;
      if(refreshCandidates){
        refreshCandidates=false;candidateObserver?.disconnect();visibleCandidates.clear();
        candidates=Array.from(document.querySelectorAll(protectedSelector)).filter(e=>
          !e.hasAttribute("data-new-year-cursor-fireworks")&&!element.contains(e)&&!e.contains(element));
        const rootRect=element.getBoundingClientRect();
        for(const e of candidates){const r=e.getBoundingClientRect();if(r.right>rootRect.left&&r.bottom>rootRect.top&&r.left<rootRect.right&&r.top<rootRect.bottom)visibleCandidates.add(e);}
        if(typeof IntersectionObserver!=="undefined"){
          candidateObserver=new IntersectionObserver(entries=>{
            for(const entry of entries){if(entry.isIntersecting)visibleCandidates.add(entry.target);else visibleCandidates.delete(entry.target);}
            scheduleOcclusion();
          },{rootMargin:"80px"});
          for(const e of candidates)candidateObserver.observe(e);
        }else candidateObserver=null;
      }
      const ordered=candidateObserver?candidates.filter(e=>visibleCandidates.has(e)):candidates;
      const next=collectOcclusion(ordered,element,element.getBoundingClientRect());
      const signature=next.map(b=>[Math.round(b.x),Math.round(b.y),Math.round(b.w),Math.round(b.h),b.weight,b.radius,b.clip,b.text?.value,b.text?.font,b.text?.letterSpacing].join(",")).join(";");
      if(signature!==maskSignature||!maskReady){
        protectedBoxes=next;maskSignature=signature;maskReady=true;
        paintOcclusion(maskCtx,protectedBoxes,stage.w,stage.h);maskRevision++;return true;
      }
      return false;
    };
    const scheduleOcclusion=(refresh=false)=>{
      if(!ambient||dead)return;
      refreshCandidates||=refresh;occlusionPending=true;
      if(document.hidden||!visible)return;
      if(!motionReduced.current){
        // The live frame flushes the mask before drawing, including the
        // first frame on mount. Never schedule a second independent draw.
        if(dirtyFrame){cancelAnimationFrame(dirtyFrame);dirtyFrame=0;}
        wake();return;
      }
      if(dirtyFrame)return;
      dirtyFrame=requestAnimationFrame(()=>{
        dirtyFrame=0;
        if(flushOcclusion()&&!document.hidden&&visible)render(performance.now());
      });
    };
    const resize=()=>{
      const rect=element.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
      if(ambient)Object.assign(stage,skyClockLayout(w,h,compact));
      else{
        const dial=element.querySelector("[data-new-year-clock]")?.getBoundingClientRect();
        stage.cx=dial?dial.left-rect.left+dial.width/2:w*.5;stage.cy=dial?dial.top-rect.top+dial.height/2:h*.45;
        stage.radius=dial?dial.width*.56:Math.min(w,h)*.26;
      }
      const dpr=Math.min(1.8,window.devicePixelRatio||1,Math.sqrt(1900000/(w*h)));
      stage.w=w;stage.h=h;stage.dpr=dpr;c.width=Math.max(1,Math.round(w*dpr));c.height=Math.max(1,Math.round(h*dpr));
      foreground.width=c.width;foreground.height=c.height;fx.setTransform(dpr,0,0,dpr,0,0);fxVisible=false;
      bg.width=c.width;bg.height=c.height;mask.width=c.width;mask.height=c.height;
      ctx.setTransform(dpr,0,0,dpr,0,0);bgCtx.setTransform(dpr,0,0,dpr,0,0);maskCtx.setTransform(dpr,0,0,dpr,0,0);
      paintStatic();stars=newStars(Math.max(30,Math.min(compact?100:150,Math.round(w*h/3400))));
      if(ambient){maskReady=false;maskSignature="";paintOcclusion(maskCtx,protectedBoxes,w,h);scheduleOcclusion(true);}else render(performance.now());
    };
    const showTimes=[...CEREMONY_BURSTS_MS,16300,17100];
    const launchFirework=(due:number)=>{
      if(motionReduced.current||document.hidden)return;
      const x=stage.w*(.16+rand()*.68),y=stage.h*(.18+rand()*.32);
      const current=clockRef.current,year=current?zonedCalendar(current.targetMs,current.zone).year:undefined;
      const composition=pickFireworkComposition(Math.random,previousComposition,year);
      // Give the approved 2027 studies a place in the celebration even when
      // random draws would otherwise miss them.
      if(year===2027&&due===16300)composition.numberForm="heart";
      if(year===2027&&due===17100)composition.numberForm="sequence";
      if(composition.numberForm&&(composition.effect==="nested"||composition.effect==="multi"))composition.effect="classic";
      previousComposition=composition;
      const options={x,y,fromX:Math.max(0,Math.min(stage.w,x+(rand()-.5)*stage.w*.18)),
       fromY:stage.h+20,radius:Math.min(stage.w,stage.h)*(.09+rand()*.15),ascent:1,burst:0};
      fireworks.push({...options,launch:ceremonyStart+due-800,burst:ceremonyStart+due,composition,
       lights:compositionLightEvents(composition,options),lit:0});
    };
    const drawPulse=(p:Pulse,now:number)=>{
      const age=(now-p.started)/1000;if(age<0||age>1.35)return;
      const k=age/1.35,r=15+Math.min(stage.w,stage.h)*(.58*k+.12*k*k),fade=(1-k)**1.5;
      ctx.strokeStyle=rgba(colors.warm,fade*.59);ctx.lineWidth=1.4+(1-k)*2;
      ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.79,-.13,0,TAU);ctx.stroke();
      ctx.strokeStyle=rgba(colors.cold,fade*.38);ctx.lineWidth=.8;
      ctx.beginPath();ctx.ellipse(p.x,p.y,r*.73,r*.62,.12,0,TAU);ctx.stroke();
    };
    const gravitationalPoint=(x:number,y:number,now:number)=>{
      for(const p of pulses){
        const age=(now-p.started)/1000;if(age<0||age>1.35)continue;
        const dx=x-p.x,dy=y-p.y,dist=Math.hypot(dx,dy)||1,radius=15+Math.min(stage.w,stage.h)*(.58*age/1.35);
        const strength=Math.exp(-Math.pow((dist-radius)/Math.max(14,Math.min(stage.w,stage.h)*.11),2))*13*(1-age/1.35);
        x+=dx/dist*strength;y+=dy/dist*strength;
      }
      return {x,y};
    };
    const render=(now:number)=>{
      if(!stage.w||!stage.h||dead||!maskReady)return;
      const activeClock=clockRef.current;
      const showClock=!activeClock||activeClock.now()-activeClock.targetMs<FINALE_CLOCK_IN;
      if(ambient&&showClock!==clockPlateVisible){clockPlateVisible=showClock;paintStatic();}
      const {w,h,dpr,cx,cy,radius:r}=stage;
      if(motionReduced.current&&fxVisible){fx.clearRect(0,0,w,h);fxVisible=false;}
      ctx.clearRect(0,0,w,h);ctx.drawImage(bg,0,0,bg.width,bg.height,0,0,w,h);
      const t=motionReduced.current?0:now/1000;
      // Orbit particles belong to the sky clock; a click bends their actual
      // paths and the neighboring stars rather than opening a panel.
      for(let k=0;k<4;k++){
        const tilt=-.36+k*.32,rx=r*(1.11+k*.18),ry=r*(.29+k*.125),a=t*(k===0?.31:k===1?-.19:k===2?.12:-.08)+k*2.1;
        ctx.lineWidth=.8;ctx.strokeStyle=rgba(k%2?colors.warm:colors.cold,.29);
        ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,tilt,0,TAU);ctx.stroke();
        const ox=Math.cos(a)*rx,oy=Math.sin(a)*ry;
        const x=cx+ox*Math.cos(tilt)-oy*Math.sin(tilt),y=cy+ox*Math.sin(tilt)+oy*Math.cos(tilt),p=gravitationalPoint(x,y,now);
        ctx.fillStyle=rgba(k%2?colors.warm:colors.cold,.95);ctx.beginPath();ctx.arc(p.x,p.y,1.7+k*.48,0,TAU);ctx.fill();
      }
      for(const star of stars){
        const p=gravitationalPoint(star.x*w+Math.sin(t*.1+star.phase)*3,star.y*h+Math.cos(t*.08+star.phase)*2,now);
        const twinkle=motionReduced.current?.63:.40+.44*(.5+.5*Math.sin(t*star.speed+star.phase));
        ctx.fillStyle=rgba(star.warm?colors.warm:colors.cold,twinkle);
        ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.35/dpr,star.radius),0,TAU);ctx.fill();
        if(star.radius>1.65){
          ctx.strokeStyle=rgba(star.warm?colors.warm:colors.cold,twinkle*.37);
          ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(p.x-3,p.y);ctx.lineTo(p.x+3,p.y);ctx.moveTo(p.x,p.y-3);ctx.lineTo(p.x,p.y+3);ctx.stroke();
        }
      }
      if(ambient&&clockPlateVisible){
        let energy=0;
        for(const p of pulses){const age=Math.max(0,(now-p.started)/1350);energy=Math.max(energy,Math.max(0,1-age)*Math.exp(-Math.hypot(cx-p.x,cy-p.y)/Math.max(1,r*1.9)));}
        paintLivingClock(ctx,stage,colors,clockRef.current,clockRef.current?.now()??Date.now(),t,energy,keyboardFocused.current,light,!motionReduced.current);
      }
      if(reducedPulse){
        ctx.strokeStyle=rgba(colors.warm,.60);ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(reducedPulse.x,reducedPulse.y,19,0,TAU);ctx.stroke();
      }
      if(!motionReduced.current){
        for(const p of pulses)drawPulse(p,now);
        for(let i=pulses.length-1;i>=0;i--)if(now-pulses[i].started>1350)pulses.splice(i,1);
        // Only midnight uses the official center wave. Pointer pulses, live
        // fireworks and foreground masking remain separate.
        distortion.setMask(ambient?mask:null,maskRevision);
        const gpuVisible=distortion.draw(ctx,w,h,now,light);
        // The WebGL layer is composited directly by the browser. Fireworks
        // stay above it on a separate transparent 2D canvas while it is shown.
        const sparksCtx=gpuVisible?fx:ctx;
        if(gpuVisible||fxVisible)fx.clearRect(0,0,w,h);
        fxVisible=gpuVisible;
        sparksCtx.save();sparksCtx.globalCompositeOperation=light?"source-over":"lighter";
        for(let i=fireworks.length-1;i>=0;i--){
          const f=fireworks[i],age=now-f.burst;
          if(age>2300){fireworks.splice(i,1);continue;}
          const progress=age<0?-1:Math.min(1,age/2300);
          while(progress>=0&&f.lit<f.lights.length&&progress>=f.lights[f.lit].at){
            const l=f.lights[f.lit++];emitFireworkLight({x:l.x,y:l.y,color:l.color,energy:l.energy,radius:Math.max(100,l.radius*3.2)});
          }
          paintFireworkComposition(sparksCtx,f.composition,{
            x:f.x,y:f.y,fromX:f.fromX,fromY:f.fromY,radius:f.radius,
            ascent:Math.max(0,Math.min(1,(now-f.launch)/(f.burst-f.launch))),
            burst:progress
          });
        }
        sparksCtx.restore();
        if(gpuVisible&&ambient){
          fx.save();fx.globalCompositeOperation="destination-out";fx.drawImage(mask,0,0,mask.width,mask.height,0,0,w,h);fx.restore();
        }
      }
      // All atmospheric art, including the clock and countdown, is composited
      // into the same masked viewport. No clock pixels obscure app controls.
      if(ambient){
        ctx.save();ctx.globalCompositeOperation="destination-out";ctx.drawImage(mask,0,0,mask.width,mask.height,0,0,w,h);ctx.restore();
      }
    };
    const frame=(now:number)=>{
      raf=0;if(dead||!visible||document.hidden||motionReduced.current)return;
      const maskChanged=flushOcclusion();
      const next=newYearFrameDeadline(now,deadline);deadline=next.deadline;
      if(next.draw||maskChanged){
        // Follow the approved mix's prominent bursts. A background stall
        // drops missed flashes instead of replaying a pile of fireworks.
        while(burstUntil>0&&launchIndex<showTimes.length&&now-ceremonyStart>=showTimes[launchIndex]-800){
          const due=showTimes[launchIndex++];
          if(now-ceremonyStart-due<180)launchFirework(due);
        }
        while(burstUntil>0&&burstIndex<showTimes.length&&now-ceremonyStart>=showTimes[burstIndex]){
          const due=showTimes[burstIndex++];
          if(now<burstUntil&&now-ceremonyStart-due<180){
            const f=fireworks.find(f=>Math.abs(f.burst-ceremonyStart-due)<1);
            if(f){
              const sound=audioRef.current;
              if(sound)sound.controller.firework(sound.now(),2*f.x/Math.max(1,stage.w)-1,sound.lease);
            }
          }
        }
        render(now);
      }
      raf=requestAnimationFrame(frame);
    };
    const wake=()=>{if(!raf&&!dead&&visible&&!document.hidden&&!motionReduced.current)raf=requestAnimationFrame(frame);};
    prepareDistortionRef.current=()=>{
      if(motionReduced.current||dead||!visible||document.hidden)return true;
      return distortion.prepare(ctx,stage.w,stage.h,light);
    };
    pulseRef.current=(x=stage.cx,y=stage.cy)=>{
      if(!stage.w||!stage.h)return;
      if(motionReduced.current){reducedPulse={x,y};render(performance.now());return;}
      const now=performance.now();pulses.push({x,y,started:now});if(pulses.length>5)pulses.shift();
      wake();
    };
    redrawRef.current=()=>{if(motionReduced.current&&visible&&!document.hidden)render(performance.now());};
    midnightRef.current=(elapsed)=>{
      if(motionReduced.current||document.hidden)return;
      const now=performance.now();ceremonyStart=now-elapsed;
      launchIndex=0;burstIndex=0;burstUntil=ceremonyStart+18000;
      window.clearTimeout(waveTimer);
      const launch=()=>{
        waveTimer=0;if(dead||document.hidden||motionReduced.current)return;
        distortion.start({now:performance.now(),x:stage.cx,y:stage.cy,light});wake();
      };
      const delay=waveDelayAfterYearRoll(elapsed);
      if(delay>0)waveTimer=window.setTimeout(launch,delay);else launch();
      wake();
    };
    let gesture:{id:number;x:number;y:number;at:number;travel:number}|null=null;
    const pointerDown=(event:PointerEvent)=>{
      if(event.button!==0||!event.isPrimary||!visible||document.hidden)return;
      if(ambient&&event.target instanceof Element&&event.target.closest(controlSelector))return;
      gesture={id:event.pointerId,x:event.clientX,y:event.clientY,at:performance.now(),travel:0};
    };
    const pointerMove=(event:PointerEvent)=>{
      if(gesture?.id===event.pointerId)gesture.travel=Math.max(gesture.travel,Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y));
    };
    const pointerUp=(event:PointerEvent)=>{
      if(gesture?.id!==event.pointerId)return;
      const start=gesture;gesture=null;
      if(!isBackgroundTap(start,{x:event.clientX,y:event.clientY,at:performance.now()}))return;
      const rect=element.getBoundingClientRect();
      if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)return;
      if(ambient&&event.target instanceof Element&&event.target.closest(controlSelector))return;
      pulseRef.current(event.clientX-rect.left,event.clientY-rect.top);
    };
    const pointerCancel=()=>{gesture=null;};
    const input:Window|HTMLElement=ambient?window:element;
    // Passive gesture recognition: scrolling, selection, taps on application
    // controls and all pointer events still belong to their original targets.
    input.addEventListener("pointerdown",pointerDown as EventListener,{passive:true});
    input.addEventListener("pointermove",pointerMove as EventListener,{passive:true});
    input.addEventListener("pointerup",pointerUp as EventListener,{passive:true});
    input.addEventListener("pointercancel",pointerCancel,{passive:true});
    const resizeObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;
    resizeObserver?.observe(element);
    const dial=element.querySelector("[data-new-year-clock]");if(dial)resizeObserver?.observe(dial);
    const intersection=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;if(visible){flushOcclusion();render(performance.now());wake();}else cancel();
    },{threshold:0}):null;
    intersection?.observe(element);
    const onVisibility=()=>{
      if(document.hidden){gesture=null;window.clearTimeout(waveTimer);cancel();distortion.stop();if(dirtyFrame){cancelAnimationFrame(dirtyFrame);dirtyFrame=0;}}
      else{flushOcclusion();render(performance.now());wake();}
    };
    const onMotion=()=>{
      motionReduced.current=!animated||reducedQuery.matches;
      if(motionReduced.current){
        window.clearTimeout(waveTimer);cancel();distortion.stop();if(dirtyFrame){cancelAnimationFrame(dirtyFrame);dirtyFrame=0;}flushOcclusion();
        fireworks.length=0;pulses.length=0;burstUntil=0;render(performance.now());
      }else{if(dirtyFrame){cancelAnimationFrame(dirtyFrame);dirtyFrame=0;}reducedPulse=null;wake();}
    };
    document.addEventListener("visibilitychange",onVisibility);reducedQuery.addEventListener("change",onMotion);
    const onScroll=()=>scheduleOcclusion(),onWindowResize=()=>scheduleOcclusion(true);
    const observer=ambient&&typeof MutationObserver!=="undefined"?new MutationObserver(records=>{
      const decorative=(node:Node)=>Boolean((node instanceof Element?node:node.parentElement)?.closest(".rf-clock-dock, [data-ny-finale-layer], [data-firework-lighting]"));
      const external=records.filter(record=>!element.contains(record.target)&&!element.contains(record.target.parentElement)&&!decorative(record.target));
      if(external.length){
        const refresh=external.some(record=>record.type==="childList"&&[...Array.from(record.addedNodes),...Array.from(record.removedNodes)].some(n=>n.nodeType===Node.ELEMENT_NODE));
        scheduleOcclusion(refresh);
      }
    }):null;
    observer?.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class","hidden","open","aria-expanded"]});
    const themeObserver=ambient&&typeof MutationObserver!=="undefined"?new MutationObserver(()=>{
      const next=document.documentElement.dataset.theme==="light";
      if(next!==light){light=next;colors=skyColors(light);paintStatic();render(performance.now());}
    }):null;
    themeObserver?.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
    if(ambient){window.addEventListener("scroll",onScroll,{passive:true,capture:true});window.addEventListener("resize",onWindowResize,{passive:true});}
    resize();wake();
    return ()=>{
      dead=true;window.clearTimeout(waveTimer);cancel();if(dirtyFrame)cancelAnimationFrame(dirtyFrame);
      resizeObserver?.disconnect();intersection?.disconnect();candidateObserver?.disconnect();observer?.disconnect();themeObserver?.disconnect();
      window.removeEventListener("scroll",onScroll,true);window.removeEventListener("resize",onWindowResize);
      input.removeEventListener("pointerdown",pointerDown as EventListener);input.removeEventListener("pointermove",pointerMove as EventListener);
      input.removeEventListener("pointerup",pointerUp as EventListener);input.removeEventListener("pointercancel",pointerCancel);
      document.removeEventListener("visibilitychange",onVisibility);reducedQuery.removeEventListener("change",onMotion);
      distortion.dispose();pulseRef.current=()=>{};redrawRef.current=null;midnightRef.current=null;prepareDistortionRef.current=null;
    };
  },[compact,mode,animated]);

  const count=clock?.count,done=count?.remaining===0;
  const time=count?`${count.days?pad(count.days)+"d ":""}${pad(count.hours)}:${pad(count.minutes)}:${pad(count.seconds)}`:"--:--:--";
  const readable=count?`${count.days} dias, ${count.hours} horas, ${count.minutes} minutos, ${count.seconds} segundos até o ano novo`:"Carregando relógio";
  const angleStyle=clock?{"--ny-hour":`${clock.angles.hour}deg`,"--ny-minute":`${clock.angles.minute}deg`,"--ny-second":`${clock.angles.second}deg`} as CSSProperties:undefined;
  return <section ref={root} className={`${styles.scene} ${mode==="ambient"?styles.ambient:""} ${compact?styles.compact:""} ${!animated?styles.noMotion:""} ${className}`} aria-label={preview?"Prévia da celebração de Ano Novo":"Celebração de Ano Novo"} data-new-year-preview={preview?"true":undefined} data-new-year-clock-sync={clock?.synced?"server":"device"}>
    <canvas ref={canvas} className={styles.sky} data-new-year-sky aria-hidden="true"/>
    <canvas ref={waveCanvas} className={styles.distortion} data-new-year-distortion aria-hidden="true"/>
    <canvas ref={fireworksCanvas} className={styles.fireworks} aria-hidden="true"/>
    <NewYearCursorFireworks root={root} audio={audioRef} animated={animated} ambient={mode==="ambient"} preview={preview}/>
    {ceremonyStarted&&clock&&<NewYearFinale target={clock.targetMs} year={clock.year} now={clock.now} animated={animated}
      onBell={()=>{const audio=audioRef.current;if(audio)audio.controller.finalBell(audio.lease);}}
      onDone={()=>{setCeremonyStarted(false);if(!preview)finishedCallback.current?.(clock.year);}}/>}
    {mode==="ambient"?<>
      <span className={styles.visuallyHidden} role="timer" aria-live="off" aria-label={preview?"Prévia: "+readable:readable} data-new-year-clock>{done?"Feliz Ano Novo!":time}</span>
      <button type="button" className={styles.skyAction} data-new-year-pulse aria-label="Disparar pulso gravitacional no relógio celeste"
        onFocus={()=>{keyboardFocused.current=true;redrawRef.current?.();}}
        onBlur={()=>{keyboardFocused.current=false;redrawRef.current?.();}}
        onClick={()=>pulseRef.current()}>Pulso gravitacional · Enter</button>
    </>:<div className={styles.content}>
      <p className={styles.kicker}><span aria-hidden="true"/> {done?"Uma nova órbita":"A última órbita do ano"}</p>
      <button type="button" data-new-year-clock className={styles.dial} onClick={event=>{if(event.detail===0)pulseRef.current();}} style={angleStyle} aria-label="Acender o céu com um pulso cósmico">
        <span className={styles.rim} aria-hidden="true"/>
        <svg viewBox="0 0 160 160" className={styles.marks} aria-hidden="true">
          {Array.from({length:60},(_,i)=>{
            const angle=i*TAU/60,r=i%5===0?57:63;
            return <line key={i} x1={80+Math.sin(angle)*r} y1={80-Math.cos(angle)*r} x2={80+Math.sin(angle)*68} y2={80-Math.cos(angle)*68}
              stroke={i%5===0?"currentColor":"var(--ny-mark, #6f829f)"} strokeWidth={i%5===0?1.7:.7} strokeLinecap="round"/>;
          })}
          <path d="M80 13v12 M147 80h-12 M80 147v-12 M13 80h12" stroke="#efb775" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
        <span className={styles.hour} aria-hidden="true"/><span className={styles.minute} aria-hidden="true"/><span className={styles.second} aria-hidden="true"/>
        <span className={styles.pivot} aria-hidden="true"/><span className={styles.dialYear} aria-hidden="true">{clock?.year??""}</span>
      </button>
      <span className={styles.timer} role="timer" aria-live="off" aria-label={done?"Feliz Ano Novo":readable}>
       {done&&clock?<NewYearGreeting startsAt={clock.targetMs+GREETING_START_MS} now={clock.now} animated={animated} year={clock.year}/>:time}
      </span>
      <p className={styles.caption}>{done?`Bem-vindo, ${clock?.year??""}.`:"Toque no relógio para acender o céu."}</p>
    </div>}
    <span className={styles.visuallyHidden} role="status">{done?`Feliz Ano Novo de ${clock?.year??""}!`:""}</span>
  </section>;
}
