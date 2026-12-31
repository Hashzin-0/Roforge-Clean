"use client";

import {useEffect,useRef,useState} from "react";
import styles from "./banner-particle-reveal.module.css";
import {useVisualFeature} from "@/lib/use-visual-experience";
import {bannerParticleAt,coverRect,makeBannerParticles,smoothBannerProgress} from "./banner-particles";

const DURATION=2500;

// The image remains the source of truth. Canvas is a temporary decorative layer.
export function BannerParticleReveal({src,priority=false,alt=""}:{src:string;priority?:boolean;alt?:string}) {
 return <BannerRevealInstance key={src} src={src} priority={priority} alt={alt}/>;
}

function BannerRevealInstance({src,priority,alt}:{src:string;priority:boolean;alt:string}) {
 const enabled=useVisualFeature("imageShaders");
 const host=useRef<HTMLSpanElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [ready,setReady]=useState(false);
 const [failed,setFailed]=useState(false);
 const [playing,setPlaying]=useState(false);
 const finished=useRef(false);
 useEffect(()=>{
  if(!enabled||!ready||finished.current||!host.current||!canvas.current)return;
  const el=host.current,layer=canvas.current;
  let active=true,frame=0,visible=false,sampling=false,started=false;
  let source:HTMLImageElement|undefined;
  let observer:IntersectionObserver|undefined;
  const stop=()=>{active=false;cancelAnimationFrame(frame);observer?.disconnect();};
  const finish=()=>{finished.current=true;stop();setPlaying(false);};
  const start=()=>{
   if(!active||!visible||sampling||started||document.hidden)return;
   sampling=true;
   // Anonymous CORS is required only for sampling. The ordinary image still
   // works for hosts that do not permit canvas access.
   const image=new Image();
   source=image;
   image.crossOrigin="anonymous";
   image.onload=()=>{
    if(!active)return;
    if(!visible||document.hidden){sampling=false;return;}
    const rect=el.getBoundingClientRect(),w=rect.width,h=rect.height;
    if(w<1||h<1||!image.naturalWidth||!image.naturalHeight){finish();return;}
    try{
     const sample=document.createElement("canvas");
     const budget=w<600?4200:8500;
     const cols=Math.max(1,Math.round(Math.sqrt(budget*w/h)));
     const rows=Math.max(1,Math.round(budget/cols));
     sample.width=cols;sample.height=rows;
     const ctx=sample.getContext("2d",{willReadFrequently:true});
     const draw=layer.getContext("2d");
     if(!ctx||!draw){finish();return;}
     const fit=coverRect(image.naturalWidth,image.naturalHeight,w,h);
     ctx.drawImage(image,fit.x*cols/w,fit.y*rows/h,fit.width*cols/w,fit.height*rows/h);
     const particles=makeBannerParticles(ctx.getImageData(0,0,cols,rows).data,cols,rows,w,h);
     const dpr=Math.min(window.devicePixelRatio||1,1.5);
     layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);
     draw.setTransform(dpr,0,0,dpr,0,0);
     started=true;setPlaying(true);
     let startTime:number|undefined;
     const tick=(time:number)=>{
      if(!active)return;
      if(document.hidden||!visible){finish();return;}
      startTime??=time;
      const progress=Math.min(1,(time-startTime)/DURATION);
      draw.clearRect(0,0,w,h);
      for(let index=0;index<particles.length;index++){
       const p=particles[index];
       const point=bannerParticleAt(p,progress);
       if(point.alpha<.015)continue;
       draw.globalAlpha=point.alpha;
       draw.fillStyle=p.color;
       draw.fillRect(point.x-point.size/2,point.y-point.size/2,point.size,point.size);
       if(index%37===0&&point.alpha<.98){
        draw.globalCompositeOperation="lighter";
        draw.globalAlpha=point.alpha*.55;
        draw.fillRect(point.x-point.size,point.y-.5,point.size*2,.9);
        draw.fillRect(point.x-.5,point.y-point.size,.9,point.size*2);
        draw.globalCompositeOperation="source-over";
       }
      }
      // Blend into the full-resolution image after the particles settle.
      const blend=smoothBannerProgress((progress-.76)/.24);
      if(blend>0){
       draw.globalAlpha=blend;
       draw.drawImage(image,fit.x,fit.y,fit.width,fit.height);
      }
      draw.globalAlpha=1;
      if(progress<1)frame=requestAnimationFrame(tick);
      else finish();
     };
     frame=requestAnimationFrame(tick);
    }catch{finish();}
   };
   image.onerror=finish;
   image.src=src;
  };
  const visibility=()=>{if(document.hidden&&started)finish();else if(!document.hidden)start();};
  document.addEventListener("visibilitychange",visibility);
  if(typeof IntersectionObserver!=="undefined"){
   observer=new IntersectionObserver(entries=>{
    visible=entries[0]?.isIntersecting??false;
    if(!visible&&started)finish();
    else if(visible)start();
   });
   observer.observe(el);
  }else{visible=true;start();}
  return ()=>{
   stop();
   if(source){source.onload=null;source.onerror=null;}
   document.removeEventListener("visibilitychange",visibility);
   setPlaying(false);
  };
 },[enabled,ready,src]);

 if(failed)return null;
 return <span ref={host} className={styles.root} aria-hidden={alt?undefined:true} data-playing={playing||undefined}>
  {/* Public profile URLs and local object URLs are validated by the upload flow. */}
  {/* eslint-disable-next-line @next/next/no-img-element */}
  <img className={styles.image} src={src} alt={alt} loading={priority?"eager":"lazy"} decoding="async"
   ref={image=>{if(image?.complete&&image.naturalWidth>0)setReady(true);}}
   onLoad={()=>setReady(true)} onError={()=>setFailed(true)}/>
  <canvas className={styles.canvas} ref={canvas} aria-hidden="true"/>
 </span>;
}
