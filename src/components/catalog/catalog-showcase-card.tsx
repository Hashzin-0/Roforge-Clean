"use client";
import {CatalogFeedbackBeam} from "./catalog-feedback-beam";
import {useId,useLayoutEffect,useEffect,useRef,useState,useImperativeHandle,type Ref,type CSSProperties,type MouseEvent,type ReactNode} from "react";
import Link from "next/link";
import {ArrowUpRight,Layers3,UserRound,Box,Braces,Bot,BookOpen} from "lucide-react";
import {CatalogSignalIcon} from "./catalog-signal-icon";
import {ResourceSeals,ResourceSignals} from "./resource-seals";
import {catalogPresentationTags,catalogPresentationUrl} from "./catalog-presentation";
import {showcaseContour,type ShowcaseGeometry} from "./showcase-contour";
import {useCardTilt} from "./use-card-tilt";
import {playCatalogFeedback} from "./catalog-feedback";
import {catalogAuthorLinks} from "@/lib/catalog-author-links";
import type {ShelfPreview} from "@/lib/catalog-shelf-pagination";

export function CatalogShowcaseCard({item,kind,favorite,onFavorite,onOpen}:{item:ShelfPreview;kind:string;favorite:boolean;onFavorite:()=>void;onOpen:(e:MouseEvent<HTMLElement>)=>void}){
 const tilt=useCardTilt(5),root=tilt.ref;
 const [geometry,setGeometry]=useState<ShowcaseGeometry>();
 const [feedback,setFeedback]=useState<{message:string;previous:string;color:string;sequence:number}|null>(null);
 const [selectedTag,setSelectedTag]=useState<string>();
 const tagPress=useRef<Animation|null>(null);
 const [slots,setSlots]=useState(1);
 const filterId="goo"+useId().replace(/[^a-zA-Z0-9]/g,"");
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),pending=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const sequence=useRef(0);
 const tags=catalogPresentationTags(item.displayTags??item.tags??[]);
 const artwork=catalogPresentationUrl(item.previewUrl),avatar=catalogPresentationUrl(item.avatarUrl);
 const {profile,destination}=catalogAuthorLinks(item.author,item.authorUrl,item.sourceUrl);
 const key=item.resourceKey??(item.submissionId?"community:"+item.submissionId:undefined);
 const author=item.author??"Autor não informado";
 const initials=author.split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join("");
 const Glyph=kind==="assets"?Box:kind==="apis"||kind==="mcps"?Braces:kind==="agents"?Bot:kind==="directives"?BookOpen:Layers3;
 useLayoutEffect(()=>{
  const el=root.current;if(!el)return;
  const seal=el.querySelector<HTMLElement>(".rf-showcase-seals"),tag=el.querySelector<HTMLElement>(".rf-showcase-tags"),rail=el.querySelector<HTMLElement>(".rf-showcase-rail");
  const measure=()=>{
   const w=el.offsetWidth,h=el.offsetHeight;if(!w||!h)return;
   // Reserve the right inset and the sloping edge of the recess.
   setSlots(Math.max(1,Math.floor((w/2-31+3)/31)));
   el.style.setProperty("--owner-inset",((seal?.offsetWidth??0)+35)+"px");
   const g=showcaseContour(w,h,seal?.offsetWidth??0,tag?.offsetWidth??0,rail?.offsetTop??65,(rail?.offsetTop??65)+(rail?.offsetHeight??0));
   setGeometry(old=>old?.outline===g.outline&&old.art===g.art?old:g);
  };
  measure();const observer=new ResizeObserver(measure);[el,seal,tag,rail].forEach(n=>{if(n)observer.observe(n);});
  return()=>observer.disconnect();
 },[root,destination,tags.length]);
 useEffect(()=>()=>{clearTimeout(timer.current);clearTimeout(pending.current);tagPress.current?.cancel();},[]);
 function respond(message:string,color:string){
  clearTimeout(pending.current);
  pending.current=setTimeout(()=>{
   const n=++sequence.current;
   setFeedback(old=>({message,previous:old?.message??"",color,sequence:n}));
   clearTimeout(timer.current);
   timer.current=setTimeout(()=>setFeedback(null),2800);
   if(document.documentElement.dataset.motion!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    root.current?.animate([{translate:"0 0"},{translate:"-2px 1px",offset:.15},{translate:"2px -1px",offset:.3},{translate:"0 0"}],{duration:420,easing:"ease-out"});
   }
  },75);
 }
 const style=geometry?{"--showcase-outline":`path("${geometry.outline}")`,"--card-contour":`path("${geometry.outline}")`,"--showcase-art":`path("${geometry.art}")`,"--tag-cut":geometry.tagCut+"px"} as CSSProperties:undefined;
 const avatarNode=<span className="rf-showcase-avatar" data-card-field="avatar" data-card-value={avatar??(initials||"default")}>{avatar?<img src={avatar} alt=""/>:initials||<UserRound size={20}/>}</span>;
 const stop=(e:MouseEvent)=>e.stopPropagation();
 const nameNode=<span className="rf-showcase-author-name" data-card-field="author">{author}</span>;
 const profileNode=<div className="rf-showcase-owner">{profile?<><Link href={profile} onClick={stop} aria-label={"Perfil de "+author}>{avatarNode}</Link><Link href={profile} onClick={stop}>{nameNode}</Link></>:<>{avatarNode}{nameNode}</>}</div>;
 return <div className="rf-showcase-wrap" style={{"--rf-feedback-color":feedback?.color??"#ff9a4d"} as CSSProperties}>
  <article ref={root} className="rf-showcase-card" style={style} tabIndex={0} data-cinema-card="" data-cinema-href={item.href}
   onClick={onOpen} onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==="Enter"||e.key===" ")){e.preventDefault();e.currentTarget.click();}}}
   onPointerMove={tilt.move} onPointerLeave={tilt.leave}>
   <div className="rf-showcase-base"/>
   <div className="rf-showcase-art" aria-hidden="true">
    {artwork?<img src={artwork} alt=""/>:<div className="rf-showcase-illustration"><i/><i/><i/><Glyph size={66} strokeWidth={1}/></div>}
    <span className="rf-showcase-shade"/>
   </div>
   {geometry&&<svg className="rf-surface-outline rf-showcase-outline" viewBox={`0 0 ${geometry.width} ${geometry.height}`} preserveAspectRatio="none" aria-hidden="true"><path d={geometry.outline}/></svg>}
   {profileNode}
   <div className="rf-showcase-seals" onClick={stop}><ResourceSeals slots={slots} verified={item.auditStatus==="no-static-indicators"} origin={item.origin} availability={item.availability}/></div>
   <aside className="rf-showcase-rail" onClick={stop}>
    {key&&<ResourceSignals href={item.href} resourceKey={key} submissionId={item.submissionId} metrics={item.metrics}
     available={!item.availability||item.availability==="available"} namespace={kind==="assets"?"v3.5":"v3"} compact onFeedback={respond}/>}
    <button type="button" className="rf-showcase-favorite" aria-label={favorite?"Remover dos favoritos":"Adicionar aos favoritos"} aria-pressed={favorite}
     onClick={()=>{onFavorite();playCatalogFeedback("hype");respond(favorite?"Favorito removido":"Favorito salvo neste dispositivo","#f5d47b");}}><CatalogSignalIcon signal="favorite" size={15} filled={favorite}/></button>
   </aside>
   <h3 className="rf-showcase-title" data-card-field="title">{item.title}</h3>
   {destination&&<a className="rf-showcase-source" href={destination} target="_blank" rel="noopener noreferrer" title="Abrir rede pública ou GitHub" aria-label="Abrir rede pública ou GitHub" onClick={stop}><ArrowUpRight size={16}/></a>}
   <div className="rf-showcase-tags" aria-label="Tags">{tags.slice(0,3).map(t=><button className="rf-showcase-tag" type="button" data-card-field="tag" key={t} title={t} aria-pressed={selectedTag===t}
    onClick={event=>{
     event.stopPropagation();setSelectedTag(old=>old===t?undefined:t);
     tagPress.current?.cancel();
     if(document.documentElement.dataset.motion==="off"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
     const rim=event.currentTarget.querySelector<HTMLElement>(".rf-tag-strike");
     if(rim)tagPress.current=rim.animate([
      {clipPath:"polygon(0 0, 0 0, 0 100%, 0 100%)",opacity:1},
      {clipPath:"polygon(0 0, 100% 0, 100% 100%, 0 100%)",opacity:1,offset:.41},
      {clipPath:"polygon(100% 0, 100% 0, 100% 100%, 100% 100%)",opacity:.38},
     ],{duration:525,easing:"cubic-bezier(.16,.72,.21,1)"});
    }}><span>{t}</span><i className="rf-tag-strike" aria-hidden="true"/></button>)}{tags.length>3&&<span className="rf-showcase-tag-overflow" data-card-field="tag-overflow" data-card-value={tags.slice(3).join(", ")} title={tags.slice(3).join(", ")}>+{tags.length-3}</span>}</div>
   {feedback&&<div key={feedback.sequence} className="rf-showcase-wave" aria-hidden="true"><i/><i/><i/></div>}
  </article>
  <div className={"rf-showcase-feedback"+(feedback?" active":"")}><svg width="0" height="0" aria-hidden="true" style={{position:"absolute"}}><filter id={filterId}><feGaussianBlur stdDeviation="3" result="blur"/><feColorMatrix in="blur" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7" result="goo"/><feBlend in="SourceGraphic" in2="goo"/></filter></svg>
   <div className="rf-beam-visual" aria-hidden="true">{feedback&&<CatalogFeedbackBeam key={feedback.sequence} filterId={filterId} message={feedback.message} previous={feedback.previous}/>}</div>
   <span className="rf-showcase-sr" role="status" aria-live="polite">{feedback?.message??""}</span>
  </div>
 </div>;
}

export function ShowcaseTilt({children,elementRef}:{children:ReactNode;elementRef?:Ref<HTMLDivElement>}){
 const tilt=useCardTilt(3);
 useImperativeHandle(elementRef,()=>tilt.ref.current as HTMLDivElement);
 return <div ref={tilt.ref as React.RefObject<HTMLDivElement|null>} className="reference-dialog-face rf-showcase-holographic"
  onPointerMove={tilt.move} onPointerLeave={tilt.leave}>{children}</div>;
}
