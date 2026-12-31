"use client";
import {catalogTabHref,readCatalogTab,type CatalogTab} from "@/lib/catalog-tabs";
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type MouseEvent} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {searchReferenceCarousels,searchReferenceCommunityCarousels,searchReferenceShelf} from "@/app/catalogo/reference-actions";
import type {CatalogShelfKind,ShelfPage,ShelfPreview} from "@/lib/catalog-shelf-pagination";
import type {CommunityThemeShelf} from "@/lib/reference-catalog-community-shelves";
import type {CatalogCarousel,GroupedShelfKind} from "@/lib/catalog-carousel-groups";
import {compareCatalogItems,type CatalogCounters,type CatalogSort} from "@/lib/catalog-order";
import {observeResourceUsage} from "@/components/security/usage-indicator";
import {FloatingField} from "@/components/ui/floating-field";
import {ReferenceCatalogOptions,type CatalogView} from "./reference-catalog-options";
import {ReferenceCatalogCarousel} from "./reference-catalog-carousel";
import {getReferenceHype,REFERENCE_HYPE_CHANGED} from "./reference-catalog-hype";
import {CatalogRevealSlot} from "./catalog-reveal-slot";
import {ReferenceFooter} from "./reference-footer";
import {ReferenceShell} from "./reference-shell";
import {ReferencePreview,previewShape,type PreviewShape} from "./reference-preview";
import {CatalogShowcaseCard,ShowcaseTilt} from "@/components/catalog/catalog-showcase-card";
import {Download,ArrowUpRight,Share2,Search,ScanLine,ArrowRight} from "lucide-react";
import {catalogPresentationUrl} from "@/components/catalog/catalog-presentation";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";
import {useVisualFeature} from "@/lib/use-visual-experience";
import {useCatalogFieldTransition} from "@/components/catalog/use-catalog-field-transition";
import {PLUGIN_ALL_VISIBLE,type PluginShelfSeed} from "@/lib/catalog-plugin-shelf-query";
import {useReferencePluginShelf} from "./use-reference-plugin-shelf";
import {playCatalogFeedback} from "@/components/catalog/catalog-feedback";


type Group={kind:CatalogShelfKind;title:string;description:string;href:string;page:ShelfPage};
type Kind=Exclude<CatalogTab,"all">;
type Entry={item:ShelfPreview;kind:Kind;index:number;shape:PreviewShape};
const loadPreviewExtras=()=>Promise.all([
 import("@/components/catalog/card-flight"),import("@/components/catalog/preview-step-motion"),
]).then(([flight,step])=>({...flight,...step}));
const EMPTY_PAGES:Record<string,ShelfPage>={};
const INITIAL_HYPE_UNAVAILABLE={items:[] as ShelfPreview[],failed:true};
const toEntries=(items:readonly ShelfPreview[],kind:Kind):Entry[]=>items.map((item,index)=>({
 item,kind,index,shape:previewShape(kind==="plugins"?"mcps":kind,item.title,index)
}));
type RankedPreview = ShelfPreview & {referenceKind?: Kind};
const rankKinds: Record<string,Kind>={skill:"skills",agent:"agents",mcp:"mcps",api:"apis",diretriz:"directives",vault:"vaults",asset:"assets",jailbreak:"jailbreaks",plugin:"plugins"};
function rankedKind(item:RankedPreview,fallback:CatalogTab):Kind{
 return item.referenceKind??rankKinds[item.resourceKey?.split(":")[1]??""]??
  rankKinds[item.href.split("/")[2]??""]??(fallback==="all"?"skills":fallback);
}
const resultKey=(tab:CatalogTab,q:string)=>JSON.stringify([tab,q.trim()]);
const color=(i:number)=>i%2?"#ffc15a":"#ff6a1f";
const format=(n:number)=>n>=1000?(n/1000).toFixed(1).replace(".",",")+" mil":String(n);
function stored<T,>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem(key)??"null")??fallback;}catch{return fallback;}}
function save(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value));}catch{/* Storage unavailable. */}}
async function copyText(text:string){
 try{await navigator.clipboard.writeText(text);return true;}catch{
  const el=document.createElement("textarea");el.value=text;el.style.position="fixed";el.style.opacity="0";document.body.appendChild(el);el.select();
  const ok=document.execCommand("copy");el.remove();return ok;
 }
}
export function ReferenceCatalog({groups,initialTab="all",initialCarousels,initialHype,initialCommunity={},initialPlugins}:{
 groups:Group[];initialTab?:CatalogTab;
 initialCarousels:Record<GroupedShelfKind,CatalogCarousel[]>;
 initialHype:Partial<Record<CatalogTab,ShelfPreview[]>>;
 initialCommunity?:Partial<Record<CatalogTab,CommunityThemeShelf[]>>;
 initialPlugins?:PluginShelfSeed;
}){
 const [query,setQuery]=useState(""),[term,setTerm]=useState(""),[kind,setKind]=useState<CatalogTab>(initialTab),[sort,setSort]=useState<CatalogSort>("top"),[view,setView]=useState<CatalogView>("carousel");
 const transition=useCatalogFieldTransition(kind);
 const cinematic=useVisualFeature("cardFeedback"),extras=useLazyVisualModule(cinematic,loadPreviewExtras);
 const tabParam=useSearchParams()?.get("tab");
 const requestCategory=useRef(0);
 const [pendingCategory,setPendingCategory]=useState<CatalogTab|null>(null);
 useEffect(()=>()=>{requestCategory.current++;},[]);
 const navigateCategory=useRef<(next:CatalogTab,writeHistory:boolean)=>void>(()=>{});

 useLayoutEffect(()=>{
  const urlTab=readCatalogTab(new URLSearchParams(location.search).get("tab"));
  if(urlTab===kind)return;
  navigateCategory.current(urlTab,false);
 },[tabParam,kind]);
 function changeCategory(next:CatalogTab){navigateCategory.current(next,true);}
 const [shelves,setShelves]=useState<Record<string,{rows:CatalogCarousel[];failed?:boolean}>>(()=>{
  return Object.fromEntries(Object.entries(initialCarousels).map(([k,rows])=>[JSON.stringify([k,"",false,false]),{rows}]));
 });
 const shelfRequest=useRef(0);
 const [moreBusy,setMoreBusy]=useState<{key:string;row:string}>();
 const [hype,setHype]=useState<Record<string,{items:ShelfPreview[];failed?:boolean}>>(
  ()=>Object.fromEntries(Object.entries(initialHype).map(([k,items])=>[resultKey(k as CatalogTab,""),{items}]))
 );
 const [hypeCarry,setHypeCarry]=useState<{kind:CatalogTab;term:string;items:ShelfPreview[]}>();
 const [communityShelves,setCommunityShelves]=useState<Record<string,CommunityThemeShelf[]>>(
  ()=>Object.fromEntries(Object.entries(initialCommunity).map(([k,rows])=>[resultKey(k as CatalogTab,""),rows]))
 );
 const [communityBusy,setCommunityBusy]=useState<{key:string;row:string}>();
 const [communityCarry,setCommunityCarry]=useState<{kind:Kind;term:string;rows:CommunityThemeShelf[]}>();
 const [communityFailures,setCommunityFailures]=useState<Record<string,boolean>>({});
 const communityRequests=useRef(new Map<string,Promise<void>>());
 const communityMounted=useRef(true);
 useEffect(()=>{communityMounted.current=true;return()=>{communityMounted.current=false;};},[]);
 const requestCommunity=useCallback((tab:Kind,query:string)=>{
  const key=resultKey(tab,query);
  const existing=communityRequests.current.get(key);
  if(existing)return existing;
  setCommunityFailures(old=>old[key]?{...old,[key]:false}:old);
  const request=searchReferenceCommunityCarousels({tab,query,offset:0,strict:true})
   .then(rows=>{if(communityMounted.current)setCommunityShelves(old=>({...old,[key]:rows}));})
   .catch(()=>{if(communityMounted.current)setCommunityFailures(old=>({...old,[key]:true}));})
   .finally(()=>{if(communityRequests.current.get(key)===request)communityRequests.current.delete(key);});
  communityRequests.current.set(key,request);
  return request;
 },[]);

 const [recentHypes,setRecentHypes]=useState<Record<string,{entry:Entry;hypes:number}>>({});
 const [hypeRevisions,setHypeRevisions]=useState<Partial<Record<CatalogTab,number>>>({});
 const hypeRevision=hypeRevisions[kind]??0;
 const [favorites,setFavorites]=useState<Record<string,Entry>>({}),[onlyFav,setOnlyFav]=useState(false),[uses,setUses]=useState<Record<string,number>>({});
 const grouped=view==="carousel"&&!onlyFav&&(kind==="assets"||kind==="skills")?kind:null;
 const alphabetical=sort==="az"||sort==="za",descending=sort==="za";
 const [counters,setCounters]=useState<Record<string,CatalogCounters>>({});
 const counterSort=sort==="downloads"||sort==="usage";
 useEffect(()=>{
  if(!counterSort)return;
  let frame=0,latest:Record<string,CatalogCounters>={};
  const unsubscribe=observeResourceUsage((key,data)=>{
   latest[key]={usage:data.total,downloads:data.downloads?.total};
   if(!frame)frame=requestAnimationFrame(()=>{
    frame=0;const batch=latest;latest={};setCounters(old=>({...old,...batch}));
   });
  });
  return()=>{cancelAnimationFrame(frame);unsubscribe();};
 },[counterSort]);
 const shelfKey=JSON.stringify([grouped,term,alphabetical,descending]);
 const currentShelves=shelves[shelfKey];
 const hypeKey=resultKey(kind,term);
 const currentHype=hype[hypeKey]??(!term?INITIAL_HYPE_UNAVAILABLE:undefined);
 const hypeCarrying=(!currentHype||currentHype.failed)&&!!hypeCarry?.items.length;
 const retryHype=()=>{
  refreshSeen.current.delete(hypeKey);
  setHype(old=>{
   if(!old[hypeKey]?.failed)return old;
   const next={...old};delete next[hypeKey];return next;
  });
  setHypeRevisions(old=>({...old,[kind]:(old[kind]??0)+1}));
 };
 const community=communityShelves[hypeKey];
 const communityEnabled=view==="carousel"&&!onlyFav&&kind!=="all"&&kind!=="jailbreaks";
 const communityFailed=communityFailures[hypeKey]===true;
 const communityCarrying=communityEnabled&&community===undefined&&!!communityCarry?.rows.length;
 useEffect(()=>{
  if(!communityEnabled||community!==undefined||communityFailed)return;
  void requestCommunity(kind,term);
 },[communityEnabled,community,kind,term,communityFailed,requestCommunity]);
 useEffect(()=>{
  if(!new URLSearchParams(location.search).has("tab"))history.replaceState(null,"",catalogTabHref("all",location.search));
 },[]);
 const [basePages,setBasePages]=useState<Record<string,ShelfPage>>(()=>Object.fromEntries(groups.map(g=>[g.kind,g.page])));
 const pageKey=JSON.stringify([kind,term,alphabetical,descending]);
 const [searchedPages,setSearchedPages]=useState<Record<string,Record<string,ShelfPage>>>({});
 const filtered=Boolean(term||alphabetical);
 const queryPages=searchedPages[pageKey];
 const pages=filtered?(queryPages??(term?EMPTY_PAGES:basePages)):basePages;
 const setPages=(update:(old:Record<string,ShelfPage>)=>Record<string,ShelfPage>)=>{
  if(!filtered){setBasePages(update);return;}
  setSearchedPages(old=>({...old,[pageKey]:update(old[pageKey]??{})}));
 };
 const [loading,setLoading]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const [active,setActive]=useState<Entry|null>(null),[origin,setOrigin]=useState({x:0,y:0}),[accent,setAccent]=useState(color(0));
 const pluginShelf=useReferencePluginShelf(kind,term,alphabetical?(descending?"za":"az"):"recent",!onlyFav,initialPlugins);
 const pluginPage=pluginShelf.page;
 const preparationInputs=JSON.stringify([term,alphabetical,descending,view,onlyFav]);
 const lastPreparationInputs=useRef(preparationInputs);
 useLayoutEffect(()=>{
  if(lastPreparationInputs.current===preparationInputs)return;
  lastPreparationInputs.current=preparationInputs;
  requestCategory.current++;
  setPendingCategory(null);
  if(readCatalogTab(new URLSearchParams(location.search).get("tab"))!==kind)
   history.replaceState(null,"",catalogTabHref(kind,location.search));
 },[preparationInputs,kind]);

 // Keep the committed rail painted while a cold category prepares its data.
 // A later tap supersedes a pending request; only its destination may commit.
 navigateCategory.current=(next,writeHistory)=>{
  const request=++requestCategory.current;
  const href=catalogTabHref(next,window.location.search);
  if(next===kind){
   setPendingCategory(null);
   if(writeHistory&&location.pathname+location.search!==href)history.pushState(null,"",href);
   return;
  }
  const nextGrouped=view==="carousel"&&!onlyFav&&(next==="assets"||next==="skills")?next:null;
  const nextShelfKey=JSON.stringify([nextGrouped,term,alphabetical,descending]);
  const nextPageKey=JSON.stringify([next,term,alphabetical,descending]);
  const needShelf=!!nextGrouped&&!shelves[nextShelfKey];
  const needPage=filtered&&!searchedPages[nextPageKey];
  const needPlugins=!!pluginShelf.preparation(next);
  const nextHypeKey=resultKey(next,term);
  const needCommunity=view==="carousel"&&!onlyFav&&next!=="all"&&next!=="jailbreaks"&&!communityShelves[nextHypeKey];
  // Community is optional. Warm its cache in parallel without gating the core
  // catalog; any outstanding view keeps its last real community rails labeled.
  if(needCommunity)void requestCommunity(next,term);
  const commit=()=>{
   if(requestCategory.current!==request)return;
   if(communityEnabled&&community!==undefined)setCommunityCarry({kind,term,rows:community});
   if(currentHype&&!currentHype.failed)setHypeCarry({kind,term,items:rankedItems});
   transition.capture(next);setKind(next);setExpanded({});setPendingCategory(null);setError("");
   if(writeHistory&&location.pathname+location.search!==href)history.pushState(null,"",href);
  };
  if(!needShelf&&!needPage&&!needPlugins){commit();return;}
  setPendingCategory(next);
  const tasks:Promise<unknown>[]=[];
  if(nextGrouped&&needShelf)tasks.push(searchReferenceCarousels({kind:nextGrouped,query:term,offset:0,alphabetical,descending})
   .then(rows=>setShelves(old=>({...old,[nextShelfKey]:{rows}}))));
  if(needPlugins)tasks.push(pluginShelf.prepare(next));
  if(needPage)tasks.push(Promise.all(groups.filter(g=>next==="all"||g.kind===next).map(async g=>[g.kind,await searchReferenceShelf({kind:g.kind,query:term,offset:0,alphabetical,descending})] as const))
   .then(rows=>setSearchedPages(old=>({...old,[nextPageKey]:Object.fromEntries(rows)}))));
  void Promise.all(tasks).then(commit).catch(()=>{
   if(requestCategory.current!==request)return;
    setPendingCategory(null);
   setError("Não foi possível consultar a categoria.");
   if(!writeHistory)history.replaceState(null,"",catalogTabHref(kind,location.search));
  });
 };

 const allGroups=useMemo<Array<{kind:Kind;title:string;description:string;href:string}>>(()=>[
  ...groups,{kind:"plugins",title:"Plugins",description:"Integração oficial e plugins da comunidade.",href:catalogTabHref("plugins")}
 ],[groups]);
 const [expanded,setExpanded]=useState<Record<string,boolean>>({});
 const search=useRef<HTMLInputElement>(null),close=useRef<HTMLButtonElement>(null),last=useRef<HTMLElement|null>(null),modal=useRef<HTMLDivElement>(null);
 const activeShelf=useRef<HTMLElement|null>(null);
 const opening=useRef(false),face=useRef<HTMLDivElement>(null),flight=useRef<()=>void>(()=>{}),closing=useRef(false);
 const stageStep=useRef<{phase:"exit"|"enter";href:string;returnFocus:boolean;cancel:()=>void;commit:()=>void}|null>(null);
 const closeCommit=useRef<(()=>void)|null>(null),backdropAnimation=useRef<Animation|null>(null);
 const toastTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const notify=(text:string)=>{setMessage(text);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setMessage(""),2400);};
 useEffect(()=>{setFavorites(stored("rf-reference-favorites",{}));setUses(stored("rf-reference-uses",{}));return()=>clearTimeout(toastTimer.current);},[]);
 useEffect(()=>{const timer=setTimeout(()=>setTerm(query.trim()),160);return()=>clearTimeout(timer);},[query]);
 useEffect(()=>{
  let current=true;
  if(!term&&!alphabetical){setLoading(false);setError("");return;}
  if(queryPages){setLoading(false);setError("");return;}
  setLoading(true);setError("");
  Promise.all(groups.filter(g=>kind==="all"||g.kind===kind).map(async g=>[g.kind,await searchReferenceShelf({kind:g.kind,query:term,offset:0,alphabetical,descending})] as const))
   .then(rows=>{if(current)setSearchedPages(old=>({...old,[pageKey]:Object.fromEntries(rows)}));})
   .catch(()=>{if(current)setError("Não foi possível consultar o catálogo.");})
   .finally(()=>{if(current)setLoading(false);});
  return()=>{current=false;};
 },[term,kind,alphabetical,descending,groups,pageKey,queryPages]);
 useEffect(()=>{
  if(!grouped||currentShelves)return;
  const request=++shelfRequest.current;
  setMoreBusy(undefined);
  void searchReferenceCarousels({kind:grouped,query:term,offset:0,alphabetical,descending})
    .then(rows=>{if(shelfRequest.current===request)setShelves(old=>({...old,[shelfKey]:{rows}}));})
    .catch(()=>{if(shelfRequest.current===request)setShelves(old=>({...old,[shelfKey]:{rows:[],failed:true}}));});
  return()=>{if(shelfRequest.current===request)shelfRequest.current=request+1;};
 },[grouped,shelfKey,term,alphabetical,descending,currentShelves]);

 const refreshSeen=useRef(new Map<string,number>());
 useEffect(()=>{
  if(currentHype&&(refreshSeen.current.get(hypeKey)??0)===hypeRevision)return;
  const controller=new AbortController();
  const refresh=()=>void getReferenceHype(kind,controller.signal,term)
    .then(items=>{
     if(controller.signal.aborted)return;
     refreshSeen.current.set(hypeKey,hypeRevision);
     setHype(old=>({...old,[hypeKey]:{items}}));
    })
    .catch(()=>{
     if(controller.signal.aborted)return;
     refreshSeen.current.set(hypeKey,hypeRevision);
     setHype(old=>old[hypeKey]?old:{...old,[hypeKey]:{items:[],failed:true}});
    });
  // Apply the authoritative single-card count immediately and coalesce votes
  // before reconciling the affected ranked window (or a missing search).
  const timer=hypeRevision?setTimeout(refresh,350):undefined;
  if(timer===undefined)refresh();
  return()=>{clearTimeout(timer);controller.abort();};
 },[kind,hypeKey,term,currentHype,hypeRevision]);

 async function moreInCarousel(row:CatalogCarousel){
  if(!grouped||row.page.nextOffset===null||moreBusy?.key===shelfKey)return;
  const request=shelfRequest.current;
  setMoreBusy({key:shelfKey,row:row.id});
  try{
   const [next]=await searchReferenceCarousels({kind:grouped,query:term,offset:row.page.nextOffset,alphabetical,descending,id:row.id});
   if(!next)return;
   setShelves(old=>!old[shelfKey]?old:{...old,[shelfKey]:{rows:old[shelfKey].rows.map(current=>current.id===row.id?{
    ...next,page:{...next.page,items:[...current.page.items,...next.page.items]}
   }:current)}});
  }catch{if(shelfRequest.current===request)notify("Não foi possível carregar mais itens deste carrossel.");}
  finally{setMoreBusy(old=>old?.key===shelfKey&&old.row===row.id?undefined:old);}
 }
 const dialogOpen=!!active;
 useEffect(()=>{
  if(!dialogOpen)return;
  const old=document.documentElement.style.overflow;document.documentElement.style.overflow="hidden";close.current?.focus();
  return()=>{document.documentElement.style.overflow=old;};
 },[dialogOpen]);
 useLayoutEffect(()=>{
  if(!active||!opening.current)return;
  opening.current=false;closing.current=false;
  if(extras&&last.current&&face.current){
   flight.current=extras.cardFlight(last.current,face.current,false,()=>close.current?.focus({preventScroll:true}));
  }
 },[active,extras]);
 useLayoutEffect(()=>{
  const change=stageStep.current,root=face.current;
  if(!change||change.phase!=="enter"||!root||!extras||change.href!==active?.item.href)return;
  change.cancel();
  const ready=extras.previewStepMotion(root,"enter");
  change.cancel=ready.cancel;
  playCatalogFeedback("lock");
  void ready.finished.then(()=>{
   if(stageStep.current!==change)return;
   ready.cancel();stageStep.current=null;delete root.dataset.previewStep;root.removeAttribute("aria-busy");
   if(change.returnFocus)root.querySelector<HTMLButtonElement>("[data-preview-next]")?.focus({preventScroll:true});
  });
 },[active,extras]);
 useLayoutEffect(()=>{
  if(cinematic)return;
  flight.current();backdropAnimation.current?.cancel();
  const step=stageStep.current;
  cancelStep();
  if(step?.phase==="exit")step.commit();
  if(step?.returnFocus)requestAnimationFrame(()=>face.current?.querySelector<HTMLButtonElement>("[data-preview-next]")?.focus({preventScroll:true}));
  closeCommit.current?.();
 },[cinematic]);
 useEffect(()=>()=>{flight.current();backdropAnimation.current?.cancel();stageStep.current?.cancel();stageStep.current=null;},[]);
 useEffect(()=>()=>{extras?.cancelCardFusions();},[extras]);
 const entries=useMemo(()=>{
  if(onlyFav)return Object.values(favorites).filter(e=>(kind==="all"||e.kind===kind)&&[e.item.title,e.item.description].join(" ").toLowerCase().includes(term.toLowerCase()));
  return allGroups.flatMap(g=>kind!=="all"&&kind!==g.kind?[]:(g.kind==="plugins"?pluginPage.items:pages[g.kind]?.items??[]).map((item,i)=>({item,kind:g.kind,index:i,shape:previewShape(g.kind==="plugins"?"mcps":g.kind,item.title,i)})));
 },[onlyFav,favorites,kind,term,allGroups,pages,pluginPage.items]);
 function toggle(entry:Entry){
  const next={...favorites};if(next[entry.item.href])delete next[entry.item.href];else next[entry.item.href]=entry;
  setFavorites(next);save("rf-reference-favorites",next);
 }
 async function copyLink(entry:Entry){
  const ok=await copyText(new URL(entry.item.href,location.origin).href);
  if(!ok){notify("Não foi possível copiar.");return;}
  setUses(state=>{const next={...state,[entry.item.href]:(state[entry.item.href]??0)+1};save("rf-reference-uses",next);return next;});
  notify("Link de "+entry.item.title+" copiado");
 }
 function open(entry:Entry,e:MouseEvent<HTMLElement>){
  if((e.target as Element).closest("button,a"))return;
  playCatalogFeedback("open");last.current=e.currentTarget;activeShelf.current=e.currentTarget.closest("section");opening.current=true;setOrigin({x:e.clientX||innerWidth/2,y:e.clientY||innerHeight/2});setAccent(color(entry.index));setActive(entry);
 }
 function dismiss(){
  if(closing.current)return;
  closing.current=true;playCatalogFeedback("back");flight.current();
  const el=modal.current;
  cancelStep();
  const finish=()=>{closeCommit.current=null;if(el)el.style.visibility="hidden";setActive(null);closing.current=false;last.current?.focus({preventScroll:true});};
  if(extras&&el&&last.current&&face.current){
   closeCommit.current=finish;
   backdropAnimation.current=el.animate([{backgroundColor:"var(--rfref-bg)"},{backgroundColor:"transparent"}],{duration:800,easing:"cubic-bezier(.22,.68,.22,1)",fill:"forwards"});
   flight.current=extras.cardFlight(last.current,face.current,true,finish);
  }else finish();
 }
 function cancelStep(){
  const change=stageStep.current;
  stageStep.current=null;
  change?.cancel();
  if(face.current){delete face.current.dataset.previewStep;face.current.removeAttribute("aria-busy");}
 }
 function step(){
  const root=face.current;
  const shown=previewEntries();
  if(!active||shown.length<2||closing.current||root?.dataset.flight||stageStep.current)return;
  const i=shown.findIndex(e=>e.item.href===active.item.href),next=shown[(i+1)%shown.length];
  const select=()=>{
   last.current=[...(activeShelf.current?.querySelectorAll<HTMLElement>("[data-cinema-href]")??[])].find(el=>el.dataset.cinemaHref===next.item.href)??last.current;
   setActive(next);setAccent(color(next.index));
  };
  if(!root||!extras){select();return;}
  playCatalogFeedback("travel");
  const artwork=catalogPresentationUrl(next.item.previewUrl);
  if(artwork){const image=new Image();image.src=artwork;}
  const focused=root.contains(document.activeElement)&&document.activeElement?.matches("[data-preview-next]");
  if(focused)close.current?.focus({preventScroll:true});
  const depart=extras.previewStepMotion(root,"exit");
  const change={phase:"exit" as "exit"|"enter",href:next.item.href,returnFocus:!!focused,cancel:depart.cancel,commit:select};
  stageStep.current=change;root.dataset.previewStep="exit";root.setAttribute("aria-busy","true");
  void depart.finished.then(()=>{
   if(stageStep.current!==change||closing.current)return;
   change.phase="enter";
   root.dataset.previewStep="enter";
   // The next committed layout owns its entering layers; never paint an
   // intermediate frame of the old layout or rotate the whole panel.
   select();
  });
 }
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.key==="/"&&!active&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLSelectElement)){e.preventDefault();search.current?.focus();}
   if(e.key==="Escape"){if(active)dismiss();else if(query){setQuery("");setTerm("");}}
   if(e.key==="ArrowRight"&&active&&!e.repeat){e.preventDefault();step();}
   if(e.key==="Tab"&&active&&modal.current){
    const items=Array.from(modal.current.querySelectorAll<HTMLElement>("button:not([disabled]),a[href]"));
    if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus();}
    else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus();}
   }
  };
  window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
 });
 async function more(k:CatalogShelfKind){
  const page=pages[k];if(!page||page.nextOffset===null||loading)return;
  setLoading(true);
  try{
   const next=await searchReferenceShelf({kind:k,query:term,offset:page.nextOffset,alphabetical,descending});
   setPages(old=>({...old,[k]:{...next,items:[...old[k].items,...next.items]}}));
  }catch{notify("Não foi possível carregar mais itens.");}finally{setLoading(false);}
 }
 const pageFor=(k:Kind)=>k==="plugins"?pluginPage:pages[k];
 const total=onlyFav?entries.length:allGroups.filter(g=>kind==="all"||g.kind===kind).reduce((n,g)=>n+(pageFor(g.kind)?.total??0),0);
 // Keep the landing view in the same order as the visual preview, with
 // illustrated assets first. Search, filtering and pagination still use real records.
 const displayed=(k:Kind)=>entries.filter(e=>e.kind===k).sort((a,b)=>{
  if(sort!=="top")return compareCatalogItems(a.item,b.item,sort,counters,uses);
  if(k==="assets"&&sort==="top")return Number(!!b.item.previewUrl)-Number(!!a.item.previewUrl);
  return 0;
 });
 const orderedGroups=[...allGroups].sort((a,b)=>Number(b.kind==="assets")-Number(a.kind==="assets"));
 const combined=orderedGroups.flatMap(g=>{
  const list=displayed(g.kind);
  return onlyFav||expanded.all?list:list.slice(0,g.kind==="assets"?8:2);
 });
 const canLoad=kind==="all"&&!onlyFav&&orderedGroups.some(g=>
  displayed(g.kind).length>(expanded.all?Infinity:g.kind==="assets"?8:2)||(pageFor(g.kind)?.nextOffset!=null));
 async function moreAll(){
  if(!expanded.all){setExpanded(old=>({...old,all:true}));return;}
  if(loading)return;
  setLoading(true);
  try{
   const [rows]=await Promise.all([
    Promise.all(groups.filter(g=>pages[g.kind]?.nextOffset!=null).map(async g=>
     [g.kind,await searchReferenceShelf({kind:g.kind,query:term,offset:pages[g.kind].nextOffset!,alphabetical,descending})] as const)),
    pluginShelf.more(),
   ]);
   setPages(old=>{const next={...old};for(const [k,page] of rows)next[k]={...page,items:[...old[k].items,...page.items]};return next;});
  }catch{notify("Não foi possível carregar mais itens.");}finally{setLoading(false);}
 }
 const renderCard=(entry:Entry,index:number)=><CatalogRevealSlot key={index} render={()=>
  <CatalogShowcaseCard item={entry.item} kind={entry.kind} favorite={!!favorites[entry.item.href]} onFavorite={()=>toggle(entry)} onOpen={e=>open(entry,e)}/>
 }/>;
 const group=allGroups.find(g=>g.kind===kind);
 const shown=group?displayed(group.kind):combined;
 const title=group?.title??"Recursos";
 const gridClass="grid "+(view==="lst"?"lst":"rf-double-grid");
 const rows=useMemo(()=>grouped?currentShelves?.rows.map(row=>({
  ...row,entries:toEntries(row.page.items,grouped).sort((a,b)=>compareCatalogItems(a.item,b.item,sort,counters,uses))
 }))??[]:[],[grouped,currentShelves,sort,counters,uses]);
 const rankedItems=useMemo(()=>{
  if(hypeCarrying)return (hypeCarry?.items??[]).filter(item=>!onlyFav||!!favorites[item.href]);
  const map=new Map((currentHype?.items??[]).map(x=>[x.resourceKey??x.href,x]));
  for(const [key,{entry,hypes}] of Object.entries(recentHypes)){
   if(kind!=="all"&&entry.kind!==kind)continue;
   const item=entry.item;
   if(term&&![item.title,item.description,item.category,item.author,...item.tags??[]].join(" ").toLocaleLowerCase("pt-BR").includes(term.toLocaleLowerCase("pt-BR")))continue;
   if(hypes<=0)map.delete(key);
   else map.set(key,{...item,metrics:{...item.metrics,hypes}});
  }
  return [...map.values()].filter(item=>!onlyFav||!!favorites[item.href]).sort((a,b)=>(b.metrics?.hypes??0)-(a.metrics?.hypes??0)).slice(0,12);
 },[currentHype,recentHypes,kind,term,onlyFav,favorites,hypeCarrying,hypeCarry]);
 const trending=useMemo(()=>rankedItems.map((item,index)=>{
  const category=rankedKind(item,hypeCarrying?hypeCarry!.kind:kind);
  return {item,kind:category,index,shape:previewShape(category==="plugins"?"mcps":category,item.title,index)};
 }),[rankedItems,kind,hypeCarrying,hypeCarry]);
 const communityRows=useMemo(()=>kind!=="all"&&communityEnabled?(community??communityCarry?.rows??[]).map(row=>({
  ...row,entries:toEntries(row.page.items,communityCarrying?communityCarry!.kind:kind)
 })):[],[communityEnabled,community,kind,communityCarry,communityCarrying]);
 async function moreCommunity(row:CommunityThemeShelf){
  if(row.page.nextOffset===null||communityBusy?.key===hypeKey)return;
  setCommunityBusy({key:hypeKey,row:row.id});
  try{
   const [next]=await searchReferenceCommunityCarousels({tab:kind,query:term,offset:row.page.nextOffset,id:row.id});
   if(next)setCommunityShelves(old=>!old[hypeKey]?old:{...old,[hypeKey]:old[hypeKey].map(current=>current.id===row.id?
    {...next,page:{...next.page,items:[...current.page.items,...next.page.items]}}:current)});
  }catch{notify("Não foi possível carregar mais itens da comunidade.");}
  finally{setCommunityBusy(old=>old?.key===hypeKey&&old.row===row.id?undefined:old);}
 }
 const hypeEntries=useRef<Entry[]>([]);
 useLayoutEffect(()=>{
  hypeEntries.current=[...trending,...entries,...rows.flatMap(row=>row.entries),...communityRows.flatMap(row=>row.entries)];
 },[trending,entries,rows,communityRows]);
 useEffect(()=>{
  const changed=(event:Event)=>{
   const value=(event as CustomEvent<{resourceKey:string;hypes:number}>).detail;
   if(!value||typeof value.resourceKey!=="string")return;
   const entry=hypeEntries.current.find(e=>(e.item.resourceKey??(e.item.submissionId?"community:"+e.item.submissionId:undefined))===value.resourceKey);
   if(entry&&Number.isFinite(value.hypes))setRecentHypes(old=>({...old,[value.resourceKey]:{entry,hypes:value.hypes}}));
   const category=entry?.kind??(value.resourceKey.startsWith("catalog:")?rankKinds[value.resourceKey.split(":")[1]]:undefined);
   setHypeRevisions(old=>({...old,all:(old.all??0)+1,...(category?{[category]:(old[category]??0)+1}:{})}));
  };
  window.addEventListener(REFERENCE_HYPE_CHANGED,changed);
  return()=>window.removeEventListener(REFERENCE_HYPE_CHANGED,changed);
 },[]);
 function previewEntries(){
  const id=activeShelf.current?.dataset.carouselId;
  if(id==="trending")return trending;
  if(id==="all")return shown;
  if(!group&&id)return displayed(id as Kind).slice(0,id==="plugins"?PLUGIN_ALL_VISIBLE:8);
  return rows.find(row=>row.id===id)?.entries??communityRows.find(row=>row.id===id)?.entries??shown;
 }

 // All carousel views use the same positional rail/slot keys. Only their
 // contents change on a tab switch; the mounted card surface and artwork
 // loader survive. A rail with no counterpart is removed normally.
 const carouselRows:Array<{id:string;title:string;caption?:string;count:number;entries:Entry[];more?:()=>void;pending?:boolean}>=
  view!=="carousel"?[]:
  grouped&&currentShelves&&!currentShelves.failed&&rows.length?
   rows.map(row=>({id:row.id,title:row.title,count:row.page.total,entries:row.entries,
    more:row.page.nextOffset!==null?()=>void moreInCarousel(row):undefined,pending:moreBusy?.key===shelfKey&&moreBusy.row===row.id})):
  kind==="all"&&!onlyFav&&total>0?
   orderedGroups.filter(g=>displayed(g.kind).length>0).map(g=>{
    const list=displayed(g.kind).slice(0,g.kind==="plugins"?PLUGIN_ALL_VISIBLE:8),count=pageFor(g.kind)?.total??list.length;
    return {id:g.kind,title:g.title,caption:g.description,count,entries:list,more:count>list.length?()=>changeCategory(g.kind):undefined};
   }):
  grouped&&!currentShelves?[]:
  shown.length?[{id:"all",title,count:total,entries:shown,
   caption:grouped&&currentShelves?.failed?"Subcategorias indisponíveis; mostrando os recursos da categoria.":undefined,
   more:!onlyFav&&group&&pageFor(group.kind)?.nextOffset!=null?
    group.kind==="plugins"?()=>void pluginShelf.more():()=>void more(group.kind as CatalogShelfKind):undefined,
   pending:loading||kind==="plugins"&&pluginShelf.loading}]:[];
 return <ReferenceShell variant="catalog"><span id="top"/>
  <div className="rf-catalog-intro">
   <div className="rf-catalog-heading"><span>BIBLIOTECA ROFORGE</span><h1>Catálogo</h1><p>Recursos do catálogo Roforge.</p></div>
   <div className="rf-catalog-search-unit">
    <FloatingField shellClassName="rf-catalog-search" ref={search} type="search" maxLength={80} value={query}
     onChange={e=>setQuery(e.target.value)} label="Buscar no catálogo" leading={<Search size={19}/>}/>
    <ReferenceCatalogOptions view={view} sort={sort} favorites={onlyFav} onView={setView}
     onSort={value=>{setSort(value);setExpanded({});}} onFavorites={()=>setOnlyFav(value=>!value)}/>
   </div>
   <div className="rf-catalog-filter-bar">
   <div className="rf-catalog-categories" aria-label="Categorias">
    <button aria-pressed={kind==="all"} onClick={()=>changeCategory("all")}>Todos</button>
    {[...allGroups].sort((a,b)=>Number(b.kind==="assets")-Number(a.kind==="assets")).map(g=><button key={g.kind} aria-pressed={kind===g.kind} onClick={()=>changeCategory(g.kind)}>{g.title}</button>)}
   </div>
   </div>
  </div>
  <main className="cat" ref={transition.root}>
   {sort!=="top"&&!alphabetical&&<p className="rf-catalog-sort-note">{sort==="copied"?"Copiados neste dispositivo.":"Ordenação pelos dados disponíveis nos cards carregados."}</p>}
   {(loading||pendingCategory)&&<p role="status">Buscando recursos…</p>}{error&&<p role="alert">{error}</p>}
   {!onlyFav&&(kind==="plugins"||kind==="all")&&pluginShelf.failed&&<p role="status">Não foi possível atualizar os plugins. <button type="button" className="rf-reference-more" onClick={pluginShelf.retry}>Tentar novamente</button></p>}
   {(!currentHype||currentHype.failed)&&<p role="status" className="rf-catalog-sort-note">
    {currentHype?.failed?"Ranking desta categoria indisponível.":"Atualizando ranking desta categoria…"}
    {hypeCarrying&&` Mostrando temporariamente ${allGroups.find(g=>g.kind===hypeCarry!.kind)?.title??"Todos"}${hypeCarry!.term?` (busca: ${hypeCarry!.term})`:""}.`}
    {currentHype?.failed&&<> <button type="button" className="rf-reference-more" onClick={retryHype}>Tentar novamente</button></>}
   </p>}
   {trending.length>0?
    <ReferenceCatalogCarousel key="trending" id="trending" title="Em alta" caption="Mais hypados pela comunidade" count={trending.length}>
     {trending.map(renderCard)}
    </ReferenceCatalogCarousel>:
    <section className="rf-reference-shelf rf-theme-shelf rf-trending-empty" data-carousel-id="trending" aria-label="Em alta">
     <h2>Em alta</h2><p>{!currentHype?"Consultando os hypes da comunidade…":currentHype.failed?"Ranking da comunidade indisponível.":onlyFav?"Nenhum dos seus favoritos está em alta.":term?"Nenhum item encontrado entre os mais hypados.":"Ainda não há hypes públicos nesta categoria."}</p>
    </section>}
   {carouselRows.length>0?carouselRows.map(({entries:items,...row},index)=>
    <ReferenceCatalogCarousel key={"rail:"+index} {...row}>{items.map(renderCard)}</ReferenceCatalogCarousel>):
    view==="carousel"&&grouped&&!currentShelves?<section className="rf-reference-shelf" aria-busy="true" aria-label="Resultados por tema"/>:
    !loading&&!(kind==="plugins"&&pluginShelf.loading)&&total===0?<div id="empty"><h2>Nada por aqui.</h2><button className="btn p" onClick={()=>{setQuery("");setTerm("");changeCategory("all");setOnlyFav(false);setSort("top");}}>Limpar filtros</button></div>:
    <section className="rf-reference-shelf" aria-label={title}>
     <div className="rf-catalog-section-heading"><h2>{title}</h2><span>{format(total)} recursos</span></div>
     <div className={gridClass} data-tab-field-track="">{shown.map(renderCard)}</div>
     {!group&&canLoad&&<button className="rf-reference-more" disabled={loading} onClick={()=>void moreAll()}>Mais recursos</button>}
     {group&&<>
      {!onlyFav&&pageFor(group.kind)?.nextOffset!=null&&
       <button className="rf-reference-more" disabled={loading||kind==="plugins"&&pluginShelf.loading} onClick={()=>{if(group.kind==="plugins")void pluginShelf.more();else void more(group.kind);}}>Mais de {group.title}</button>}
      <Link prefetch={false} className="rf-reference-all" href={group.href}>Explorar {group.title} ↗</Link>
     </>}
    </section>}
   {view==="carousel"&&grouped&&currentShelves&&!currentShelves.failed&&rows.length>0&&group&&
    <Link prefetch={false} className="rf-reference-all" href={group.href}>Explorar {group.title} ↗</Link>}
   {communityEnabled&&community===undefined&&<p role="status" className="rf-catalog-sort-note">
    {communityFailed?"Comunidade desta categoria indisponível.":"Atualizando comunidade desta categoria…"}
    {communityCarrying&&` Mostrando temporariamente ${allGroups.find(g=>g.kind===communityCarry!.kind)?.title??communityCarry!.kind}${communityCarry!.term?` (busca: ${communityCarry!.term})`:""}.`}
    {communityFailed&&<> <button type="button" className="rf-reference-more" onClick={()=>void requestCommunity(kind,term)}>Tentar novamente</button></>}
   </p>}
   {communityRows.map((row,index)=><ReferenceCatalogCarousel key={"community:"+index} id={row.id} title={row.title} count={row.page.total}
     more={!communityCarrying&&row.page.nextOffset!==null?()=>void moreCommunity(row):undefined} pending={!communityCarrying&&communityBusy?.key===hypeKey&&communityBusy.row===row.id}>
    {row.entries.map(renderCard)}
   </ReferenceCatalogCarousel>)}

  </main>
  <section className="cta"><h2 className="rv">Não achou o seu? <em>A gente forja.</em></h2><Link className="btn p mag" href="/catalogo/comunidade/enviar">Pedir um modelo</Link></section>
  <ReferenceFooter/>
  {message&&<div id="ts" role="status"><div className="t">{message}</div></div>}
  {active&&<div id="mo" ref={modal} role="dialog" aria-modal="true" aria-label={"Prévia de "+active.item.title}
   onClickCapture={event=>{if(stageStep.current&&!(event.target as Element).closest(".x")){event.preventDefault();event.stopPropagation();}}}
   style={{"--rfref-acc":accent,"--rfref-ox":origin.x+"px","--rfref-oy":origin.y+"px"} as CSSProperties}>
   <ShowcaseTilt elementRef={face}>
   <button ref={close} className="x" onClick={dismiss}>Fechar ✕</button>
   <div data-preview-art=""><ReferencePreview shape={active.shape} accent={accent} image={active.item.previewUrl} big/></div>
   <div className="mi"><span data-preview-kind="" className="k">{active.item.category??active.kind}</span>
    <h2 aria-label={active.item.title}>{active.item.title.split(/(\s+)/).map((word,i)=>word.trim()?<span key={i} data-preview-word="" aria-hidden="true">{word}</span>:word)}</h2>
    <p data-preview-description="">{active.item.description}</p>
    <div className="rf-preview-bento" aria-label="Ações da prévia" role="group" onPointerMove={event=>{
     if(event.pointerType!=="mouse"||!cinematic)return;
     const tile=(event.target as Element).closest<HTMLElement>(".rf-preview-tile");
     if(!tile)return;
     const bounds=tile.getBoundingClientRect();
     tile.style.setProperty("--beam-x",event.clientX-bounds.left+"px");
     tile.style.setProperty("--beam-y",event.clientY-bounds.top+"px");
    }}>
     {active.item.downloadUrl&&active.item.availability==="available"&&<a className="rf-preview-tile primary" href={active.item.downloadUrl} download={active.item.downloadUrl.startsWith("/")||undefined} target={active.item.downloadUrl.startsWith("https:")?"_blank":undefined} rel="noopener noreferrer" onClick={()=>playCatalogFeedback("open")}><Download size={18} aria-hidden="true"/><span>Baixar {active.kind==="assets"?"asset":"arquivo"}</span><ArrowUpRight size={15} className="rf-preview-tile-arrow" aria-hidden="true"/></a>}
     <Link className={"rf-preview-tile"+(active.item.downloadUrl&&active.item.availability==="available"?"":" primary")} href={active.item.href} data-cinema-motion="open" onClick={()=>{playCatalogFeedback("open");cancelStep();flight.current();setActive(null);}}><ScanLine size={18} aria-hidden="true"/><span>Ver detalhes</span></Link>
     {catalogPresentationUrl(active.item.sourceUrl)&&<a className="rf-preview-tile" href={active.item.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={()=>playCatalogFeedback("open")}><ArrowUpRight size={18} aria-hidden="true"/><span>{active.item.sourceUrl?.includes("github.com/")?"GitHub":"Fonte"}</span></a>}
     <button type="button" className="rf-preview-tile" onClick={()=>{playCatalogFeedback("hype");void copyLink(active);}}><Share2 size={18} aria-hidden="true"/><span>Copiar link</span></button>
     {previewEntries().length>1&&<button type="button" className="rf-preview-tile" data-preview-next="" onClick={step}><ArrowRight size={18} aria-hidden="true"/><span>Próximo modelo</span></button>}
    </div>
   </div>
   {cinematic&&<div className="rf-preview-projector" data-preview-projector="" aria-hidden="true"><i/><i/></div>}
   </ShowcaseTilt>
  </div>}
 </ReferenceShell>;
}
