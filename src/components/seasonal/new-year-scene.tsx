"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./new-year-scene.module.css";

const TAU=Math.PI*2;
type Countdown={days:number;hours:number;minutes:number;seconds:number;remaining:number};
type Star={x:number;y:number;radius:number;phase:number;speed:number;warm:boolean};
type Pulse={x:number;y:number;started:number};
type Spark={x:number;y:number;vx:number;vy:number;born:number;life:number;radius:number;hue:number};
type Stage={w:number;h:number;dpr:number;cx:number;cy:number;radius:number};
type ProtectedBox={x:number;y:number;w:number;h:number;weight:number;radius:number;clip?:string};
const protectedSelector=[
  "header","nav","article","[role=dialog]","[role=menu]","[role=listbox]","[role=tablist]","[data-christmas-snow]",
  "[class*=card i]","[class*=panel i]","[class*=modal i]","[class*=popover i]",
  "button","a","input","select","textarea","summary","[role=button]","[role=tab]","[role=switch]","[contenteditable=true]",
  "img","picture","video","canvas","svg","h1","h2","h3","h4","h5","h6","p","label","span","strong","small","em","li","pre","code","blockquote",
].join(",");
const controlSelector="button,a,input,select,textarea,summary,[role=button],[role=tab],[role=switch],[role=menuitem],[contenteditable=true]";
const opaqueSelector="header,nav,article,[role=dialog],[role=menu],[role=listbox],[role=tablist],[data-christmas-snow],img,picture,video,canvas,svg";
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
    // Controls are still recorded individually for safe dock placement even
    // inside an already masked card; other descendants need no layout reads.
    const control=el.matches(controlSelector);
    let ancestor=el.parentElement,underMask=false;
    while(ancestor){if(covered.has(ancestor)){underMask=true;break;}ancestor=ancestor.parentElement;}
    const textCandidate=el.matches("h1,h2,h3,h4,h5,h6,p,label,span,strong,small,em,li,pre,code,blockquote");
    if(underMask&&!control&&!textCandidate)continue;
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
    const hasDirectText=Array.from(el.childNodes).some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent?.trim());
    if(!hasDirectText&&!el.matches("h1,h2,h3,h4,h5,h6,p,label,pre,code,blockquote"))continue;
    const range=document.createRange();
    try{range.selectNodeContents(el);for(const run of Array.from(range.getClientRects()))if(run.width&&run.height)addBox(boxes,run,rect,15,3,2);}finally{range.detach();}
  }
  return boxes;
}
function paintOcclusion(ctx:CanvasRenderingContext2D,boxes:ProtectedBox[],w:number,h:number){
  ctx.clearRect(0,0,w,h);ctx.fillStyle="#fff";
  for(const b of boxes){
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
function overlap(a:{x:number;y:number;w:number;h:number},b:ProtectedBox){
  return Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
}
/** Controls receive an overwhelming weight: the dock moves to an available
 * gap before it ever chooses to occupy a noninteractive card background. */
export function chooseNewYearDock(boxes:ProtectedBox[],w:number,h:number,dw:number,dh:number,previous?:{x:number;y:number}){
  const margin=8,maxX=Math.max(margin,w-dw-margin),maxY=Math.max(margin,h-dh-margin);
  const clampPoint=(x:number,y:number)=>({x:Math.round(Math.max(margin,Math.min(maxX,x))),y:Math.round(Math.max(margin,Math.min(maxY,y)))});
  const scoreAt=(pt:{x:number;y:number},limit=Infinity)=>{
    const area={...pt,w:dw,h:dh};let score=0;
    for(const box of boxes){score+=overlap(area,box)*box.weight;if(score>limit)break;}
    return score;
  };
  const old=previous?clampPoint(previous.x,previous.y):undefined;
  if(old&&scoreAt(old)===0)return old; // usual scroll path: no movement, one O(N) scan.
  const points:{x:number;y:number}[]=[],seen=new Set<string>();
  const add=(x:number,y:number)=>{
    if(points.length>=160)return;
    const pt=clampPoint(x,y),key=pt.x+":"+pt.y;
    if(!seen.has(key)){seen.add(key);points.push(pt);}
  };
  if(old)add(old.x,old.y);
  add(maxX,maxY);add(maxX,margin);add(margin,maxY);add(margin,margin);
  // A fixed coarse grid (at most 48) finds page margins and large gaps. Then
  // inspect boundaries of at most 18 nearby obstacles, never cross-product
  // every x/y, so dense catalogs do not amplify the cost of scrolling.
  for(let j=0;j<8;j++)for(let i=0;i<6;i++)add(margin+(maxX-margin)*i/5,margin+(maxY-margin)*j/7);
  const origin=old??{x:maxX,y:maxY};
  const nearest=boxes.map(b=>({b,d:Math.hypot(b.x+b.w*.5-(origin.x+dw*.5),b.y+b.h*.5-(origin.y+dh*.5))})).sort((a,b)=>a.d-b.d).slice(0,18);
  for(const {b} of nearest){
    add(b.x-dw-4,origin.y);add(b.x+b.w+4,origin.y);
    add(origin.x,b.y-dh-4);add(origin.x,b.y+b.h+4);
    add(b.x-dw-4,b.y-dh-4);add(b.x+b.w+4,b.y+b.h+4);
  }
  let best=origin,bestScore=Infinity;
  const hard=boxes.filter(b=>b.weight>=110);
  const safe=points.filter(pt=>!hard.some(b=>overlap({...pt,w:dw,h:dh},b)>0));
  for(const pt of safe.length?safe:points){
    const score=scoreAt(pt,bestScore)+Math.hypot(pt.x-origin.x,pt.y-origin.y)*.12;
    if(score<bestScore){bestScore=score;best=pt;}
  }
  return best;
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
};

/** Local calendar midnight, not UTC; on New Year's Day the celebration stays
 * active after a reload instead of suddenly counting down another year. */
export function localNewYear(now:Date):Date {
  return new Date(now.getFullYear()+(now.getMonth()===0&&now.getDate()===1?0:1),0,1,0,0,0,0);
}
export function countdownParts(nowMs:number,targetMs:number):Countdown {
  const remaining=Math.max(0,targetMs-nowMs),whole=Math.ceil(remaining/1000);
  return {remaining,days:Math.floor(whole/86400),hours:Math.floor(whole%86400/3600),minutes:Math.floor(whole%3600/60),seconds:whole%60};
}
export function clockAngles(anchor:Date,nowMs:number){
  const elapsed=(nowMs-anchor.getTime())/1000,sec=anchor.getSeconds()+anchor.getMilliseconds()/1000+elapsed;
  const minute=anchor.getMinutes()+sec/60,hour=anchor.getHours()%12+minute/60;
  return {hour:hour*30,minute:minute*6,second:sec*6};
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
  aurora.addColorStop(0,mode==="inline"?"rgba(50,72,158,.26)":"rgba(50,72,158,.025)");
  aurora.addColorStop(.49,mode==="inline"?"rgba(47,29,110,.11)":"rgba(47,29,110,.01)");aurora.addColorStop(1,"rgba(22,14,44,0)");
  ctx.fillStyle=aurora;ctx.fillRect(0,0,w,h);
  const bloom=ctx.createRadialGradient(w*.86,h*.68,0,w*.80,h*.65,Math.max(w,h)*.47);
  bloom.addColorStop(0,mode==="inline"?"rgba(229,116,58,.14)":"rgba(229,116,58,.016)");
  bloom.addColorStop(.52,mode==="inline"?"rgba(123,46,94,.08)":"rgba(123,46,94,.008)");bloom.addColorStop(1,"rgba(31,20,57,0)");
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

export function NewYearScene({className="",compact=false,animated=true,mode="inline",target,onMidnight}:NewYearSceneProps){
  const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const dock=useRef<HTMLDivElement>(null);
  const [dockOpen,setDockOpen]=useState(false);
  const [clock,setClock]=useState<{count:Countdown;angles:ReturnType<typeof clockAngles>;year:number}|null>(null);
  const motionReduced=useRef(false),pulseRef=useRef<(x:number,y:number)=>void>(()=>{});
  const midnightRef=useRef<(()=>void)|null>(null);
  const callback=useRef(onMidnight);callback.current=onMidnight;
  const targetTime=target?.getTime();

  useEffect(()=>{
    const anchor=new Date(),chosen=typeof targetTime==="number"&&Number.isFinite(targetTime)?new Date(targetTime):localNewYear(anchor);
    const at=chosen.getTime();
    let delivered=false,previous=anchor.getTime();
    const tick=()=>{
      const now=Date.now(),count=countdownParts(now,at);
      setClock({count,angles:clockAngles(anchor,now),year:chosen.getFullYear()});
      // Report once per mounted target. A late visit on January 1 may still
      // display the result, but does not replay the entire midnight ceremony.
      if(!delivered&&previous<at&&now>=at){delivered=true;midnightRef.current?.();callback.current?.();}
      previous=now;
    };
    tick();
    const timer=window.setInterval(tick,1000);
    const visible=()=>{if(!document.hidden)tick();};
    document.addEventListener("visibilitychange",visible);
    return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",visible);};
  },[targetTime]);

  useEffect(()=>{
    const element=root.current,c=canvas.current;
    if(!element||!c)return;
    const ctx=c.getContext("2d",{alpha:true,desynchronized:true});if(!ctx)return;
    const bg=document.createElement("canvas"),bgCtx=bg.getContext("2d",{alpha:true});if(!bgCtx)return;
    const mask=document.createElement("canvas"),maskCtx=mask.getContext("2d",{alpha:true});if(!maskCtx)return;
    const reducedQuery=window.matchMedia("(prefers-reduced-motion: reduce)");
    motionReduced.current=!animated||reducedQuery.matches;
    const rand=randomGenerator(3127007),stage:Stage={w:0,h:0,dpr:1,cx:0,cy:0,radius:0};
    const pulses:Pulse[]=[],sparks:Spark[]=[];
    let stars:Star[]=[],raf=0,last=0,visible=true,dead=false,burstUntil=0,nextBurst=0;
    let candidateObserver:IntersectionObserver|null=null,dirtyFrame=0,refreshCandidates=true;
    let candidates:Element[]=[],protectedBoxes:ProtectedBox[]=[];
    const visibleCandidates=new Set<Element>();let maskSignature="",maskReady=mode!=="ambient";
    let dockPosition:{x:number;y:number}|undefined;
    const positionDock=()=>{
      if(mode!=="ambient"||!dock.current)return;
      const d=dock.current.getBoundingClientRect();
      if(!d.width||!d.height)return;
      dockPosition=chooseNewYearDock(protectedBoxes,stage.w,stage.h,d.width+3,d.height+3,dockPosition);
      dock.current.style.setProperty("--ny-dock-x",`${dockPosition.x}px`);
      dock.current.style.setProperty("--ny-dock-y",`${dockPosition.y}px`);
      const r=dock.current.querySelector("[data-new-year-clock]")?.getBoundingClientRect()??dock.current.querySelector("button")?.getBoundingClientRect();
      const rootRect=element.getBoundingClientRect();
      if(r){stage.cx=r.left-rootRect.left+r.width/2;stage.cy=r.top-rootRect.top+r.height/2;stage.radius=r.width*.56;}
    };
    const scheduleOcclusion=(refresh=false)=>{
      if(mode!=="ambient"||dead)return;
      refreshCandidates||=refresh;
      if(dirtyFrame)return;
      dirtyFrame=requestAnimationFrame(()=>{
        dirtyFrame=0;if(dead||!stage.w||!stage.h)return;
        if(refreshCandidates){
          refreshCandidates=false;candidateObserver?.disconnect();
          visibleCandidates.clear();
          candidates=Array.from(document.querySelectorAll(protectedSelector)).filter(e=>!element.contains(e)&&!e.contains(element));
          // Initial synchronous snapshot is needed before the first visible
          // sky frame; IO keeps later scroll refreshes limited to nearby nodes.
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
        const signature=next.map(b=>[Math.round(b.x),Math.round(b.y),Math.round(b.w),Math.round(b.h),b.weight,b.radius,b.clip].join(",")).join(";");
        if(signature!==maskSignature||!maskReady){
          protectedBoxes=next;maskSignature=signature;maskReady=true;paintOcclusion(maskCtx,protectedBoxes,stage.w,stage.h);positionDock();render(performance.now());
        }
      });
    };
    let reducedPulse:PointLike|null=null;
    type PointLike={x:number;y:number};
    const cancel=()=>{if(raf){cancelAnimationFrame(raf);raf=0;}};
    const resize=()=>{
      const rect=element.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
      const dial=element.querySelector("[data-new-year-clock]")?.getBoundingClientRect();
      stage.cx=dial?dial.left-rect.left+dial.width/2:w*.5;
      stage.cy=dial?dial.top-rect.top+dial.height/2:h*.45;
      stage.radius=dial?dial.width*.56:Math.min(w,h)*.26;
      // Avoid a retina-sized texture for large ambient sections. Cap total
      // rendered pixels and device density, without changing star geometry.
      const dpr=Math.min(1.8,window.devicePixelRatio||1,Math.sqrt(1900000/(w*h)));
      stage.w=w;stage.h=h;stage.dpr=dpr;
      c.width=Math.max(1,Math.round(w*dpr));c.height=Math.max(1,Math.round(h*dpr));
      bg.width=c.width;bg.height=c.height;mask.width=c.width;mask.height=c.height;
      ctx.setTransform(dpr,0,0,dpr,0,0);bgCtx.setTransform(dpr,0,0,dpr,0,0);maskCtx.setTransform(dpr,0,0,dpr,0,0);
      paintBackground(bgCtx,w,h,mode);
      stars=newStars(Math.max(30,Math.min(compact?72:150,Math.round(w*h/4300))));
      if(mode==="ambient"){paintOcclusion(maskCtx,protectedBoxes,w,h);maskSignature="";scheduleOcclusion(true);}else render(performance.now());
    };
    const burst=(x:number,y:number,now:number)=>{
      if(motionReduced.current||document.hidden)return;
      const hue=[43,190,268,16][Math.floor(rand()*4)];
      const count=compact?35:56;
      for(let i=0;i<count;i++){
        const a=(i/count)*TAU+(rand()-.5)*.11,v=(46+rand()**.65*146)*(compact?.68:1);
        sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,born:now,life:1.25+rand()*1.02,radius:.65+rand()*1.35,hue});
      }
      if(sparks.length>224)sparks.splice(0,sparks.length-224);
    };
    const drawPulse=(p:Pulse,now:number)=>{
      const age=(now-p.started)/1000;if(age<0||age>1.35)return;
      const k=age/1.35,r=15+Math.min(stage.w,stage.h)*(.58*k+.12*k*k),fade=(1-k)**1.5;
      ctx.strokeStyle=`rgba(255,204,132,${fade*.45})`;ctx.lineWidth=1.4+(1-k)*2;
      ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.79,-.13,0,TAU);ctx.stroke();
      ctx.strokeStyle=`rgba(157,190,255,${fade*.21})`;ctx.lineWidth=.8;
      ctx.beginPath();ctx.ellipse(p.x,p.y,r*.73,r*.62,.12,0,TAU);ctx.stroke();
    };
    const render=(now:number)=>{
      if(!stage.w||!stage.h||dead||!maskReady)return;
      const {w,h,dpr,cx,cy,radius:r}=stage;
      // The bitmap has device pixels while all scene coordinates stay CSS px.
      ctx.clearRect(0,0,w,h);ctx.drawImage(bg,0,0,bg.width,bg.height,0,0,w,h);
      const t=motionReduced.current?0:now/1000;
      // The clock’s orbital system is oriented around its actual layout box,
      // so the canvas follows responsive placement rather than covering controls.
      for(let k=0;k<3;k++){
        const tilt=-.36+k*.32,rx=r*(1.03+k*.20),ry=r*(.30+k*.12),a=t*(k===0?.31:k===1?-.19:.12)+k*2.1;
        ctx.lineWidth=.72;ctx.strokeStyle=k===1?"rgba(222,155,101,.20)":"rgba(144,171,248,.20)";
        ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,tilt,0,TAU);ctx.stroke();
        const ox=Math.cos(a)*rx,oy=Math.sin(a)*ry,x=cx+ox*Math.cos(tilt)-oy*Math.sin(tilt),y=cy+ox*Math.sin(tilt)+oy*Math.cos(tilt);
        ctx.fillStyle=k===1?"#ffd29a":"#b5d9ff";ctx.beginPath();ctx.arc(x,y,1.7+k*.4,0,TAU);ctx.fill();
      }
      for(const star of stars){
        let x=star.x*w+Math.sin(t*.1+star.phase)*3,y=star.y*h+Math.cos(t*.08+star.phase)*2;
        for(const p of pulses){
          const age=(now-p.started)/1000;if(age<0||age>1.35)continue;
          const dx=x-p.x,dy=y-p.y,dist=Math.hypot(dx,dy)||1,radius=15+Math.min(w,h)*(.58*age/1.35);
          const strength=Math.exp(-(((dist-radius)/Math.max(14,Math.min(w,h)*.11))**2))*13*(1-age/1.35);
          // A travelling gravity pulse gently bends the star positions.
          x+=dx/dist*strength;y+=dy/dist*strength;
        }
        const twinkle=motionReduced.current?.62:.42+.43*(.5+.5*Math.sin(t*star.speed+star.phase));
        ctx.fillStyle=star.warm?`rgba(255,215,164,${twinkle})`:`rgba(196,217,255,${twinkle})`;
        ctx.beginPath();ctx.arc(x,y,Math.max(.35/dpr,star.radius),0,TAU);ctx.fill();
        if(star.radius>1.65){
          ctx.strokeStyle=star.warm?`rgba(255,214,158,${twinkle*.34})`:`rgba(193,220,255,${twinkle*.28})`;
          ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);ctx.stroke();
        }
      }
      if(reducedPulse){
        ctx.strokeStyle="rgba(240,201,145,.52)";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(reducedPulse.x,reducedPulse.y,19,0,TAU);ctx.stroke();
      }
      if(!motionReduced.current){
        for(const p of pulses)drawPulse(p,now);
        for(let i=pulses.length-1;i>=0;i--)if(now-pulses[i].started>1350)pulses.splice(i,1);
        ctx.save();ctx.globalCompositeOperation="lighter";
        for(let i=sparks.length-1;i>=0;i--){
          const s=sparks[i],age=(now-s.born)/1000;
          if(age>s.life){sparks.splice(i,1);continue;}
          const drag=(1-Math.exp(-age*1.45))/1.45,x=s.x+s.vx*drag,y=s.y+s.vy*drag+39*age*age,fade=(1-age/s.life)**1.5;
          const trail=.042+.075*fade;
          ctx.strokeStyle=`hsla(${s.hue},88%,77%,${fade*.85})`;ctx.lineWidth=s.radius;
          ctx.beginPath();ctx.moveTo(x-s.vx*trail,y-s.vy*trail);ctx.lineTo(x,y);ctx.stroke();
          ctx.fillStyle=`hsla(${s.hue},92%,89%,${fade*.8})`;ctx.beginPath();ctx.arc(x,y,s.radius*.52,0,TAU);ctx.fill();
        }
        ctx.restore();
      }
      // Destination-out uses a precomputed bitmap and never queries layout
      // from the animation loop. The underlying page remains untouched.
      if(mode==="ambient"){
        ctx.save();ctx.globalCompositeOperation="destination-out";
        ctx.drawImage(mask,0,0,mask.width,mask.height,0,0,w,h);ctx.restore();
      }
    };
    const frame=(now:number)=>{
      raf=0;if(dead||!visible||document.hidden||motionReduced.current)return;
      if(now-last>=1000/30){
        last=now;
        if(now<burstUntil&&now>=nextBurst){
          const x=stage.w*(.16+rand()*.68),y=stage.h*(.18+rand()*.32);
          burst(x,y,now);nextBurst=now+410+rand()*330;
        }
        render(now);
      }
      raf=requestAnimationFrame(frame);
    };
    const wake=()=>{if(!raf&&!dead&&visible&&!document.hidden&&!motionReduced.current)raf=requestAnimationFrame(frame);};
    pulseRef.current=(x,y)=>{
      if(!stage.w||!stage.h)return;
      if(motionReduced.current){reducedPulse={x,y};render(performance.now());return;}
      const now=performance.now();pulses.push({x,y,started:now});if(pulses.length>5)pulses.shift();
      // A small constellation bloom replies to each intentional touch.
      if(sparks.length<112)burst(x,y,now);
      wake();
    };
    midnightRef.current=()=>{
      if(motionReduced.current)return;
      const now=performance.now();
      // The last orbit expands from the real dial into the surrounding sky.
      // Staggered bursts and a single smooth wave avoid a full-page strobe.
      pulses.push({x:stage.cx,y:stage.cy,started:now});if(pulses.length>5)pulses.shift();
      burst(stage.w*.22,stage.h*.26,now);burst(stage.w*.78,stage.h*.22,now);
      burstUntil=now+6400;nextBurst=now+560;wake();
    };
    const pointer=(ev:PointerEvent)=>{
      if(ev.button!==0||!visible||document.hidden)return;
      if(mode==="ambient"&&ev.target instanceof Node&&!dock.current?.contains(ev.target))setDockOpen(false);
      const rect=element.getBoundingClientRect();
      if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)return;
      pulseRef.current(ev.clientX-rect.left,ev.clientY-rect.top);
    };
    // No preventDefault, pointer capture, touch-action changes, or blocking
    // transparent hitbox. Ambient mode listens passively to real underlying
    // interactions; inline mode limits the listener to its own artwork.
    const input:Window|HTMLElement=mode==="ambient"?window:element;
    input.addEventListener("pointerdown",pointer as EventListener,{passive:true});
    const resizeObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;
    resizeObserver?.observe(element);
    const dial=element.querySelector("[data-new-year-clock]");if(dial)resizeObserver?.observe(dial);
    const dockObserver=mode==="ambient"&&typeof ResizeObserver!=="undefined"?new ResizeObserver(()=>{positionDock();scheduleOcclusion();render(performance.now());}):null;
    if(dock.current)dockObserver?.observe(dock.current);
    const intersection=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;if(visible){render(performance.now());wake();}else cancel();
    },{threshold:0}):null;
    intersection?.observe(element);
    const onVisibility=()=>{if(document.hidden)cancel();else{render(performance.now());wake();}};
    const onMotion=()=>{
      motionReduced.current=!animated||reducedQuery.matches;
      if(motionReduced.current){cancel();sparks.length=0;pulses.length=0;burstUntil=0;render(performance.now());}
      else {reducedPulse=null;wake();}
    };
    document.addEventListener("visibilitychange",onVisibility);
    reducedQuery.addEventListener("change",onMotion);
    const onScroll=()=>scheduleOcclusion();
    const onWindowResize=()=>scheduleOcclusion(true);
    const observer=mode==="ambient"&&typeof MutationObserver!=="undefined"?new MutationObserver(records=>{
      const external=records.filter(record=>!element.contains(record.target)&&!element.contains(record.target.parentElement));
      if(external.length){
        const refresh=external.some(record=>record.type==="childList"&&[...Array.from(record.addedNodes),...Array.from(record.removedNodes)].some(n=>n.nodeType===Node.ELEMENT_NODE));
        scheduleOcclusion(refresh);
      }
    }):null;
    observer?.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class","hidden","open","aria-expanded"]});
    if(mode==="ambient"){
      window.addEventListener("scroll",onScroll,{passive:true,capture:true});
      window.addEventListener("resize",onWindowResize,{passive:true});
    }
    resize();wake();
    return ()=>{
      dead=true;cancel();if(dirtyFrame)cancelAnimationFrame(dirtyFrame);
      resizeObserver?.disconnect();dockObserver?.disconnect();intersection?.disconnect();candidateObserver?.disconnect();observer?.disconnect();
      window.removeEventListener("scroll",onScroll,true);window.removeEventListener("resize",onWindowResize);
      input.removeEventListener("pointerdown",pointer as EventListener);
      document.removeEventListener("visibilitychange",onVisibility);reducedQuery.removeEventListener("change",onMotion);
      pulseRef.current=()=>{};midnightRef.current=null;
    };
  },[compact,mode,animated]);

  const keyboardPulse=useCallback((e:React.MouseEvent<HTMLButtonElement>)=>{
    if(e.detail!==0)return; // pointerdown already handled mouse/touch
    const r=root.current?.getBoundingClientRect(),b=e.currentTarget.getBoundingClientRect();
    if(r)pulseRef.current(b.left-r.left+b.width/2,b.top-r.top+b.height/2);
  },[]);
  const count=clock?.count,done=count?.remaining===0;
  const time=count?`${count.days?pad(count.days)+"d ":""}${pad(count.hours)}:${pad(count.minutes)}:${pad(count.seconds)}`:"--:--:--";
  const angleStyle=clock?{
    "--ny-hour":`${clock.angles.hour}deg`,"--ny-minute":`${clock.angles.minute}deg`,"--ny-second":`${clock.angles.second}deg`,
  } as CSSProperties:undefined;

  const content=(
      <div className={styles.content} id={mode==="ambient"?"rf-new-year-clock-panel":undefined}>
        <p className={styles.kicker}><span aria-hidden="true"/> {done?"Uma nova órbita":"A última órbita do ano"}</p>
        <button type="button" data-new-year-clock className={styles.dial} onClick={keyboardPulse} style={angleStyle} aria-label={mode==="ambient"?"Disparar outro pulso cósmico":"Acender o céu com um pulso cósmico"}>
          <span className={styles.rim} aria-hidden="true"/>
          <svg viewBox="0 0 160 160" className={styles.marks} aria-hidden="true">
            {Array.from({length:60},(_,i)=>{
              const angle=i*TAU/60,r=i%5===0?57:63;
              return <line key={i} x1={80+Math.sin(angle)*r} y1={80-Math.cos(angle)*r} x2={80+Math.sin(angle)*68} y2={80-Math.cos(angle)*68}
                stroke={i%5===0?"currentColor":"var(--ny-mark, #6f829f)"} strokeWidth={i%5===0?1.7:.7} strokeLinecap="round"/>;
            })}
            <path d="M80 13v12 M147 80h-12 M80 147v-12 M13 80h12" stroke="#efb775" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M80 29 L83 35 L80 41 L77 35Z" fill="#efb775"/>
          </svg>
          <span className={styles.hour} aria-hidden="true"/>
          <span className={styles.minute} aria-hidden="true"/>
          <span className={styles.second} aria-hidden="true"/>
          <span className={styles.pivot} aria-hidden="true"/>
          <span className={styles.dialYear} aria-hidden="true">{clock?.year??""}</span>
        </button>
        <span className={styles.timer} role="timer" aria-live="off" aria-label={count?`${count.days} dias, ${count.hours} horas, ${count.minutes} minutos, ${count.seconds} segundos até o ano novo`:"Carregando relógio"}>
          {done?"Feliz Ano Novo!":time}
        </span>
        <p className={styles.caption}>{done?`Bem-vindo, ${clock?.year??""}.`:"Toque no relógio para acender o céu."}</p>
      </div>
  );
  return (
    <section ref={root} className={`${styles.scene} ${mode==="ambient"?styles.ambient:""} ${compact?styles.compact:""} ${!animated?styles.noMotion:""} ${className}`} aria-label="Celebração de Ano Novo">
      <canvas ref={canvas} className={styles.sky} data-new-year-sky aria-hidden="true"/>
      {mode==="ambient"?(
        <div ref={dock} data-new-year-dock className={styles.dock} data-expanded={dockOpen?"true":"false"} onKeyDown={e=>{
          if(e.key==="Escape"&&dockOpen){setDockOpen(false);e.currentTarget.querySelector<HTMLButtonElement>("[data-ny-dock-toggle]")?.focus();}
        }}>
          <button type="button" data-ny-dock-toggle className={styles.dockToggle}
            aria-label={dockOpen?"Recolher relógio de Ano Novo":"Acender o céu com um pulso cósmico"} aria-expanded={dockOpen} aria-controls={dockOpen?"rf-new-year-clock-panel":undefined}
            title={dockOpen?"Recolher relógio":"Abrir relógio de Ano Novo"}
            onClick={e=>{keyboardPulse(e);setDockOpen(v=>!v);}}>
            {dockOpen?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>:
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M20 4v3M36 20h-3M20 36v-3M4 20h3" stroke="#efb775" strokeWidth="1.25" strokeLinecap="round"/>
                <path d="M20 20V11M20 20l7 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <circle cx="20" cy="20" r="1.6" fill="#efb775"/>
              </svg>}
          </button>
          {dockOpen?content:<span className={styles.visuallyHidden} role="timer" aria-live="off">{done?"Feliz Ano Novo!":time}</span>}
        </div>
      ):content}
      <span className={styles.visuallyHidden} role="status">{done?`Feliz Ano Novo de ${clock?.year??""}!`:""}</span>
    </section>
  );
}
