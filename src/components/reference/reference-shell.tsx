"use client";
import {lazy,Suspense,useEffect,useRef,type ReactNode} from "react";
import {useVisualExperience} from "@/lib/use-visual-experience";

const Cinematics=lazy(()=>import("./reference-shell-effects").then(m=>({default:m.ReferenceShellEffects})));

export function ReferenceShell({variant,children}:{variant:"home"|"catalog";children:ReactNode}){
 const root=useRef<HTMLDivElement>(null);
 const {motion,gates}=useVisualExperience();
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const scroll=()=>{const bar=el.querySelector<HTMLElement>("#pg");if(bar)bar.style.transform=`scaleX(${scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)})`;};
  window.addEventListener("scroll",scroll,{passive:true});scroll();
  return()=>window.removeEventListener("scroll",scroll);
 },[]);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const reveal=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle("in",e.isIntersecting)),{threshold:.2});
  el.querySelectorAll(".rv").forEach(n=>reveal.observe(n));
  return()=>reveal.disconnect();
 },[]);
 useEffect(()=>{
  const el=root.current;if(!el||!motion)return;
  const titles=Array.from(el.querySelectorAll("h1 i"),(n,i)=>n.animate(
   [{transform:"translateY(105%)"},{transform:"none"}],
   {duration:gates.ambientScene?1200:350,delay:i*(gates.ambientScene?120:40),easing:"cubic-bezier(.16,1,.3,1)",fill:"both"},
  ));
  return()=>titles.forEach(animation=>animation.cancel());
 },[motion,gates.ambientScene]);
 return <div ref={root} className={`rf-${variant==="home"?"home":"catalog"}-reference ready`}>
  <div id="pg" aria-hidden="true"/>
  {gates.ambientScene&&<Suspense fallback={null}><Cinematics root={root}/></Suspense>}
  {children}
 </div>;
}
