"use client";
import {catalogTabHref,readCatalogTab} from "@/lib/catalog-tabs";
import React from "react";
import {Suspense,useLayoutEffect,useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {usePathname,useRouter,useSearchParams} from "next/navigation";
import Link from "next/link";
import {loadCatalogNeighbors} from "@/app/catalogo/cinematic-actions";
import {playCatalogFeedback} from "./catalog-feedback";
import {ArrowLeft,ChevronLeft,ChevronRight} from "lucide-react";
import {useVisualExperience} from "@/lib/use-visual-experience";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";
const loadRoute=()=>import("./catalog-route-extra");

type Motion = "open"|"back"|"next";
type Pending = {layer:HTMLElement;mode:Motion;href:string;returnKey:string;timer:ReturnType<typeof setTimeout>;origin:DOMRect};
const reduced=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="off";
const routeKey=(url:string)=>{const u=new URL(url,location.origin);return u.pathname+u.search;};
const target=()=>document.querySelector<HTMLElement>("[data-cinema-target]");
function RouteSignal({onRoute}:{onRoute:(key:string)=>void}){
 const path=usePathname(),query=useSearchParams();
 const key=path+(query.size?"?"+query.toString():"");
 useEffect(()=>{onRoute(key);},[key,onRoute]);return null;
}
function DetailControls({links,back,current}:{links:string[];back:string;current:string}){
 const i=links.findIndex(h=>routeKey(h)===current);
 const skill=current.startsWith("/catalogo/skill/");
 if(skill&&(i<0||links.length<2))return null;
 return <nav className="rf-detail-sequence" aria-label="Navegação entre recursos">
  {!skill&&<Link href={back} data-cinema-motion="back"><ArrowLeft size={16}/> Voltar à coleção</Link>}
  {i>=0&&<div>
   {i>0&&<Link href={links[i-1]} data-cinema-motion="next"><ChevronLeft size={16}/> Anterior</Link>}
   {i<links.length-1&&<Link href={links[i+1]} data-cinema-motion="next">Próximo <ChevronRight size={16}/></Link>}
  </div>}
 </nav>;
}
export function CatalogMotion({children}:{children:React.ReactNode}){
 const router=useRouter(),pending=useRef<Pending|null>(null),current=useRef("");
 const {gates,preferences}=useVisualExperience();
 const extra=useLazyVisualModule(gates.routeCinema,loadRoute);
 const depth=gates.cardDepth,cardFeedback=gates.cardFeedback,balanced=preferences.mode==="balanced";
 const context=useRef<{links:string[];back:string}>({links:[],back:"/catalogo"});
 const [portal,setPortal]=useState<{node:HTMLElement;key:string;links:string[];back:string}|null>(null);
 const observer=useRef<MutationObserver|null>(null);
 const routeHandler=useRef<(key:string)=>void>(()=>{});
 useLayoutEffect(()=>{
  const layers=new Set<HTMLElement>(),animations=new Set<Animation>();
  const copyLayer=(el:HTMLElement)=>{const result=extra!.makeCatalogFlightLayer(el);layers.add(result.layer);return result;};
  const animate=(el:Element,frames:Keyframe[],options:KeyframeAnimationOptions)=>{
   const a=el.animate(frames,options);animations.add(a);
   const untrack=()=>{animations.delete(a);};
   void a.finished.then(untrack,untrack);return a;
  };
  const drop=(layer:HTMLElement)=>{layer.remove();layers.delete(layer);};
  const clear=()=>{if(pending.current){clearTimeout(pending.current.timer);drop(pending.current.layer);pending.current=null;}};
  const wave=(card:HTMLElement)=>{if(!reduced())extra?.echoCatalogFlight(card,animate);};
  const mountControls=(key:string)=>{
   document.querySelectorAll("[data-rf-sequence-host]").forEach(n=>n.remove());
   const hero=target();
   if(!hero||!key.startsWith("/catalogo/")){setPortal(null);return;}
   const node=document.createElement("div");node.dataset.rfSequenceHost="";hero.appendChild(node);
   const segments=key.split("?")[0].split("/");
   const tab=readCatalogTab(segments[2]);
   const fallback=tab==="all"?"/catalogo":catalogTabHref(tab);
   const known=context.current.links.some(h=>routeKey(h)===key);
   setPortal({node,key,links:known?context.current.links:[],back:known?context.current.back:fallback});
   if(!known){
    const kinds:Record<string,"skill"|"agent"|"mcp"|"api"|"diretriz"|"vault"|"asset"|"jailbreak">={
     skill:"skill",agent:"agent",mcp:"mcp",api:"api",diretriz:"diretriz",vault:"vault",assets:"asset",jailbreak:"jailbreak"
    };
    const kind=kinds[segments[2]],query=new URLSearchParams(key.split("?")[1]??"");
    const slug=query.get("item")??segments.at(-1);
    if(kind&&slug&&slug!==segments[2]){
     void loadCatalogNeighbors({kind,slug:decodeURIComponent(slug)}).then(links=>{
      if(!node.isConnected||current.current!==key||!links.length)return;
      const adapted=links;
      setPortal(old=>old?.node===node?{...old,links:adapted}:old);
     }).catch(()=>{/* Collection navigation remains available. */});
    }
   }
  };
  routeHandler.current=(key:string)=>{
   if(current.current===key)return;
   observer.current?.disconnect();observer.current=null;
   const expectsHero=/^\/catalogo\/(skill|agent|mcp|api|diretriz|vault|jailbreak|plugin)\/[^/?]+/.test(key)
    ||/^\/catalogo\/assets\/[^/?]+\/[^/?]+/.test(key)||new URL(key,location.origin).searchParams.has("item");
   if(expectsHero&&!target()){
    observer.current=new MutationObserver(()=>{
     if(target()){observer.current?.disconnect();observer.current=null;routeHandler.current(key);}
    });
    observer.current.observe(document.body,{childList:true,subtree:true});
    return;
   }
   current.current=key;
   const p=pending.current,hero=target();
   mountControls(key);
   if(!p)return;
   clearTimeout(p.timer);pending.current=null;
   if(!extra||reduced()){drop(p.layer);return;}
   if(p.mode==="back"){
    const card=Array.from(document.querySelectorAll<HTMLElement>("[data-cinema-card]")).find(el=>el.dataset.cinemaHref&&routeKey(el.dataset.cinemaHref)===p.returnKey);
    if(!card){drop(p.layer);return;}
    let b=card.getBoundingClientRect();
    if(b.bottom<0||b.top>innerHeight||b.right<0||b.left>innerWidth){
     card.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});b=card.getBoundingClientRect();
    }
    const animation=animate(p.layer,[
     {transform:"none",opacity:1},
     {transform:"translateY(-14px) rotateY(190deg) scale(.9)",offset:.42,opacity:1},
     {transform:`translate(${b.x-p.origin.x}px,${b.y-p.origin.y}px) rotateY(360deg) scale(${b.width/p.origin.width},${b.height/p.origin.height})`,opacity:.9}
    ],{duration:720,easing:"cubic-bezier(.3,.65,.15,1)",fill:"forwards"});
    animation.onfinish=()=>{drop(p.layer);wave(card);};return;
   }
   if(!hero){drop(p.layer);return;}
   const b=hero.getBoundingClientRect();
   if(p.mode==="next"){
    drop(p.layer);
    const fresh=copyLayer(hero);
    const a=animate(fresh.layer,[{transform:"rotateY(-90deg)",opacity:.9},{transform:"rotateY(0)",opacity:0}],
      {duration:410,easing:"cubic-bezier(.2,.7,.2,1)",fill:"forwards"});
    a.onfinish=()=>drop(fresh.layer);
   }else{
    const a=animate(p.layer,[{transform:"translateY(-10px) rotateX(4deg)",opacity:1},
     {transform:`translate(${b.x-p.origin.x}px,${b.y-p.origin.y}px) scale(${b.width/p.origin.width},${b.height/p.origin.height})`,opacity:0}],
     {duration:610,easing:"cubic-bezier(.16,1,.3,1)",fill:"forwards"});
    a.onfinish=()=>drop(p.layer);
   }
   const siblings=hero.parentElement?Array.from(hero.parentElement.children):[];
   const after=siblings.slice(siblings.indexOf(hero)+1);
   after.filter(el=>!el.hasAttribute("data-rf-sequence-host")).slice(0,12).forEach((el,i)=>{
    animate(el,[{opacity:0,translate:"0 12px"},{opacity:1,translate:"0 0"}],
     {duration:430,delay:80+i*38,easing:"ease-out",fill:"backwards"});
   });
  };
  const navigate=(href:string,mode:Motion,source:HTMLElement)=>{
   clear();playCatalogFeedback(mode);
   if(mode==="open"){
    const list=source.closest("[data-cinema-list]");
    const links=list?Array.from(list.querySelectorAll<HTMLElement>("[data-cinema-card][data-cinema-href]")).map(el=>el.dataset.cinemaHref!).filter(Boolean):[href];
    context.current={links:Array.from(new Set(links)),back:location.pathname+location.search};
    try{sessionStorage.setItem("rf-cinema-sequence",JSON.stringify(context.current));}catch{/* Storage is optional. */}
   }
   if(!extra||reduced()){router.push(href,{scroll:mode!=="back"&&!source.closest("[data-cinema-drawer]")});return;}
   const {layer,box}=copyLayer(source);
   const timer=setTimeout(clear,10000);
   pending.current={layer,origin:box,mode,href,returnKey:routeKey(location.href),timer};
   const a=animate(layer,mode==="next"?
    [{transform:"rotateY(0)"},{transform:"rotateY(90deg)",opacity:.95}]:
    [{transform:"none",opacity:1},{transform:"translateY(-12px) rotateX(5deg) scale(1.02)",opacity:1}],
    {duration:mode==="next"?350:190,easing:"ease-out",fill:"forwards"});
   if(mode==="next")a.onfinish=()=>{if(pending.current?.layer===layer)router.push(href,{scroll:!source.closest("[data-cinema-drawer]")});};
   else router.push(href,{scroll:mode!=="back"&&!source.closest("[data-cinema-drawer]")});
  };
  const click=(e:MouseEvent)=>{
   if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const link=(e.target as Element|null)?.closest<HTMLAnchorElement>("a[data-cinema-motion]");
   if(!link||link.target||link.origin!==location.origin)return;
   const mode=link.dataset.cinemaMotion as Motion;
   const source=mode==="open"?link.closest<HTMLElement>("[data-cinema-card]"):target();
   if(!source)return;
   e.preventDefault();e.stopPropagation();navigate(link.getAttribute("href")!,mode,source);
  };
  const custom=(e:Event)=>{
   const detail=(e as CustomEvent<{href:string;mode:Motion}>).detail,source=target();
   if(source&&detail)navigate(detail.href,detail.mode,source);
  };
  let frame=0;
  // Keep navigation audio with the flight transition. Other actions get a local impulse.
  const detailPulse=(event:MouseEvent|KeyboardEvent)=>{
   if(!(event.target instanceof Element)||!location.pathname.startsWith("/catalogo/")||document.querySelector(".skill-detail-page"))return;
   const control=event.target.closest<HTMLElement>("button,a[href],summary");
   if(!control||control.matches("[disabled],[aria-disabled=true],[data-cinema-motion]"))return;
   const scope=control.closest(".adaptive-detail-content,.skill-detail-inner,main.site-shell:has(> .site-hero--detail)");
   if(reduced())return;
   if(!scope||control.closest("nav:not(.skill-tabs-nav),header,footer"))return;
   const tab=control.matches('[role="tab"]');
   if(event instanceof KeyboardEvent&&(!tab||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(event.key)))return;
   const node=event instanceof KeyboardEvent&&document.activeElement instanceof HTMLElement?document.activeElement:control;
   playCatalogFeedback(tab?"next":control.matches("summary[open]")?"back":"open");
   if(!cardFeedback)return;
   animate(node,[
    {scale:"1",boxShadow:"0 0 0 0 #ff8a4066"},
    {scale:".96",boxShadow:"0 0 0 3px #ff8a4088",offset:.2},
    {scale:"1.025",boxShadow:"0 0 0 7px #ff8a4022",offset:.55},
    {scale:"1",boxShadow:"0 0 0 10px #ff8a4000"}
   ],{duration:410,easing:"ease-out"});
   const art=scope.querySelector(".skill-hero-orbit-inner,.catalog-detail-art span");
   if(art)animate(art,[{rotate:"y 0deg"},{rotate:"y 360deg"}],{duration:690,easing:"cubic-bezier(.2,.75,.25,1)"});
  };
  document.addEventListener("click",detailPulse,true);
  document.addEventListener("keydown",detailPulse);
  let active:HTMLElement|null=null;
  const move=(e:PointerEvent)=>{
   if(!depth||e.pointerType!=="mouse"||reduced())return;
   const el=(e.target as Element|null)?.closest<HTMLElement>(".rf-surface,.studio-hero,.catalog-studio,[data-cinema-target]");
   if(el!==active){
    cancelAnimationFrame(frame);
    if(active)for(const v of ["--rf-rx","--rf-ry","--rf-glint-x","--rf-glint-y","--rf-shift-x","--rf-shift-y","--rf-light-x"])active.style.removeProperty(v);
    active=el??null;
   }
   if(!el)return;
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
    const b=el.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y=Math.max(0,Math.min(1,(e.clientY-b.top)/b.height));
    el.style.setProperty("--rf-rx",((.5-y)*(balanced?4.5:7))+"deg");el.style.setProperty("--rf-ry",((x-.5)*(balanced?6:9))+"deg");
    el.style.setProperty("--rf-glint-x",x*100+"%");el.style.setProperty("--rf-glint-y",y*100+"%");
    el.style.setProperty("--rf-shift-x",(x-.5)*12+"px");el.style.setProperty("--rf-shift-y",(y-.5)*9+"px");el.style.setProperty("--rf-light-x",x*100+"%");
   });
  };
  const leave=()=>{cancelAnimationFrame(frame);if(active)for(const v of ["--rf-rx","--rf-ry","--rf-glint-x","--rf-glint-y","--rf-shift-x","--rf-shift-y","--rf-light-x"])active.style.removeProperty(v);active=null;};
  const pop=()=>{
   clear();const hero=target();if(!extra||!hero||reduced())return;
   const {layer,box}=copyLayer(hero),timer=setTimeout(clear,10000);
   pending.current={layer,origin:box,mode:"back",href:location.pathname+location.search,returnKey:current.current,timer};
  };
  if(depth){document.addEventListener("pointermove",move,{passive:true});document.addEventListener("pointerleave",leave);}
  try{const saved=sessionStorage.getItem("rf-cinema-sequence");if(saved)context.current=JSON.parse(saved) as typeof context.current;}catch{/* Storage is optional. */}
  document.addEventListener("click",click,true);document.addEventListener("cinema:navigate",custom);window.addEventListener("popstate",pop);
  routeHandler.current(routeKey(location.href));
  return()=>{
   const next=pending.current;
   document.removeEventListener("click",detailPulse,true);document.removeEventListener("keydown",detailPulse);
   clear();animations.forEach(a=>a.cancel());layers.forEach(drop);observer.current?.disconnect();leave();
   document.removeEventListener("pointermove",move);document.removeEventListener("pointerleave",leave);
   document.removeEventListener("click",click,true);document.removeEventListener("cinema:navigate",custom);window.removeEventListener("popstate",pop);
   if(next?.mode==="next"&&routeKey(location.href)===next.returnKey)router.push(next.href);
  };
 },[router,extra,depth,cardFeedback,balanced]);
 return <><Suspense fallback={null}><RouteSignal onRoute={key=>routeHandler.current(key)}/></Suspense>{children}
  {portal&&createPortal(<DetailControls links={portal.links} back={portal.back} current={portal.key}/>,portal.node)}
 </>;
}
