"use client";
import {useEffect,useRef,type ReactNode} from "react";
import Link from "next/link";
import {GoogleAuthControl} from "@/components/auth/google-auth-control";

export function ReferenceShell({variant,children}:{variant:"home"|"catalog";children:ReactNode}){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,fine=matchMedia("(pointer:fine)").matches;
  el.classList.add("rf-effects-ready");
  const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
   e.target.classList.toggle("in",e.isIntersecting);
   if(e.isIntersecting){
    const n=e.target.querySelector<HTMLElement>("[data-n]");if(n&&!n.dataset.done){
     n.dataset.done="1";const end=Number(n.dataset.n),start=performance.now();
     const count=()=>{const t=Math.min(1,(performance.now()-start)/1600);n.textContent=Math.round(end*(1-Math.pow(1-t,3))).toLocaleString("pt-BR");if(t<1)requestAnimationFrame(count);};
     if(!reduced)requestAnimationFrame(count);else n.textContent=end.toLocaleString("pt-BR");
    }
   }
  }),{threshold:.2});
  el.querySelectorAll(".rv").forEach(n=>reveal.observe(n));
  const title=el.querySelectorAll("h1 i");
  if(!reduced)title.forEach((n,i)=>n.animate([{transform:"translateY(105%)"},{transform:"none"}],{duration:1200,delay:i*120,easing:"cubic-bezier(.16,1,.3,1)",fill:"both"}));
  const blobs=Array.from(el.querySelectorAll<HTMLElement>("#blob i")),neg=el.querySelector<HTMLElement>("#neg");
  let frame=0,px=0,py=0,x=0,y=0,seen=false;
  const positions=blobs.map(()=>({x:0,y:0}));
  const loop=()=>{
   positions.forEach((p,i)=>{const rate=.22-i*.037;p.x+=(x-p.x)*rate;p.y+=(y-p.y)*rate;blobs[i].style.transform=`translate3d(${p.x}px,${p.y}px,0)`;});
   if(neg)neg.style.transform=`translate3d(${x}px,${y}px,0)`;
   frame=requestAnimationFrame(loop);
  };
  const move=(e:PointerEvent)=>{
   if(reduced||!fine||e.pointerType!=="mouse")return;
   px=x;py=y;x=e.clientX;y=e.clientY;
   if(!seen){seen=true;positions.forEach(p=>{p.x=x;p.y=y;});}
   if(blobs[0]){const dx=x-px,dy=y-py,s=Math.min(Math.hypot(dx,dy)/40,.9);blobs[0].style.rotate=Math.atan2(dy,dx)*57.3+"deg";blobs[0].style.scale=`${1+s} ${1-s*.35}`;}
   const hot=!!(e.target as Element)?.closest("a,button,.cd,input,select,.btn,big,.el");
   el.querySelector("#blob")?.classList.toggle("hot",hot);neg?.classList.toggle("on",hot);
   const mag=(e.target as Element)?.closest<HTMLElement>(".mag");
   if(mag){const b=mag.getBoundingClientRect();mag.style.translate=`${(x-b.x-b.width/2)*.3}px ${(y-b.y-b.height/2)*.3}px`;}
  };
  const out=(e:PointerEvent)=>{const mag=(e.target as Element)?.closest<HTMLElement>(".mag");if(mag&&!mag.contains(e.relatedTarget as Node|null))mag.style.translate="";};
  const down=(e:PointerEvent)=>{
   if(reduced)return;
   const ripple=document.createElement("i");ripple.className="rip";ripple.style.left=e.clientX+"px";ripple.style.top=e.clientY+"px";el.appendChild(ripple);setTimeout(()=>ripple.remove(),700);
  };
  const scroll=()=>{const bar=el.querySelector<HTMLElement>("#pg");if(bar)bar.style.transform=`scaleX(${scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)})`;};
  if(fine&&!reduced&&blobs.length)frame=requestAnimationFrame(loop);
  window.addEventListener("pointermove",move,{passive:true});window.addEventListener("pointerover",move,{passive:true});
  window.addEventListener("pointerout",out);window.addEventListener("pointerdown",down);window.addEventListener("scroll",scroll,{passive:true});
  return()=>{cancelAnimationFrame(frame);reveal.disconnect();el.classList.remove("rf-effects-ready");window.removeEventListener("pointermove",move);window.removeEventListener("pointerover",move);window.removeEventListener("pointerout",out);window.removeEventListener("pointerdown",down);window.removeEventListener("scroll",scroll);};
 },[]);
 return <div ref={root} className={`rf-${variant==="home"?"home":"catalog"}-reference ready`}>
  <svg width="0" height="0" style={{position:"absolute"}} aria-hidden="true"><filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="6"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"/></filter></svg>
  <div id="pg" aria-hidden="true"/><div id="blob" aria-hidden="true"><i/><i/><i/><i/></div><div id="neg" aria-hidden="true"/>
  <ReferenceNav variant={variant}/>
  {children}
 </div>;
}

export function ReferenceNav({variant,detail=false,catalogActive=variant==="catalog"}:{variant:"home"|"catalog";detail?:boolean;catalogActive?:boolean}){
 return <nav aria-label="Navegação principal"><Link href="/" aria-label="Roforge"><b>ROFORGE</b></Link><div>
   <Link href="/catalogo" className={catalogActive?"on":undefined} aria-current={catalogActive?"page":undefined}>{variant==="catalog"||detail?"Catálogo":"Biblioteca"}</Link>
   <GoogleAuthControl inline={detail}/>
   <Link href={variant==="home"?"/#estudio":"/engines?tab=interfaces"}>Editor ao vivo</Link>
  </div></nav>;
}
