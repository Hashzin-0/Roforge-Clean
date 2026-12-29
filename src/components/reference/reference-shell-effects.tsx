"use client";
import {useEffect,type RefObject} from "react";

export function ReferenceShellEffects({root}:{root:RefObject<HTMLDivElement|null>}){
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,fine=matchMedia("(pointer:fine)").matches;
  const blobs=Array.from(el.querySelectorAll<HTMLElement>("#blob i")),neg=el.querySelector<HTMLElement>("#neg");
  let frame=0,px=0,py=0,x=0,y=0,seen=false;
  const positions=blobs.map(()=>({x:0,y:0}));
  const loop=()=>{
   frame=0;if(document.hidden)return;
   positions.forEach((p,i)=>{const rate=.22-i*.037;p.x+=(x-p.x)*rate;p.y+=(y-p.y)*rate;blobs[i].style.transform=`translate3d(${p.x}px,${p.y}px,0)`;});
   if(neg)neg.style.transform=`translate3d(${x}px,${y}px,0)`;
   frame=requestAnimationFrame(loop);
  };
  const move=(e:PointerEvent)=>{
   if(reduced||!fine||e.pointerType!=="mouse")return;
   px=x;py=y;x=e.clientX;y=e.clientY;
   if(!seen){seen=true;positions.forEach(p=>{p.x=x;p.y=y;});}
   if(blobs[0]){const dx=x-px,dy=y-py,s=Math.min(Math.hypot(dx,dy)/40,.9);blobs[0].style.rotate=Math.atan2(dy,dx)*57.3+"deg";blobs[0].style.scale=`${1+s} ${1-s*.35}`;}
   if(!frame)frame=requestAnimationFrame(loop);
   const hot=!!(e.target as Element)?.closest("a,button,.cd,input,select,.btn,big,.el");
   el.querySelector("#blob")?.classList.toggle("hot",hot);neg?.classList.toggle("on",hot);
   const mag=(e.target as Element)?.closest<HTMLElement>(".mag");
   if(mag){const b=mag.getBoundingClientRect();mag.style.translate=`${(x-b.x-b.width/2)*.3}px ${(y-b.y-b.height/2)*.3}px`;}
  };
  const out=(e:PointerEvent)=>{const mag=(e.target as Element)?.closest<HTMLElement>(".mag");if(mag&&!mag.contains(e.relatedTarget as Node|null))mag.style.translate="";};
  const ripples=new Map<HTMLElement,number>();
  const down=(e:PointerEvent)=>{
   if(reduced)return;
   const ripple=document.createElement("i");ripple.className="rip";ripple.style.left=e.clientX+"px";ripple.style.top=e.clientY+"px";el.appendChild(ripple);ripples.set(ripple,window.setTimeout(()=>{ripple.remove();ripples.delete(ripple);},700));
  };
  const visibility=()=>{
   cancelAnimationFrame(frame);frame=0;
   if(!document.hidden&&fine&&!reduced&&seen)frame=requestAnimationFrame(loop);
  };
  window.addEventListener("pointermove",move,{passive:true});window.addEventListener("pointerover",move,{passive:true});
  window.addEventListener("pointerout",out);window.addEventListener("pointerdown",down);
  document.addEventListener("visibilitychange",visibility);
  return()=>{
   cancelAnimationFrame(frame);
   window.removeEventListener("pointermove",move);window.removeEventListener("pointerover",move);
   window.removeEventListener("pointerout",out);window.removeEventListener("pointerdown",down);
   document.removeEventListener("visibilitychange",visibility);
   ripples.forEach((timer,node)=>{clearTimeout(timer);node.remove();});
   el.querySelectorAll<HTMLElement>(".mag").forEach(node=>node.style.removeProperty("translate"));
  };
 },[root]);
 return <>
  <svg width="0" height="0" style={{position:"absolute"}} aria-hidden="true"><filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="6"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"/></filter></svg>
  <div id="blob" aria-hidden="true"><i/><i/><i/><i/></div><div id="neg" aria-hidden="true"/>
 </>;
}
