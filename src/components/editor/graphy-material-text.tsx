"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { renderGraphyFire, type FireRaster } from "@/lib/ui/graphy-fire-renderer";
import { fireVariantForMaterial } from "@/lib/ui/graphy-fire-presets";
import { renderGraphySurface } from "@/lib/ui/graphy-surface-renderer";
import { graphyFontCss } from "@/lib/ui/graphy-text-material";
import type { GraphyMaterialId } from "@/lib/ui/graphy-text-types";

const SIZE=160;
// The raster depends on the text and material, not on selection or zoom.
const cache=new Map<string,FireRaster>();
function raster(text:string,font:string,id:GraphyMaterialId) {
  const key=JSON.stringify([text,font,id]), found=cache.get(key);
  if(found){cache.delete(key);cache.set(key,found);return found;}
  const variant=fireVariantForMaterial(id);
  const result=variant ? renderGraphyFire(text,font,SIZE,variant) : renderGraphySurface(text,font,id,SIZE);
  cache.set(key,result);
  if(cache.size>24) cache.delete(cache.keys().next().value!);
  return result;
}
function MaterialLine({text,font,id}:{text:string;font:string;id:GraphyMaterialId}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const [metrics,setMetrics]=useState<Omit<FireRaster,"canvas">&{width:number;height:number}>();
  useEffect(()=>{
    const canvas=ref.current;if(!canvas||!text)return;
    const css=graphyFontCss(font), spec=`${css.fontStyle} ${css.fontWeight} ${SIZE}px ${css.fontFamily}`;
    const result=raster(text,spec,id);
    canvas.width=result.canvas.width;canvas.height=result.canvas.height;
    canvas.getContext("2d")?.drawImage(result.canvas,0,0);
    setMetrics({baseline:result.baseline,left:result.left,fontAscent:result.fontAscent,fontDescent:result.fontDescent,
      width:canvas.width,height:canvas.height});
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
