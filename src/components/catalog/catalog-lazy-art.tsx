"use client";

import {useEffect,useRef,useState,type ReactNode} from "react";
import {ImageLoadingReveal} from "@/components/ui/image-loading-reveal";

// One observer for the catalog, including horizontally clipped shelf cards.
const pending = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;

function nearViewport(element: HTMLElement, load: () => void) {
 if (typeof IntersectionObserver === "undefined") {
  load();
  return;
 }
 observer ??=new IntersectionObserver(entries => {
  for (const entry of entries) {
   if (!entry.isIntersecting) continue;
   const loadEntry=pending.get(entry.target);
   pending.delete(entry.target);
   observer?.unobserve(entry.target);
   loadEntry?.();
  }
 },{rootMargin:"160px 96px"});
 pending.set(element,load);
 observer.observe(element);
 return ()=>{
  pending.delete(element);
  observer?.unobserve(element);
 };
}

type Layer={src:string;generation:number};
type ArtState={
 requested:string|null;generation:number;
 status:"waiting"|"loading"|"revealing"|"ready"|"missing";
 current:Layer|null;delayed:boolean;
};
function nextSource(previous:ArtState|null,src:string|null,priority:boolean):ArtState{
 const generation=(previous?.generation??-1)+1;
 if(!src)return {requested:null,generation,status:"missing",current:null,delayed:false};
 const current=previous?.current??null;
 // Coming back to the still-displayed image cancels the pending request.
 if(current?.src===src)return {requested:src,generation,status:"ready",current,delayed:false};
 return {requested:src,generation,status:priority?"loading":"waiting",current,delayed:false};
}
type ArtProps={src?:string|null;kind?:"artwork"|"avatar";fallback:ReactNode;priority?:boolean;stableSlot?:boolean};
export function CatalogLazyArt({src,kind="artwork",fallback,priority=false,stableSlot=false}:ArtProps) {
 if(stableSlot)return <StableLazyImage src={src} kind={kind} fallback={fallback} priority={priority}/>;
 if(!src)return <>{fallback}</>;
 // Profiles, preview cards and owner avatars retain their original loader
 // lifecycle. Only the tab-stable visual showcase slots need this handoff.
 return <LegacyLazyImage key={src} src={src} kind={kind} fallback={fallback} priority={priority}/>;
}
function StableLazyImage({src,kind="artwork",fallback,priority=false}:ArtProps) {
 const source=src||null;
 const element=useRef<HTMLSpanElement>(null);
 const [art,setArt]=useState(()=>nextSource(null,source,priority));
 // The virtual visual slot survives a tab change. Remove its old *request*
 // in the same render, not its already-decoded image. An effect would allow
 // one frame of the new props with the previous request's event handlers.
 if(art.requested!==source)setArt(nextSource(art,source,priority));
 const {generation,status,current}=art;
 const request=art.requested;
 const replacing=Boolean(current&&request&&current.src!==request&&status!=="missing"&&status!=="ready");
 const awaiting=status==="waiting"||status==="loading";
 const [surface,setSurface]=useState<"profile"|"catalog"|"other">(priority?"profile":"catalog");
 useEffect(()=>{
  if(priority)return;
  const host=element.current;
  setSurface(host?.closest(".profile-page-shell")?"profile":host?.closest(".rf-catalog-reference")?"catalog":"other");
 },[priority]);
 const staticAvatar=kind==="avatar"&&surface==="catalog";
 const staticAvatarRef=useRef(staticAvatar);
 staticAvatarRef.current=staticAvatar;

 useEffect(()=>{
  if(!request||status!=="waiting")return;
  const start=()=>setArt(old=>old.generation===generation&&old.status==="waiting"?{...old,status:"loading"}:old);
  if(priority){start();return;}
  if(element.current)return nearViewport(element.current,start);
 },[generation,request,priority,status]);
 useEffect(()=>{
  if(!replacing||!awaiting)return;
  const timer=window.setTimeout(()=>setArt(old=>old.generation===generation&&(old.status==="waiting"||old.status==="loading")?
   {...old,delayed:true}:old),270);
  return ()=>window.clearTimeout(timer);
 },[generation,replacing,awaiting]);

 const decoded=useRef(new WeakSet<HTMLImageElement>());
 // Decode before promotion, not merely after the network's load event.
 // Both the ref callback (cached images) and onLoad can arrive; generation
 // and DOM identity check suppress stale decodes after A→B→C or A→B→A.
 const accept=(image:HTMLImageElement,id:number,url:string)=>{
  if(!image.naturalWidth||decoded.current.has(image))return;
  decoded.current.add(image);
  const promote=()=>setArt(old=>{
   if(old.generation!==id||old.requested!==url||old.status!=="loading")return old;
   if(old.current&&!staticAvatarRef.current)return {...old,status:"revealing"};
   return {...old,status:"ready",current:{src:url,generation:id}};
  });
  try{
   if(typeof image.decode==="function"){
    void image.decode().then(promote,()=>{if(image.complete&&image.naturalWidth>0)promote();});
   }else promote();
  }catch{if(image.complete&&image.naturalWidth>0)promote();}
 };
 const fail=(id:number,url:string)=>{
  setArt(old=>old.generation===id&&old.requested===url&&(old.status==="loading"||old.status==="revealing")?
   {...old,current:null,status:"missing"}:old);
 };
 const finish=(id:number,url:string)=>{
  setArt(old=>old.generation===id&&old.requested===url&&old.status==="revealing"?
   {...old,current:{src:url,generation:id},status:"ready"}:old);
 };

 const incoming=request&&(status==="loading"||status==="revealing")?{src:request,generation}:null;
 const transition=replacing;
 // Key layers by request lifetime rather than by destination prop on the
 // outer component. On promotion the same decoded IMG moves to "current".
 const layers=[...(current?[{...current,role:"current" as const}]:[]),
  ...(incoming?[{...incoming,role:"incoming" as const}]:[])];

 return <span ref={element} className="rf-lazy-art" data-state={status} data-kind={kind} data-stable-art="true" data-art-changing={transition||undefined} data-art-delayed={transition&&art.delayed||undefined} aria-hidden="true">
  {status==="missing"?fallback:null}
  {layers.map(layer=>
   // Catalog URLs are validated by catalogPresentationUrl; no optimizer fetch.
   // eslint-disable-next-line @next/next/no-img-element
   <img key={layer.generation} data-art-layer={layer.role} src={layer.src} alt="" loading={priority?"eager":"lazy"} decoding="async"
    ref={image=>{
     if(layer.role!=="incoming"||!image?.complete)return;
     if(image.naturalWidth>0)accept(image,layer.generation,layer.src);
     else fail(layer.generation,layer.src);
    }}
    onLoad={event=>{if(layer.role==="incoming")accept(event.currentTarget,layer.generation,layer.src);}}
    onError={()=>{if(layer.role==="incoming")fail(layer.generation,layer.src);}}/>
  )}
  {status!=="missing"&&(staticAvatar?
   status!=="ready"&&!current&&<span className="rf-lazy-art-skeleton" data-static-reveal="true" aria-hidden="true"/>:
   <ImageLoadingReveal slotReveal key={generation} src={status==="waiting"?undefined:request??undefined}
    ready={status==="ready"||status==="revealing"} profile={surface==="profile"}
    transition={transition} onComplete={request?()=>finish(generation,request):undefined}/>)}
 </span>;
}

// Unchanged historical path for images outside the tab-stable showcase.
function LegacyLazyImage({src,kind,fallback,priority}:{src:string;kind:"artwork"|"avatar";fallback:ReactNode;priority:boolean}) {
 const element=useRef<HTMLSpanElement>(null);
 const [status,setStatus]=useState<"waiting"|"loading"|"ready"|"missing">(priority?"loading":"waiting");
 useEffect(()=>{
  if (!priority&&element.current) return nearViewport(element.current,()=>setStatus("loading"));
 },[priority]);
 const [surface,setSurface]=useState<"profile"|"catalog"|"other">(priority?"profile":"catalog");
 useEffect(()=>{
  if(priority)return;
  const host=element.current;
  setSurface(host?.closest(".profile-page-shell")?"profile":host?.closest(".rf-catalog-reference")?"catalog":"other");
 },[priority]);
 const staticAvatar=kind==="avatar"&&surface==="catalog";

 return <span ref={element} className="rf-lazy-art" data-state={status} data-kind={kind} aria-hidden="true">
  {status==="missing"?fallback:null}
  {(status==="loading"||status==="ready")&&
   // Catalog sources are already validated by catalogPresentationUrl; no image optimizer fetch.
   // eslint-disable-next-line @next/next/no-img-element
   <img src={src} alt="" loading={priority?"eager":"lazy"} decoding="async" ref={image=>{
    // A cached image can be complete by the time React installs its listeners.
    if(image?.complete) setStatus(image.naturalWidth>0?"ready":"missing");
   }} onLoad={()=>setStatus("ready")} onError={()=>setStatus("missing")}/>}
  {status!=="missing"&&(staticAvatar?
   status!=="ready"&&<span className="rf-lazy-art-skeleton" data-static-reveal="true" aria-hidden="true"/>:
   <ImageLoadingReveal src={status==="waiting"?undefined:src} ready={status==="ready"} profile={surface==="profile"}/>)}
 </span>;
}
