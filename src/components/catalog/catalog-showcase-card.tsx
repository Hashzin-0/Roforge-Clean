"use client";
import {officialCatalogLabel,isVerifiedCatalogResource} from "@/lib/catalog-verification";
import {CatalogLazyArt} from "./catalog-lazy-art";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";
import {useVisualFeature} from "@/lib/use-visual-experience";
import {useId,useLayoutEffect,useEffect,useRef,useState,useImperativeHandle,type Ref,type CSSProperties,type MouseEvent,type ReactNode} from "react";
import Link from "next/link";
import {Slingshot} from "@/components/ui/Slingshot";
import {ArrowUpRight,Layers3,UserRound,Box,Braces,Bot,BookOpen} from "lucide-react";
import {CatalogChipQueue} from "./catalog-chip-queue";
import {CatalogSignalIcon} from "./catalog-signal-icon";
import {ResourceSeals,ResourceSignals} from "./resource-seals";
import {catalogPresentationTags,catalogPresentationUrl} from "./catalog-presentation";
import {interpolateTagWidth,showcaseContour} from "./showcase-contour";
import {useCardTilt} from "./use-card-tilt";
import {playCatalogFeedback} from "./catalog-feedback";
import {catalogAuthorLinks} from "@/lib/catalog-author-links";
import type {ShelfPreview} from "@/lib/catalog-shelf-pagination";

const loadBeam=()=>import("./catalog-feedback-beam").then(mod=>mod.CatalogFeedbackBeam);

export function CatalogShowcaseCard({item,kind,favorite,onFavorite,onOpen}:{item:ShelfPreview;kind:string;favorite:boolean;onFavorite:()=>void;onOpen:(e:MouseEvent<HTMLElement>)=>void}){
 const tilt=useCardTilt(5),root=tilt.ref;
 const outline=useRef<SVGPathElement>(null),flare=useRef<SVGPathElement>(null);
 const measured=useRef<{width:number;target:number;current:number;frame:number}|null>(null);

 const [feedback,setFeedback]=useState<{message:string;previous:string;color:string;sequence:number}|null>(null);
 const spectacle=useVisualFeature("cardFeedback");
 const Beam=useLazyVisualModule(spectacle&&!!feedback,loadBeam);
 const shake=useRef<Animation|undefined>(undefined);
 const feedbackFxAllowed=useRef(spectacle);
 const [slots,setSlots]=useState({seals:1,tags:3});
 const token=useId().replace(/[^a-zA-Z0-9]/g,"");
 const filterId="goo"+token,bodyClip="surface"+token,artClip="art"+token;
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),pending=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const sequence=useRef(0);
 const cardIdentity=item.resourceKey??item.href;
 const previousIdentity=useRef(cardIdentity);
 useLayoutEffect(()=>{
  if(previousIdentity.current===cardIdentity)return;
  previousIdentity.current=cardIdentity;
  clearTimeout(timer.current);clearTimeout(pending.current);
  shake.current?.cancel();shake.current=undefined;
  setFeedback(null);
 },[cardIdentity]);
 const tags=catalogPresentationTags(item.displayTags??item.tags??[]);
 const artwork=catalogPresentationUrl(item.previewUrl),avatar=catalogPresentationUrl(item.avatarUrl);
 const {profile,destination}=catalogAuthorLinks(item.author,item.authorUrl,item.sourceUrl);
 const key=item.resourceKey??(item.submissionId?"community:"+item.submissionId:undefined);
 const author=item.author??"Autor não informado";
 const initials=author.split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join("");
 const Glyph=kind==="assets"?Box:kind==="apis"||kind==="mcps"?Braces:kind==="agents"?Bot:kind==="directives"?BookOpen:Layers3;
 // Render a real skin on the server; measurement refines it before the
 // hydrated frame instead of creating the border only after hydration.
 const sealCount=Number(Boolean(item.origin))+Number(item.auditStatus==="no-static-indicators"||isVerifiedCatalogResource(item))+Number(Boolean(item.availability&&item.availability!=="available"));
 const firstTagWidth=tags.length?tags.slice(0,3).reduce((n,tag)=>n+Math.min(tag.length,18)*5.5+17,0)+(tags.length>3?26:0):0;
 const initial=showcaseContour(332,300,sealCount?28:0,Math.min(225,firstTagWidth),64,key?259:94);
 useLayoutEffect(()=>{
  const el=root.current;if(!el)return;
  const seal=el.querySelector<HTMLElement>(".rf-showcase-seals"),tag=el.querySelector<HTMLElement>(".rf-showcase-tags"),rail=el.querySelector<HTMLElement>(".rf-showcase-rail");
  let pulse:Animation|undefined;
  const mobile=matchMedia("(max-width: 720px)");
  let metrics={width:0,height:0,seals:0,sealInset:17,railTop:0,railBottom:0,compact:false};
  const draw=(tagWidth:number)=>{
   const {width,height,seals,sealInset,railTop,railBottom,compact}=metrics;
   if(!width||!height)return;
   const g=showcaseContour(width,height,seals,tagWidth,railTop,railBottom,sealInset,compact);
   outline.current?.setAttribute("d",g.outline);
   flare.current?.setAttribute("d",g.tagEdge);
   el.style.setProperty("--showcase-outline",`path("${g.outline}")`);
   el.style.setProperty("--showcase-art",`path("${g.art}")`);
   el.style.setProperty("--tag-cut",g.tagCut+"px");
   el.dataset.tagNotchWidth=String(tagWidth);
  };
  const resize=(incoming?:number)=>{
   const w=metrics.width;if(!w)return;
   const target=tag?.offsetWidth??0;
   const previous=measured.current;
   const from=incoming??(previous?.width===w?previous.current:target);
   const reserve=metrics.compact?43:92;
   if(incoming===undefined&&previous?.width===w&&previous.target===target&&(previous.frame||previous.current===target)){
    draw(previous.current);return;
   }
   if(previous)cancelAnimationFrame(previous.frame);
   const state={width:w,target,current:from,frame:0};
   measured.current=state;
   if(Math.abs(from-target)<1||!spectacle){
    state.current=target;draw(target);return;
   }
   const start=performance.now();
   pulse?.cancel();
   pulse=flare.current?.animate([{opacity:0},{opacity:1,offset:.17},{opacity:.8,offset:.53},{opacity:0}],{duration:590,easing:"ease-out"});
   const tick=(now:number)=>{
    const progress=Math.min(1,(now-start)/590);
    state.current=interpolateTagWidth(from,target,progress,Math.max(0,w-reserve,target));
    draw(state.current);
    state.frame=progress<1?requestAnimationFrame(tick):0;
   };
   draw(from);state.frame=requestAnimationFrame(tick);
  };
  const measure=()=>{
   const w=el.offsetWidth,h=el.offsetHeight;if(!w||!h)return;
   const railTop=rail?.offsetTop??65;
   // Grid and list share mounted cards; inspect the current ancestor on resize.
   const compact=mobile.matches&&!!el.closest(".rf-double-grid");
   const sealWidth=seal?.offsetWidth??0;
   metrics={width:w,height:h,seals:sealWidth,sealInset:seal?w-seal.offsetLeft-sealWidth:17,
    railTop,railBottom:railTop+(rail?.offsetHeight??0),compact};
   outline.current?.ownerSVGElement?.setAttribute("viewBox",`0 0 ${w} ${h}`);
   const layout={seals:Math.max(1,Math.floor((w/2-31+3)/31)),tags:compact&&w<180?2:3};
   setSlots(old=>old.seals===layout.seals&&old.tags===layout.tags?old:layout);
   el.style.setProperty("--owner-inset",((seal?.offsetWidth??0)+35)+"px");
   resize();
  };
  const onTab=(event:Event)=>{
   const prior=(event as CustomEvent<number>).detail;
   if(Number.isFinite(prior))resize(Math.max(0,Math.min(metrics.width-(metrics.compact?43:92),prior)));
  };
  el.addEventListener("rf-tag-notch-carry",onTab);
  el.addEventListener("rf-tag-queue-rotated",measure);
  measure();const observer=new ResizeObserver(measure);[el,seal,tag,rail].forEach(n=>{if(n)observer.observe(n);});
  return()=>{
   observer.disconnect();el.removeEventListener("rf-tag-notch-carry",onTab);el.removeEventListener("rf-tag-queue-rotated",measure);
   if(measured.current){cancelAnimationFrame(measured.current.frame);measured.current.frame=0;}
   pulse?.cancel();
  };
 },[root,destination,tags.length,spectacle]);
 useEffect(()=>()=>{clearTimeout(timer.current);clearTimeout(pending.current);},[]);
 useLayoutEffect(()=>{
  feedbackFxAllowed.current=spectacle;
  return()=>{feedbackFxAllowed.current=false;shake.current?.cancel();shake.current=undefined;};
 },[spectacle]);
 function respond(message:string,color:string){
  clearTimeout(pending.current);
  const show=()=>{
   const n=++sequence.current;
   setFeedback(old=>({message,previous:old?.message??"",color,sequence:n}));
   clearTimeout(timer.current);
   timer.current=setTimeout(()=>setFeedback(null),2800);
   if(feedbackFxAllowed.current){
    shake.current?.cancel();shake.current=root.current?.animate([{translate:"0 0"},{translate:"-2px 1px",offset:.15},{translate:"2px -1px",offset:.3},{translate:"0 0"}],{duration:420,easing:"ease-out"});
   }
  };
  if(spectacle)pending.current=setTimeout(show,75);else show();
 }
 const style={"--showcase-fallback-outline":`url(#${bodyClip})`,"--showcase-fallback-art":`url(#${artClip})`,"--tag-cut-initial":initial.tagCut+"px"} as CSSProperties;
 const illustration=<span className="rf-showcase-illustration"><i/><i/><i/><Glyph size={66} strokeWidth={1}/></span>;
 const avatarFallback=initials||<UserRound size={20}/>;
 const avatarNode=<span className="rf-showcase-avatar" data-card-field="avatar" data-card-value={avatar??(initials||"default")}><CatalogLazyArt stableSlot src={avatar} kind="avatar" fallback={avatarFallback}/></span>;
 const stop=(e:MouseEvent)=>e.stopPropagation();
 const nameNode=<span className="rf-showcase-author-name" data-card-field="author">{author}</span>;
 const profileNode=<div className="rf-showcase-owner">{profile?<><Link prefetch={false} href={profile} onClick={stop} aria-label={"Perfil de "+author}>{avatarNode}</Link><Link prefetch={false} href={profile} onClick={stop}>{nameNode}</Link></>:<>{avatarNode}{nameNode}</>}</div>;
 return <div className="rf-showcase-wrap" style={{"--rf-feedback-color":feedback?.color??"#ff9a4d"} as CSSProperties}>
  <article ref={root} className="rf-showcase-card" style={style} tabIndex={0} data-cinema-card="" data-cinema-href={item.href}
   onClick={onOpen} onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==="Enter"||e.key===" ")){e.preventDefault();e.currentTarget.click();}}}
   onPointerMove={tilt.move} onPointerLeave={tilt.leave}>
   <div className="rf-showcase-base"/>
   <div className="rf-showcase-art" aria-hidden="true">
    <CatalogLazyArt stableSlot src={artwork} fallback={illustration}/>
    <span className="rf-showcase-shade"/>
   </div>
   <svg className="rf-surface-outline rf-showcase-outline" viewBox="0 0 332 300" preserveAspectRatio="none" aria-hidden="true">
    <defs>
     <clipPath id={bodyClip} clipPathUnits="objectBoundingBox"><path d={initial.outline} transform={`scale(${1/initial.width} ${1/initial.height})`}/></clipPath>
     <clipPath id={artClip} clipPathUnits="objectBoundingBox"><path d={initial.art} transform={`scale(${1/initial.width} ${1/initial.height})`}/></clipPath>
    </defs>
    <path ref={outline} className="rf-showcase-card-contour" d={initial.outline}/>
    <path ref={flare} className="rf-showcase-tag-edge" vectorEffect="non-scaling-stroke"/>
   </svg>
   {profileNode}
   <div className="rf-showcase-seals"><ResourceSeals officialLabel={officialCatalogLabel(item)} curated={isVerifiedCatalogResource(item)} interactive ownerKey={cardIdentity} slots={slots.seals} verified={item.auditStatus==="no-static-indicators"} origin={item.origin} availability={item.availability}/></div>
   <aside className="rf-showcase-rail" onClick={stop}>
    {key&&<ResourceSignals href={item.href} resourceKey={key} submissionId={item.submissionId} metrics={item.metrics}
     available={!item.availability||item.availability==="available"} namespace={kind==="assets"?"v3.5":"v3"} compact onFeedback={respond}/>}
    <button type="button" className="rf-showcase-favorite" aria-label={favorite?"Remover dos favoritos":"Adicionar aos favoritos"} aria-pressed={favorite}
     onClick={()=>{onFavorite();playCatalogFeedback("hype");respond(favorite?"Favorito removido":"Favorito salvo neste dispositivo","#f5d47b");}}><CatalogSignalIcon signal="favorite" size={15} filled={favorite}/></button>
   </aside>
   <h3 className="rf-showcase-title" data-card-field="title">{item.title}</h3>
   {destination&&<a className="rf-showcase-source" href={destination} target="_blank" rel="noopener noreferrer" title="Abrir rede pública ou GitHub" aria-label="Abrir rede pública ou GitHub" onClick={stop}><Slingshot stage="card"><ArrowUpRight size={16}/></Slingshot></a>}
   <CatalogChipQueue kind="tag" capacity={slots.tags} ownerKey={cardIdentity} items={tags.map(tag=>({key:tag,label:tag}))}/>
   {feedback&&spectacle&&<div key={feedback.sequence} className="rf-showcase-wave" aria-hidden="true"><i/><i/><i/></div>}
  </article>
  <div className={"rf-showcase-feedback"+(feedback?" active":"")+(!Beam?" is-simple":"")}>{Beam&&<svg width="0" height="0" aria-hidden="true" style={{position:"absolute"}}><filter id={filterId}><feGaussianBlur stdDeviation="3" result="blur"/><feColorMatrix in="blur" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7" result="goo"/><feBlend in="SourceGraphic" in2="goo"/></filter></svg>}
   <div className="rf-beam-visual" aria-hidden="true">{feedback&&(Beam?
    <Beam key={feedback.sequence} filterId={filterId} message={feedback.message} previous={feedback.previous}/>:
    <span className="rf-showcase-simple-feedback">{feedback.message}</span>)}</div>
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
