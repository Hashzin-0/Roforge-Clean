"use client";
import {catalogTabHref,readCatalogTab,type CatalogTab} from "@/lib/catalog-tabs";
import {useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type MouseEvent} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {searchReferenceCarousels,searchReferenceShelf} from "@/app/catalogo/reference-actions";
import type {CatalogShelfKind,ShelfPage,ShelfPreview} from "@/lib/catalog-shelf-pagination";
import type {CatalogCarousel} from "@/lib/catalog-carousel-groups";
import {compareCatalogItems,type CatalogCounters,type CatalogSort} from "@/lib/catalog-order";
import {observeResourceUsage} from "@/components/security/usage-indicator";
import {FloatingField} from "@/components/ui/floating-field";
import {ReferenceCatalogOptions,type CatalogView} from "./reference-catalog-options";
import {ReferenceCatalogCarousel} from "./reference-catalog-carousel";
import {getReferenceHype} from "./reference-catalog-hype";
import {ReferenceFooter} from "./reference-footer";
import {ReferenceShell} from "./reference-shell";
import {ReferencePreview,previewShape,type PreviewShape} from "./reference-preview";
import {CatalogShowcaseCard,ShowcaseTilt} from "@/components/catalog/catalog-showcase-card";
import {Download,ArrowUpRight,Share2,Search,ScanLine,ArrowRight} from "lucide-react";
import {catalogPresentationUrl} from "@/components/catalog/catalog-presentation";
import {cardFlight} from "@/components/catalog/card-flight";
import {previewStepMotion} from "@/components/catalog/preview-step-motion";
import {useCatalogFieldTransition} from "@/components/catalog/catalog-field-transition";
import {officialStudioPreview} from "@/lib/official-studio-plugin";
import {playCatalogFeedback} from "@/components/catalog/catalog-feedback";


type Group={kind:CatalogShelfKind;title:string;description:string;href:string;page:ShelfPage};
type Kind=Exclude<CatalogTab,"all">;
type Entry={item:ShelfPreview;kind:Kind;index:number;shape:PreviewShape};
const toEntries=(items:readonly ShelfPreview[],kind:Kind):Entry[]=>items.map((item,index)=>({
 item,kind,index,shape:previewShape(kind==="plugins"?"mcps":kind,item.title,index)
}));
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
export function ReferenceCatalog({groups,initialTab="all"}:{groups:Group[];initialTab?:CatalogTab}){
 const [query,setQuery]=useState(""),[term,setTerm]=useState(""),[kind,setKind]=useState<CatalogTab>(initialTab),[sort,setSort]=useState<CatalogSort>("top"),[view,setView]=useState<CatalogView>("carousel");
 const transition=useCatalogFieldTransition(kind);
 const tabParam=useSearchParams()?.get("tab");
 const urlTab=tabParam===undefined?initialTab:readCatalogTab(tabParam);
 useLayoutEffect(()=>{
  if(urlTab===kind)return;
  transition.capture(urlTab);setKind(urlTab);setExpanded({});
 },[urlTab,kind,transition.capture]);
 function changeCategory(next:CatalogTab){
  if(next===kind)return;
  window.history.pushState(null,"",catalogTabHref(next,window.location.search));
 }
 const [shelves,setShelves]=useState<{key:string;rows:CatalogCarousel[];failed?:boolean}>();
 const shelfRequest=useRef(0);
 const [moreBusy,setMoreBusy]=useState<string>();
 const [hype,setHype]=useState<{key:string;items:ShelfPreview[];failed?:boolean}>();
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
 const currentShelves=shelves?.key===shelfKey?shelves:undefined;
 const currentHype=hype?.key===shelfKey?hype:undefined;
 const [pages,setPages]=useState<Record<string,ShelfPage>>(()=>Object.fromEntries(groups.map(g=>[g.kind,g.page])));
 const [loading,setLoading]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const [active,setActive]=useState<Entry|null>(null),[origin,setOrigin]=useState({x:0,y:0}),[accent,setAccent]=useState(color(0));
 const [plugins,setPlugins]=useState<ShelfPreview[]>(()=>[officialStudioPreview()]);
 useEffect(()=>{
  const controller=new AbortController();
  type Plugin={audit_status?:string;id:string;title:string;description:string;category:string;status:string;availability?:ShelfPreview["availability"];author?:{display_name:string;username:string;avatar_url?:string}|null;metrics?:ShelfPreview["metrics"]};
  fetch("/api/v3/community/submissions?kind=plugin&sort=recent&limit=100",{cache:"no-store",signal:controller.signal})
   .then(async r=>{if(!r.ok)throw Error();return await r.json() as {results?:Plugin[]};})
   .then(data=>setPlugins([officialStudioPreview(),...(data.results??[]).filter(x=>x.status==="approved").map(x=>({
    href:"/catalogo/plugin/"+encodeURIComponent(x.id),title:x.title,description:x.description,category:x.category,
    origin:"community",author:x.author?.display_name,avatarUrl:x.author?.avatar_url,authorUrl:x.author?"/perfil/"+encodeURIComponent(x.author.username):undefined,
    availability:x.availability??"available",auditStatus:x.audit_status,submissionId:x.id,resourceKey:"community:"+x.id,metrics:x.metrics
   }))])).catch(()=>{});
  return()=>controller.abort();
 },[]);
 const allGroups=useMemo<Array<{kind:Kind;title:string;description:string;href:string;page:ShelfPage}>>(()=>[
  ...groups,{kind:"plugins",title:"Plugins",description:"Integração oficial e plugins da comunidade.",href:catalogTabHref("plugins"),page:{items:plugins,total:plugins.length,nextOffset:null}}
 ],[groups,plugins]);
 const [expanded,setExpanded]=useState<Record<string,boolean>>({});
 const search=useRef<HTMLInputElement>(null),close=useRef<HTMLButtonElement>(null),last=useRef<HTMLElement|null>(null),modal=useRef<HTMLDivElement>(null);
 const activeShelf=useRef<HTMLElement|null>(null);
 const opening=useRef(false),face=useRef<HTMLDivElement>(null),flight=useRef<()=>void>(()=>{}),closing=useRef(false);
 const stageStep=useRef<{phase:"exit"|"enter";href:string;returnFocus:boolean;cancel:()=>void}|null>(null);
 const toastTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const notify=(text:string)=>{setMessage(text);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setMessage(""),2400);};
 useEffect(()=>{setFavorites(stored("rf-reference-favorites",{}));setUses(stored("rf-reference-uses",{}));return()=>clearTimeout(toastTimer.current);},[]);
 useEffect(()=>{const timer=setTimeout(()=>setTerm(query.trim()),160);return()=>clearTimeout(timer);},[query]);
 useEffect(()=>{
  let current=true;
  if(!term&&!alphabetical){setPages(Object.fromEntries(groups.map(g=>[g.kind,g.page])));setLoading(false);setError("");return;}
  setLoading(true);setError("");
  Promise.all(groups.filter(g=>kind==="all"||g.kind===kind).map(async g=>[g.kind,await searchReferenceShelf({kind:g.kind,query:term,offset:0,alphabetical,descending})] as const))
   .then(rows=>{if(current)setPages(Object.fromEntries(rows));})
   .catch(()=>{if(current)setError("Não foi possível consultar o catálogo.");})
   .finally(()=>{if(current)setLoading(false);});
  return()=>{current=false;};
 },[term,kind,alphabetical,descending,groups]);
 useEffect(()=>{
  if(!grouped)return;
  const request=++shelfRequest.current,controller=new AbortController();
  setMoreBusy(undefined);
  setShelves(undefined);
  setHype(undefined);
  void searchReferenceCarousels({kind:grouped,query:term,offset:0,alphabetical,descending})
    .then(rows=>{if(shelfRequest.current===request)setShelves({key:shelfKey,rows});})
    .catch(()=>{if(shelfRequest.current===request)setShelves({key:shelfKey,rows:[],failed:true});});
  void getReferenceHype(grouped,controller.signal,term)
    .then(items=>{if(!controller.signal.aborted)setHype({key:shelfKey,items});})
    .catch(()=>{if(!controller.signal.aborted)setHype({key:shelfKey,items:[],failed:true});});
  return()=>{if(shelfRequest.current===request)shelfRequest.current=request+1;controller.abort();};
 },[grouped,shelfKey,term,alphabetical,descending]);

 async function moreInCarousel(row:CatalogCarousel){
  if(!grouped||row.page.nextOffset===null||moreBusy)return;
  const request=shelfRequest.current;
  setMoreBusy(row.id);
  try{
   const [next]=await searchReferenceCarousels({kind:grouped,query:term,offset:row.page.nextOffset,alphabetical,descending,id:row.id});
   if(shelfRequest.current!==request||!next)return;
   setShelves(old=>old?.key!==shelfKey?old:{...old,rows:old.rows.map(current=>current.id===row.id?{
    ...next,page:{...next.page,items:[...current.page.items,...next.page.items]}
   }:current)});
  }catch{if(shelfRequest.current===request)notify("Não foi possível carregar mais itens deste carrossel.");}
  finally{if(shelfRequest.current===request)setMoreBusy(undefined);}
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
  if(last.current&&face.current){
   flight.current=cardFlight(last.current,face.current,false,()=>close.current?.focus({preventScroll:true}));
  }
 },[active]);
 useLayoutEffect(()=>{
  const change=stageStep.current,root=face.current;
  if(!change||change.phase!=="enter"||!root||change.href!==active?.item.href)return;
  change.cancel();
  const ready=previewStepMotion(root,"enter");
  change.cancel=ready.cancel;
  playCatalogFeedback("lock");
  void ready.finished.then(()=>{
   if(stageStep.current!==change)return;
   ready.cancel();stageStep.current=null;delete root.dataset.previewStep;root.removeAttribute("aria-busy");
   if(change.returnFocus)root.querySelector<HTMLButtonElement>("[data-preview-next]")?.focus({preventScroll:true});
  });
 },[active]);
 useEffect(()=>()=>{flight.current();stageStep.current?.cancel();stageStep.current=null;},[]);
 const entries=useMemo(()=>{
  if(onlyFav)return Object.values(favorites).filter(e=>(kind==="all"||e.kind===kind)&&[e.item.title,e.item.description].join(" ").toLowerCase().includes(term.toLowerCase()));
  return allGroups.flatMap(g=>kind!=="all"&&kind!==g.kind?[]:(g.kind==="plugins"?plugins.filter(x=>[x.title,x.description].join(" ").toLowerCase().includes(term.toLowerCase())):pages[g.kind]?.items??[]).map((item,i)=>({item,kind:g.kind,index:i,shape:previewShape(g.kind==="plugins"?"mcps":g.kind,item.title,i)})));
 },[onlyFav,favorites,kind,term,allGroups,pages,plugins]);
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
  const finish=()=>{if(el)el.style.visibility="hidden";setActive(null);closing.current=false;last.current?.focus({preventScroll:true});};
  if(el&&last.current&&face.current&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&document.documentElement.dataset.motion!=="off"){
   el.animate([{backgroundColor:"var(--rfref-bg)"},{backgroundColor:"transparent"}],{duration:800,easing:"cubic-bezier(.22,.68,.22,1)",fill:"forwards"});
   flight.current=cardFlight(last.current,face.current,true,finish);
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
  if(!root||document.documentElement.dataset.motion==="off"||matchMedia("(prefers-reduced-motion: reduce)").matches){select();return;}
  playCatalogFeedback("travel");
  const artwork=catalogPresentationUrl(next.item.previewUrl);
  if(artwork){const image=new Image();image.src=artwork;}
  const focused=root.contains(document.activeElement)&&document.activeElement?.matches("[data-preview-next]");
  if(focused)close.current?.focus({preventScroll:true});
  const depart=previewStepMotion(root,"exit");
  const change={phase:"exit" as "exit"|"enter",href:next.item.href,returnFocus:!!focused,cancel:depart.cancel};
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
 const total=onlyFav?entries.length:allGroups.filter(g=>kind==="all"||g.kind===kind).reduce((n,g)=>n+(g.kind==="plugins"?plugins.filter(x=>[x.title,x.description].join(" ").toLowerCase().includes(term.toLowerCase())).length:pages[g.kind]?.total??0),0);
 // Keep the landing view in the same order as the visual preview, with
 // illustrated assets first. Search, filtering and pagination still use real records.
 const order=(list:Entry[])=>list.sort((a,b)=>compareCatalogItems(a.item,b.item,sort,counters,uses));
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
  displayed(g.kind).length>(expanded.all?Infinity:g.kind==="assets"?8:2)||(g.kind!=="plugins"&&pages[g.kind]?.nextOffset!=null));
 async function moreAll(){
  if(!expanded.all){setExpanded(old=>({...old,all:true}));return;}
  if(loading)return;
  setLoading(true);
  try{
   const rows=await Promise.all(groups.filter(g=>pages[g.kind]?.nextOffset!=null).map(async g=>
    [g.kind,await searchReferenceShelf({kind:g.kind,query:term,offset:pages[g.kind].nextOffset!,alphabetical,descending})] as const));
   setPages(old=>{const next={...old};for(const [k,page] of rows)next[k]={...page,items:[...old[k].items,...page.items]};return next;});
  }catch{notify("Não foi possível carregar mais itens.");}finally{setLoading(false);}
 }
 const renderCard=(entry:Entry)=><CatalogShowcaseCard key={entry.kind+":"+entry.item.href} item={entry.item} kind={entry.kind} favorite={!!favorites[entry.item.href]} onFavorite={()=>toggle(entry)} onOpen={e=>open(entry,e)}/>;
 const group=allGroups.find(g=>g.kind===kind);
 const shown=group?displayed(group.kind):combined;
 const title=group?.title??"Recursos";
 const gridClass="grid "+(view==="lst"?"lst":"rf-double-grid");
 const trending=grouped?toEntries(currentHype?.items??[],grouped):[];
 const rows=grouped?currentShelves?.rows.map(row=>({...row,entries:order(toEntries(row.page.items,grouped))}))??[]:[];
 function previewEntries(){
  const id=activeShelf.current?.dataset.carouselId;
  if(id==="trending")return trending;
  if(id==="all")return shown;
  if(!group&&id)return displayed(id as Kind).slice(0,8);
  return rows.find(row=>row.id===id)?.entries??shown;
 }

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
   {loading&&<p role="status">Buscando recursos…</p>}{error&&<p role="alert">{error}</p>}
   {view==="carousel"&&grouped&&currentShelves&&!currentShelves.failed&&(rows.length>0||trending.length>0)?
    <>
     {trending.length>0?<ReferenceCatalogCarousel id="trending" title="Em alta" caption="Mais hypados pela comunidade" count={trending.length}>
      {trending.map(renderCard)}
     </ReferenceCatalogCarousel>:!term&&<section className="rf-reference-shelf rf-theme-shelf rf-trending-empty" aria-label="Em alta">
      <h2>Em alta</h2><p>{!currentHype?"Consultando os hypes da comunidade…":currentHype.failed?"Ranking da comunidade indisponível.":"Ainda não há hypes públicos nesta categoria."}</p>
     </section>}
     {rows.map(row=><ReferenceCatalogCarousel key={kind+":"+row.id} id={row.id} title={row.title} count={row.page.total}
      more={row.page.nextOffset!==null?()=>void moreInCarousel(row):undefined} pending={moreBusy===row.id}>
      {row.entries.map(renderCard)}
     </ReferenceCatalogCarousel>)}
     {group&&<Link className="rf-reference-all" href={group.href}>Explorar {group.title} ↗</Link>}
    </>:
    view==="carousel"&&kind==="all"&&!onlyFav&&total>0?
    orderedGroups.filter(g=>displayed(g.kind).length>0).map(g=>{
     const list=displayed(g.kind),count=g.kind==="plugins"?list.length:pages[g.kind]?.total??list.length;
     return <ReferenceCatalogCarousel key={g.kind} id={g.kind} title={g.title} caption={g.description} count={count}
      more={count>list.length?()=>changeCategory(g.kind):undefined}>{list.slice(0,8).map(renderCard)}</ReferenceCatalogCarousel>;
    }):
    view==="carousel"&&shown.length>0?
    <ReferenceCatalogCarousel id="all" title={title} count={total}
     caption={grouped&&currentShelves?.failed?"Subcategorias indisponíveis; mostrando os recursos da categoria.":grouped&&!currentShelves?"Organizando por tema…":undefined}
     more={!onlyFav&&group&&group.kind!=="plugins"&&pages[group.kind]?.nextOffset!=null?()=>void more(group.kind as CatalogShelfKind):undefined} pending={loading}>
     {shown.map(renderCard)}
    </ReferenceCatalogCarousel>:
    !loading&&total===0?<div id="empty"><h2>Nada por aqui.</h2><button className="btn p" onClick={()=>{setQuery("");setTerm("");setKind("all");setOnlyFav(false);setSort("top");}}>Limpar filtros</button></div>:
    <section className="rf-reference-shelf" aria-label={title}>
     <div className="rf-catalog-section-heading"><h2>{title}</h2><span>{format(total)} recursos</span></div>
     <div className={gridClass} data-tab-field-track="">{shown.map(renderCard)}</div>
     {!group&&canLoad&&<button className="rf-reference-more" disabled={loading} onClick={()=>void moreAll()}>Mais recursos</button>}
     {group&&<>
      {!onlyFav&&group.kind!=="plugins"&&pages[group.kind]?.nextOffset!=null&&
       <button className="rf-reference-more" disabled={loading} onClick={()=>{if(group.kind!=="plugins")void more(group.kind);}}>Mais de {group.title}</button>}
      <Link className="rf-reference-all" href={group.href}>Explorar {group.title} ↗</Link>
     </>}
    </section>}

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
     if(event.pointerType!=="mouse"||document.documentElement.dataset.motion==="off"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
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
   <div className="rf-preview-projector" data-preview-projector="" aria-hidden="true"><i/><i/></div>
   </ShowcaseTilt>
  </div>}
 </ReferenceShell>;
}
