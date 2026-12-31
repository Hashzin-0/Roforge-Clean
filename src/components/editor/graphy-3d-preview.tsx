"use client";
import { useEffect, useRef, useState } from "react";
import type { FireRaster } from "@/lib/ui/graphy-fire-renderer";
import type { GraphySceneOptions } from "@/lib/ui/graphy-variant-options";
import { createGraphy3DScene, type Graphy3DScene } from "@/lib/ui/graphy-3d-renderer";

export function Graphy3DPreview({raster,options,onOptions}:{
  raster:FireRaster;options?:GraphySceneOptions;onOptions:(scene:GraphySceneOptions)=>void;
}){
  const ref=useRef<HTMLDivElement>(null),fallbackRef=useRef<HTMLCanvasElement>(null),liveRef=useRef<Graphy3DScene|null>(null);
  const latest=useRef<GraphySceneOptions>(options??{}),onChange=useRef(onOptions);
  latest.current=options??{};onChange.current=onOptions;
  const [unavailable,setUnavailable]=useState(false);
  useEffect(()=>{
    const host=ref.current;if(!host)return;
    let view:Graphy3DScene|null=null,raf=0;
    const draw=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;view?.render();});};
    try{view=createGraphy3DScene(raster,latest.current);}
    catch{view=null;}
    if(!view){setUnavailable(true);return;}
    setUnavailable(false);liveRef.current=view;const canvas=view.canvas;
    canvas.style.width="100%";canvas.style.height="100%";canvas.style.display="block";
    canvas.style.touchAction="none";canvas.style.outline="none";canvas.tabIndex=0;
    canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Prévia 3D: arraste para girar ou use as teclas direcionais");
    host.appendChild(canvas);
    const fit=()=>{
      const rect=host.getBoundingClientRect();
      if(rect.width>0&&rect.height>0){view?.resize(rect.width,rect.height,Math.min(1.5,window.devicePixelRatio||1));draw();}
    };
    const observer=typeof ResizeObserver==="undefined"?null:new ResizeObserver(fit);observer?.observe(host);fit();
    let gesture:{id:number;x:number;y:number;yaw:number;pitch:number;scene:GraphySceneOptions}|null=null;
    let pending:GraphySceneOptions|null=null;
    const angle=(n:number)=>((n+180)%360+360)%360-180;
    const down=(e:PointerEvent)=>{
      if(gesture||e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);e.preventDefault();
      const current=latest.current;
      gesture={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:current.yaw??14,pitch:current.pitch??10,scene:{...current}};
    };
    const move=(e:PointerEvent)=>{
      if(!gesture||gesture.id!==e.pointerId)return;
      const g=gesture;
      pending={...g.scene,yaw:angle(g.yaw-(e.clientX-g.x)*.43),pitch:Math.max(-85,Math.min(85,g.pitch+(e.clientY-g.y)*.43))};
      view?.update(pending);draw();
    };
    const up=(e:PointerEvent)=>{
      if(gesture?.id!==e.pointerId)return;
      gesture=null;if(pending){latest.current=pending;onChange.current(pending);pending=null;}
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    };
    const key=(e:KeyboardEvent)=>{
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
      e.preventDefault();const v=latest.current;
      const next={...v,yaw:angle((v.yaw??14)+(e.key==="ArrowLeft"?-5:e.key==="ArrowRight"?5:0)),
        pitch:Math.max(-85,Math.min(85,(v.pitch??10)+(e.key==="ArrowUp"?-5:e.key==="ArrowDown"?5:0)))};
      latest.current=next;view?.update(next);draw();onChange.current(next);
    };
    const lost=(e:Event)=>{e.preventDefault();setUnavailable(true);if(raf)cancelAnimationFrame(raf);};
    canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerup",up);
    canvas.addEventListener("pointercancel",up);canvas.addEventListener("keydown",key);canvas.addEventListener("webglcontextlost",lost);
    return ()=>{
      observer?.disconnect();if(raf)cancelAnimationFrame(raf);canvas.removeEventListener("pointerdown",down);canvas.removeEventListener("pointermove",move);
      canvas.removeEventListener("pointerup",up);canvas.removeEventListener("pointercancel",up);canvas.removeEventListener("keydown",key);canvas.removeEventListener("webglcontextlost",lost);
      canvas.remove();view?.dispose();liveRef.current=null;
    };
  },[raster]);
  useEffect(()=>{liveRef.current?.update(options);liveRef.current?.render();},[options]);
  useEffect(()=>{
    if(!unavailable||!fallbackRef.current)return;
    const c=fallbackRef.current;c.width=raster.canvas.width;c.height=raster.canvas.height;c.getContext("2d")?.drawImage(raster.canvas,0,0);
  },[unavailable,raster]);
  return <div className="graphy-3d-preview" style={{minWidth:0}}>
    <div ref={ref} aria-hidden={unavailable||undefined} style={{width:"100%",height:220,overflow:"hidden",position:"relative",display:unavailable?"none":"block"}}/>
    {unavailable?<><canvas ref={fallbackRef} style={{display:"block",width:"100%",height:"auto"}}/><small>Prévia 3D indisponível neste dispositivo. A textura 2D foi preservada.</small></>:<small>Arraste a prévia para orbitar o modelo 3D.</small>}
  </div>;
}
