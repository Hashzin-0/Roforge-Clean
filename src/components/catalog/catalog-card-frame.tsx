"use client";
import {CatalogLazyArt} from "./catalog-lazy-art";
import React from "react";
import {useEffect,useLayoutEffect,useState,type CSSProperties,type ReactNode,type MouseEvent,type KeyboardEvent} from "react";
import {ArrowUpRight,UserRound} from "lucide-react";
import Link from "next/link";
import {catalogAuthorLinks} from "@/lib/catalog-author-links";
import {catalogPresentationUrl} from "./catalog-presentation";
import {sealContour,roundedPolygon} from "./contour-geometry";
import {useVisualFeature} from "@/lib/use-visual-experience";
import {useCardTilt} from "./use-card-tilt";
import {CatalogCardPreview,type CatalogCardPresentation} from "./catalog-card-preview";

type Props={children:ReactNode;seals?:ReactNode;rail?:ReactNode;href?:string;presentation?:CatalogCardPresentation;
 className?:string;tabIndex?:number;onClick?:(event:MouseEvent<HTMLElement>)=>void;onKeyDown?:(event:KeyboardEvent<HTMLElement>)=>void};
/** The outline follows the actual size and position of the seal group. */
export function CatalogCardFrame({children,seals,rail,href,presentation,className="",tabIndex,onClick,onKeyDown}:Props){
 const tilt=useCardTilt(7),depth=useVisualFeature("cardDepth");
 const root=tilt.ref;
 const [frame,setFrame]=useState<{path:string;imagePath:string;width:number;height:number}>();
 useLayoutEffect(()=>{
  const el=root.current;if(!el)return;
  const seal=el.querySelector<HTMLElement>(".rf-seals");
  const side=el.querySelector<HTMLElement>(".rf-card-side");
  const tags=el.querySelector<HTMLElement>(".rf-preview-tags");
  const measure=()=>{
   const w=el.offsetWidth,h=el.offsetHeight;if(!w||!h)return;
   let path=sealContour(w,h,seal?{left:seal.offsetLeft,right:seal.offsetLeft+seal.offsetWidth,bottom:seal.offsetTop+seal.offsetHeight}:undefined);
   let imagePath=path;
   if(side&&seal){
    const top=side.offsetTop-6,bottom=Math.min(h-9,side.offsetTop+side.offsetHeight+6);
    const left=36,notch=49,sl=seal.offsetLeft-8,sr=seal.offsetLeft+seal.offsetWidth+8,depth=seal.offsetTop+seal.offsetHeight+7;
    const tagLeft=tags?w-1-tags.offsetWidth-12:w-1;
    const base=[{x:left,y:1},{x:sl-6,y:1},{x:sl+2,y:depth},{x:sr-2,y:depth},{x:sr+4,y:1},{x:w-1,y:1}];
    const corner=tags?[{x:w-1,y:h-37},{x:tagLeft+7,y:h-37},{x:tagLeft,y:h-28},{x:tagLeft,y:h-1}]:[{x:w-1,y:h-1}];
    const rest=[{x:left,y:h-1},{x:left,y:bottom+5},{x:notch,y:bottom-3},{x:notch,y:top+5},{x:left,y:top-3}];
    const points=[...base,...corner,...rest];
    const radii:number[]=points.map(p=>p.x===notch?2:p.x===w-1?8:5);
    radii[0]=22;
    path=roundedPolygon(points,radii);
    const imagePoints=[{x:left+46,y:1},...base.slice(1),...corner,...rest,{x:left,y:47},{x:left+46,y:47}];
    imagePath=roundedPolygon(imagePoints,[5,...radii.slice(1),5,22]);
   }
   setFrame(old=>old?.path===path&&old.imagePath===imagePath?old:{path,imagePath,width:w,height:h});
  };
  measure();const observer=new ResizeObserver(measure);observer.observe(el);if(seal)observer.observe(seal);if(side)observer.observe(side);if(tags)observer.observe(tags);
  return()=>observer.disconnect();
 },[root]);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){el.dataset.cardVisible="true";observer.disconnect();}},{threshold:.08});
  observer.observe(el);return()=>observer.disconnect();
 },[root]);
 const {profile,destination}=catalogAuthorLinks(presentation?.author,presentation?.authorUrl,presentation?.githubUrl);
 const style=frame?{"--card-contour":`path("${frame.path}")`,"--card-image-contour":`path("${frame.imagePath}")`} as CSSProperties:undefined;
 const avatar=catalogPresentationUrl(presentation?.avatarUrl);
 const author=presentation?.author;
 const initials=author?.trim().split(/\s+/).slice(0,2).map(word=>word[0]?.toUpperCase()).join("");
 return <article ref={root} className={`catalog-card contour-card rf-surface ${frame?"contour-card-ready":""} ${presentation?"rf-presented-card":""} ${rail?"rf-notched-card":""} ${className}`} style={style}
  data-cinema-card={href?"":undefined} data-cinema-href={href} tabIndex={tabIndex} onClick={onClick} onKeyDown={onKeyDown}
  onPointerMove={tilt.move} onPointerLeave={tilt.leave}
  onPointerDown={e=>{if((e.target as Element).closest("a,button"))return;const el=e.currentTarget;if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&document.documentElement.dataset.motion!=="off"){
   el.animate([{scale:"1"},{scale:".985",offset:.25},{scale:"1"}],{duration:320,easing:"cubic-bezier(.2,.8,.2,1)"});
  }}}>
  {frame&&<>{depth&&<span className="rf-surface-depth" aria-hidden="true"/>}<svg className="rf-surface-outline" viewBox={`0 0 ${frame.width} ${frame.height}`} preserveAspectRatio="none" aria-hidden="true"><path d={frame.path}/></svg></>}
  {rail&&author&&<div className="rf-card-owner rf-card-owner-link">
   {profile?<><Link href={profile} onClick={e=>e.stopPropagation()} aria-label={"Perfil de "+author}>
    <span className="rf-card-owner-avatar">{avatar?<CatalogLazyArt src={avatar} kind="avatar" fallback={initials||<UserRound size={18}/>}/>:initials||<UserRound size={18}/>}</span>
   </Link><Link href={profile} onClick={e=>e.stopPropagation()} className="rf-card-owner-name">{author}</Link></>:
   <><span className="rf-card-owner-avatar">{avatar?<CatalogLazyArt src={avatar} kind="avatar" fallback={initials||<UserRound size={18}/>}/>:initials||<UserRound size={18}/>}</span><span className="rf-card-owner-name">{author}</span></>}
  </div>}
  {seals}
  {rail&&<aside className="rf-card-side">{rail}</aside>}
  {presentation&&<CatalogCardPreview presentation={presentation} href={href} interactive={!onClick} fullBleed={!!rail}/>}
  {presentation?.githubUrl&&destination&&<a className="rf-card-source" href={destination} target="_blank" rel="noopener noreferrer" aria-label="Abrir rede pública ou GitHub" title="Abrir rede pública ou GitHub" onClick={e=>e.stopPropagation()}><ArrowUpRight size={15}/></a>}
  {children}
 </article>;
}
