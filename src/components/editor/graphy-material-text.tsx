"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { FireRaster } from "@/lib/ui/graphy-fire-renderer";
import { renderGraphyRaster } from "@/lib/ui/graphy-text-raster";
import { fireVariantForMaterial } from "@/lib/ui/graphy-fire-presets";
import { graphyFontCss, GRAPHY_MATERIALS } from "@/lib/ui/graphy-text-material";
import { splitGraphyMaterial, type GraphyMaterialId } from "@/lib/ui/graphy-text-types";

const SIZE=160;
// Rasterization is independent of selection, zoom and animation time.
const cache=new Map<string,FireRaster>();
function raster(text:string,font:string,id:GraphyMaterialId,size=SIZE) {
  const key=JSON.stringify([text,font,id,size]),found=cache.get(key);
  if(found){cache.delete(key);cache.set(key,found);return found;}
  const css=graphyFontCss(font),spec=`${css.fontStyle} ${css.fontWeight} ${size}px ${css.fontFamily}`;
  const result=renderGraphyRaster(text,spec,id,size);
  cache.set(key,result);
  if(cache.size>48)cache.delete(cache.keys().next().value!);
  return result;
}
function fluid(id:GraphyMaterialId) {
  id=splitGraphyMaterial(id).base;
  return Boolean(fireVariantForMaterial(id)) && id!=="fireIllustrated" ||
    id==="water" || id==="waterDrops" || id==="waterSplash" || id==="waterWave" || id==="smoke" || id==="stellar" || id==="galaxy" || id==="soapBubble" || id==="soapFoam" || id==="soapLetter";
}
/** Animate the already rendered silhouette in bands. No per-frame font
 * rasterization, distance field, noise generation or React state updates. */
function paintFrame(ctx:CanvasRenderingContext2D,source:HTMLCanvasElement,baseline:number,id:GraphyMaterialId,t:number,size:number) {
  const w=source.width,h=source.height,band=Math.max(3,Math.round(size*.045));
  ctx.clearRect(0,0,w,h);
  for(let y=0;y<h;y+=band) {
    const bh=Math.min(band+1,h-y);
    const air=Math.max(0,Math.min(1,(baseline-size*.58-y)/(size*.55)));
    const amp=id==="water"?size*.012:size*(.004+air*.040);
    const dx=amp*(Math.sin(y/size*12+t*2.1)+.38*Math.sin(y/size*25-t*1.5));
    ctx.drawImage(source,0,y,w,bh,dx,y,w,bh);
  }
}
function MaterialLine({text,font,id}:{text:string;font:string;id:GraphyMaterialId}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const [metrics,setMetrics]=useState<Omit<FireRaster,"canvas">&{width:number;height:number}>();
  useEffect(()=>{
    const canvas=ref.current;if(!canvas||!text)return;
    const result=raster(text,font,id),ctx=canvas.getContext("2d");if(!ctx)return;
    canvas.width=result.canvas.width;canvas.height=result.canvas.height;
    ctx.drawImage(result.canvas,0,0);
    setMetrics({baseline:result.baseline,left:result.left,fontAscent:result.fontAscent,fontDescent:result.fontDescent,
      width:canvas.width,height:canvas.height});
    if(!fluid(id))return;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf=0,visible=true,last=0;
    const stop=()=>{cancelAnimationFrame(raf);raf=0;};
    const tick=(now:number)=>{
      if(!visible||motion.matches||document.hidden){raf=0;return;}
      if(now-last>=33){paintFrame(ctx,result.canvas,result.baseline,id,now/1000,SIZE);last=now;}
      raf=requestAnimationFrame(tick);
    };
    const sync=()=>{
      stop();
      if(visible&&!motion.matches&&!document.hidden)raf=requestAnimationFrame(tick);
      else {ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(result.canvas,0,0);}
    };
    const observer=typeof IntersectionObserver==="undefined"?undefined:new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting;sync();
    });
    observer?.observe(canvas);motion.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);sync();
    return ()=>{stop();observer?.disconnect();motion.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);};
  },[text,font,id]);
  return <span style={{position:"relative",display:"inline-block",whiteSpace:"pre",lineHeight:1.2,
    color:metrics?"transparent":"#e8b16a",WebkitTextFillColor:metrics?"transparent":"#e8b16a",
    overflow:"visible",verticalAlign:"baseline"}}>
    {text}
    <canvas ref={ref} aria-hidden="true" style={{position:"absolute",pointerEvents:"none",display:metrics?"block":"none",maxWidth:"none",
      left:metrics?`${-metrics.left/SIZE}em`:0,
      top:metrics?`calc(50% + ${((metrics.fontAscent-metrics.fontDescent)/2-metrics.baseline)/SIZE}em)`:0,
      width:metrics?`${metrics.width/SIZE}em`:0,height:metrics?`${metrics.height/SIZE}em`:0}} />
  </span>;
}
export function GraphyMaterialText({text,font,id}:{text:string;font:string;id:GraphyMaterialId}) {
  return <span style={{display:"inline-block",overflow:"visible",textAlign:"inherit"}}>
    {text.split("\n").map((line,i)=><Fragment key={i}>{i>0&&<br/>}<MaterialLine text={line} font={font} id={id}/></Fragment>)}
  </span>;
}
/** Swatches use the very same geometry as the document and PNG, at a smaller
 * raster size, and are only prepared when the swatch enters the viewport. */
export function GraphyMaterialSwatch({id,font,sample}:{id:GraphyMaterialId;font:string;sample?:string}) {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current;if(!canvas)return;
    let done=false;
    const render=()=>{
      if(done)return;done=true;
      const result=raster(sample??GRAPHY_MATERIALS[id].label,font,id,64);
      canvas.width=result.canvas.width;canvas.height=result.canvas.height;
      canvas.getContext("2d")?.drawImage(result.canvas,0,0);
    };
    if(typeof IntersectionObserver==="undefined"){render();return;}
    const observer=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){render();observer.disconnect();}
    },{rootMargin:"80px"});
    observer.observe(canvas);return ()=>observer.disconnect();
  },[id,font,sample]);
  return <canvas ref={ref} aria-hidden="true" className="graphy-material-swatch"/>;
}
