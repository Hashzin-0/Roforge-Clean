"use client";
import {useEffect,useId,useRef,useState} from "react";
import {createForgeHeatMask,type HeatRegion} from "@/lib/home-forge-advection";
import {FORGE_GLYPHS,FORGE_SYMBOL,FORGE_SYMBOL_TRANSFORM,FORGE_MARK_VIEWBOX,FORGE_MARK_WIDTH,FORGE_MARK_HEIGHT,FORGE_MARK_SKEW,FORGE_INTRO_MS,forgeBurnThreshold,forgeIntroPhase,smooth,clamp} from "@/lib/home-forge-mark";

function Mark(){
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,"");
 return <svg className="rf-forge-intro-mark" viewBox={FORGE_MARK_VIEWBOX} role="img" aria-label="Roforge">
  <defs>
   <linearGradient id={id+"-heat"} x1="0" y1="0" x2=".14" y2="1"><stop stopColor="#fff1bc"/><stop offset=".42" stopColor="#ff9a38"/><stop offset=".8" stopColor="#ff5915"/><stop offset="1" stopColor="#bd2609"/></linearGradient>
   <mask id={id+"-cut"} maskUnits="userSpaceOnUse" x="-18" y="-12" width="800" height="136">
    <rect x="-18" y="-12" width="800" height="136" fill="white"/>
    <path d={FORGE_SYMBOL} transform={FORGE_SYMBOL_TRANSFORM} fill="none" stroke="black" strokeWidth="6" strokeLinejoin="bevel"/>
   </mask>
  </defs>
  <g transform={"skewX("+FORGE_MARK_SKEW+")"} mask={"url(#"+id+"-cut)"}>
   {FORGE_GLYPHS.map((g,i)=><path key={i} d={g.path} transform={"translate("+g.x+" 0)"} fill={"url(#"+id+"-heat)"} fillRule="evenodd"/>)}
  </g>
 </svg>;
}

function stencil(width:number,height:number){
 const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;return canvas;
}
function makeStencil(w:number,h:number){
 const c=stencil(w,h),ctx=c.getContext("2d",{willReadFrequently:true});
 if(!ctx||typeof Path2D==="undefined")return null;
 const scale=w/FORGE_MARK_WIDTH;
 ctx.scale(scale,scale);ctx.translate(18,12);ctx.transform(1,0,Math.tan(FORGE_MARK_SKEW*Math.PI/180),1,0,0);
 const fill=ctx.createLinearGradient(0,0,18,112);
 fill.addColorStop(0,"#fff1bc");fill.addColorStop(.42,"#ff9a38");fill.addColorStop(.8,"#ff5915");fill.addColorStop(1,"#bd2609");
 ctx.fillStyle=fill;
 for(const g of FORGE_GLYPHS){ctx.save();ctx.translate(g.x,0);ctx.fill(new Path2D(g.path),"evenodd");ctx.restore();}
 ctx.globalCompositeOperation="destination-out";
 ctx.translate(306,5);ctx.scale(.83,.83);ctx.lineWidth=6;ctx.lineJoin="bevel";ctx.strokeStyle="#000";ctx.stroke(new Path2D(FORGE_SYMBOL));
 ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation="source-over";
 return c;
}

/**
 * The transparent parts of the scrim expose the *existing* homepage WebGL
 * canvas below it. No second flame renderer, screenshot, or texture is used.
 * The burning front and the upward holes share the very same glyph samples.
 */
export function HomeForgePreloader(){
 const canvas=useRef<HTMLCanvasElement>(null);
 const finishRef=useRef<()=>void>(()=>{});
 const [done,setDone]=useState(false);
 useEffect(()=>{
  const root=document.documentElement,el=canvas.current;
  if(!el||root.dataset.forgeIntro!=="on"){setDone(true);return;}
  const ctx=el.getContext("2d",{alpha:true});
  if(!ctx){root.dataset.forgeIntro="off";setDone(true);return;}
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const waiting=performance.now();
  let frame=0,finished=false,start=0,width=0,height=0,dpr=1;
  let source:HTMLCanvasElement|null=null,remain:HTMLCanvasElement|null=null,burned:HTMLCanvasElement|null=null;
  let pixels:ImageData|null=null,remaining:ImageData|null=null,holes:ImageData|null=null;
  let thresholds:Float32Array=new Float32Array();
  let heat:ReturnType<typeof createForgeHeatMask>|null=null,heatCanvas:HTMLCanvasElement|null=null,heatImage:ImageData|null=null;
  let region:HeatRegion|null=null;
  const finish=()=>{
   if(finished)return;finished=true;cancelAnimationFrame(frame);
   root.dataset.forgeIntro="off";root.style.removeProperty("--forge-intro-content");setDone(true);
  };
  finishRef.current=finish;
  const resize=()=>{
   width=window.innerWidth;height=window.innerHeight;dpr=Math.min(1.5,window.devicePixelRatio||1);
   el.width=Math.max(1,Math.round(width*dpr));el.height=Math.max(1,Math.round(height*dpr));
   // Bounded raster work, independent of the viewport's pixel density.
   const sw=width<700?480:800,sh=Math.round(sw*FORGE_MARK_HEIGHT/FORGE_MARK_WIDTH);
   if(source?.width!==sw){
    source=makeStencil(sw,sh);remain=stencil(sw,sh);burned=stencil(sw,sh);
    const sc=source?.getContext("2d",{willReadFrequently:true}),rc=remain.getContext("2d"),bc=burned.getContext("2d");
    if(!sc||!rc||!bc){finish();return;}
    pixels=sc.getImageData(0,0,sw,sh);remaining=rc.createImageData(sw,sh);holes=bc.createImageData(sw,sh);
    thresholds=new Float32Array(sw*sh);
    for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
     thresholds[y*sw+x]=forgeBurnThreshold(x/sw*800-18,y/sh*136-12);
    }
   }
   if(!pixels)return;
   const mw=Math.min(760,width*.86),mh=mw*FORGE_MARK_HEIGHT/FORGE_MARK_WIDTH;
   const mx=(width-mw)/2,my=height*.45-mh/2;
   const rx=Math.max(0,mx-mw*.2),ry=height*.10;
   region={x:rx,y:ry,width:Math.min(width-rx,mw*1.4),height:my+mh+12-ry,
    markX:mx,markY:my,markWidth:mw,markHeight:mh};
   heat=createForgeHeatMask(region,pixels.data,thresholds,sw,sh,width<700);
   heatCanvas=stencil(heat.width,heat.height);
   heatImage=heatCanvas.getContext("2d")!.createImageData(heat.width,heat.height);
   for(let i=0;i<heatImage.data.length;i+=4)heatImage.data[i]=heatImage.data[i+1]=heatImage.data[i+2]=255;
  };
  const draw=(now:number)=>{
   if(finished)return;
   if(document.hidden||motion.matches){finish();return;}
   // The actual hero renderer marks itself after its first draw. If WebGL
   // cannot start, do not invent a replacement fire or stall navigation.
   if(!start){
    const hero=document.querySelector<HTMLCanvasElement>(".rf-home-reference #gl");
    if(hero?.dataset.atmosphereReady==="fallback"||now-waiting>1600){finish();return;}
    if(hero?.dataset.atmosphereReady!=="webgl"){frame=requestAnimationFrame(draw);return;}
    start=now;
   }
   const progress=clamp((now-start)/FORGE_INTRO_MS),phase=forgeIntroPhase(progress);
   if(progress>=1){finish();return;}
   if(!source||!remain||!burned||!pixels||!remaining||!holes){finish();return;}
   const src=pixels.data,out=remaining.data,cut=holes.data;
   for(let i=0;i<thresholds.length;i++){
    const k=i*4,a=src[k+3];if(!a){out[k+3]=0;cut[k+3]=0;continue;}
    const removed=progress<.17?0:smooth(thresholds[i]-.022,thresholds[i]+.022,phase.burn);
    const edge=4*removed*(1-removed);
    out[k]=Math.min(255,src[k]+edge*24);out[k+1]=Math.min(255,src[k+1]+edge*95);out[k+2]=Math.min(255,src[k+2]+edge*32);
    out[k+3]=a*(1-removed);
    cut[k]=cut[k+1]=cut[k+2]=255;cut[k+3]=a*removed;
   }
   remain.getContext("2d")!.putImageData(remaining,0,0);
   burned.getContext("2d")!.putImageData(holes,0,0);
   const mw=Math.min(760,width*.86),mh=mw*FORGE_MARK_HEIGHT/FORGE_MARK_WIDTH;
   const left=(width-mw)/2,top=height*.45-mh/2;
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.clearRect(0,0,width,height);
   // Scrim only. All visible fire is sampled by transparency from #gl.
   const bg=ctx.createRadialGradient(width*.5,height*.45,0,width*.5,height*.45,Math.max(width,height)*.8);
   bg.addColorStop(0,"#211009");bg.addColorStop(.5,"#100b08");bg.addColorStop(1,"#0c0a09");
   ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
   ctx.globalCompositeOperation="destination-out";
   ctx.drawImage(burned,left,top,mw,mh);
   // Advect heat from the burning pixels. Only alpha is generated here:
   // every exposed color comes from the original homepage atmosphere.
   if(heat&&heatCanvas&&heatImage&&region){
    const density=heat.advance(Math.max(0,(now-start)/1000),phase.burn),data=heatImage.data;
    for(let i=0;i<density.length;i++)data[i*4+3]=heat.alpha(density[i]);
    heatCanvas.getContext("2d")!.putImageData(heatImage,0,0);
    ctx.drawImage(heatCanvas,region.x,region.y,region.width,region.height);
   }
   ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
   // Remove the whole scrim progressively only after the glyphs have broken up.
   if(phase.handoff>0){ctx.globalCompositeOperation="destination-out";ctx.globalAlpha=phase.handoff;ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";}
   ctx.drawImage(remain,left,top,mw,mh);
   root.style.setProperty("--forge-intro-content",String(phase.content));
   el.dataset.rendering="true";if(el.parentElement)el.parentElement.dataset.rendering="true";
   frame=requestAnimationFrame(draw);
  };
  const key=(e:KeyboardEvent)=>{if(e.key==="Escape")finish();};
  const visibility=()=>{if(document.hidden)finish();};
  const change=()=>{if(motion.matches)finish();};
  resize();frame=requestAnimationFrame(draw);
  window.addEventListener("resize",resize);window.addEventListener("keydown",key);
  document.addEventListener("visibilitychange",visibility);motion.addEventListener("change",change);
  return()=>{
   finished=true;cancelAnimationFrame(frame);
   window.removeEventListener("resize",resize);window.removeEventListener("keydown",key);
   document.removeEventListener("visibilitychange",visibility);motion.removeEventListener("change",change);
   // Strict Mode replays effects on the same mounted canvas.
   queueMicrotask(()=>{if(!el.isConnected){root.dataset.forgeIntro="off";root.style.removeProperty("--forge-intro-content");}});
  };
 },[]);
 if(done)return null;
 return <div className="rf-forge-intro">
  <Mark/>
  <canvas ref={canvas} className="rf-forge-intro-canvas" aria-hidden="true"/>
  <button type="button" className="rf-forge-intro-skip" onClick={()=>finishRef.current()}>Pular intro</button>
 </div>;
}
