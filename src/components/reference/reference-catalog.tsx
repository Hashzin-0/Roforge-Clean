"use client";
import {useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type MouseEvent} from "react";
import Link from "next/link";
import {searchReferenceShelf} from "@/app/catalogo/reference-actions";
import type {CatalogShelfKind,ShelfPage,ShelfPreview} from "@/lib/catalog-shelf-pagination";
import {ReferenceFooter} from "./reference-footer";
import {ReferenceShell} from "./reference-shell";
import {ReferencePreview,previewShape,type PreviewShape} from "./reference-preview";
import {CatalogShowcaseCard,ShowcaseTilt} from "@/components/catalog/catalog-showcase-card";
import {Download,ArrowUpRight,Share2,Search,ChevronLeft,ChevronRight,ScanLine,ArrowRight} from "lucide-react";
import {catalogPresentationUrl} from "@/components/catalog/catalog-presentation";
import {cardFlight} from "@/components/catalog/card-flight";
import {previewStepMotion} from "@/components/catalog/preview-step-motion";
import {useCatalogFieldTransition} from "@/components/catalog/catalog-field-transition";
import {playCatalogFeedback} from "@/components/catalog/catalog-feedback";


type Group={kind:CatalogShelfKind;title:string;description:string;href:string;page:ShelfPage};
type Kind=CatalogShelfKind|"plugins";
type Entry={item:ShelfPreview;kind:Kind;index:number;shape:PreviewShape};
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
export function ReferenceCatalog({groups}:{groups:Group[]}){
 const [query,setQuery]=useState(""),[term,setTerm]=useState(""),[kind,setKind]=useState<"all"|Kind>("all"),[sort,setSort]=useState("top"),[view,setView]=useState<"grid"|"lst"|"carousel">("grid");
 const transition=useCatalogFieldTransition(kind);
 function changeCategory(next:"all"|Kind){if(next===kind)return;transition.capture(next);setKind(next);setExpanded({});}
 const [favorites,setFavorites]=useState<Record<string,Entry>>({}),[onlyFav,setOnlyFav]=useState(false),[uses,setUses]=useState<Record<string,number>>({});
 const [pages,setPages]=useState<Record<string,ShelfPage>>(()=>Object.fromEntries(groups.map(g=>[g.kind,g.page])));
 const [loading,setLoading]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const [active,setActive]=useState<Entry|null>(null),[origin,setOrigin]=useState({x:0,y:0}),[accent,setAccent]=useState(color(0));
 const [plugins,setPlugins]=useState<ShelfPreview[]>([]);
 useEffect(()=>{
  const controller=new AbortController();
  type Plugin={audit_status?:string;id:string;title:string;description:string;category:string;status:string;availability?:ShelfPreview["availability"];author?:{display_name:string;username:string;avatar_url?:string}|null;metrics?:ShelfPreview["metrics"]};
  fetch("/api/v3/community/submissions?kind=plugin&sort=recent&limit=100",{cache:"no-store",signal:controller.signal})
   .then(async r=>{if(!r.ok)throw Error();return await r.json() as {results?:Plugin[]};})
   .then(data=>setPlugins((data.results??[]).filter(x=>x.status==="approved").map(x=>({
    href:"/catalogo/plugin/"+encodeURIComponent(x.id),title:x.title,description:x.description,category:x.category,
    origin:"community",author:x.author?.display_name,avatarUrl:x.author?.avatar_url,authorUrl:x.author?"/perfil/"+encodeURIComponent(x.author.username):undefined,
    availability:x.availability??"available",auditStatus:x.audit_status,submissionId:x.id,resourceKey:"community:"+x.id,metrics:x.metrics
   })))).catch(()=>{});
  return()=>controller.abort();
 },[]);
 const allGroups=useMemo<Array<{kind:Kind;title:string;description:string;href:string;page:ShelfPage}>>(()=>[
  ...groups,{kind:"plugins",title:"Plugins",description:"Integrações da comunidade.",href:"/catalogo/plugin",page:{items:plugins,total:plugins.length,nextOffset:null}}
 ],[groups,plugins]);
 const [expanded,setExpanded]=useState<Record<string,boolean>>({});
 const search=useRef<HTMLInputElement>(null),close=useRef<HTMLButtonElement>(null),last=useRef<HTMLElement|null>(null),modal=useRef<HTMLDivElement>(null);
 const opening=useRef(false),face=useRef<HTMLDivElement>(null),flight=useRef<()=>void>(()=>{}),closing=useRef(false);
 const stageStep=useRef<{phase:"exit"|"enter";href:string;returnFocus:boolean;cancel:()=>void}|null>(null);
 const toastTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const notify=(text:string)=>{setMessage(text);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setMessage(""),2400);};
 useEffect(()=>{setFavorites(stored("rf-reference-favorites",{}));setUses(stored("rf-reference-uses",{}));return()=>clearTimeout(toastTimer.current);},[]);
 useEffect(()=>{const timer=setTimeout(()=>setTerm(query.trim()),160);return()=>clearTimeout(timer);},[query]);
 useEffect(()=>{
  let current=true;
  if(!term&&sort==="top"){setPages(Object.fromEntries(groups.map(g=>[g.kind,g.page])));setLoading(false);setError("");return;}
  setLoading(true);setError("");
  Promise.all(groups.filter(g=>kind==="all"||g.kind===kind).map(async g=>[g.kind,await searchReferenceShelf({kind:g.kind,query:term,offset:0,alphabetical:sort==="az"})] as const))
   .then(rows=>{if(current)setPages(Object.fromEntries(rows));})
   .catch(()=>{if(current)setError("Não foi possível consultar o catálogo.");})
   .finally(()=>{if(current)setLoading(false);});
  return()=>{current=false;};
 },[term,kind,sort,groups]);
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
  playCatalogFeedback("open");last.current=e.currentTarget;opening.current=true;setOrigin({x:e.clientX||innerWidth/2,y:e.clientY||innerHeight/2});setAccent(color(entry.index));setActive(entry);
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
  if(!active||shown.length<2||closing.current||root?.dataset.flight||stageStep.current)return;
  const i=shown.findIndex(e=>e.item.href===active.item.href),next=shown[(i+1)%shown.length];
  const select=()=>{
   last.current=[...document.querySelectorAll<HTMLElement>(".rf-reference-shelf [data-cinema-href]")].find(el=>el.dataset.cinemaHref===next.item.href)??last.current;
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
   const next=await searchReferenceShelf({kind:k,query:term,offset:page.nextOffset,alphabetical:sort==="az"});
   setPages(old=>({...old,[k]:{...next,items:[...old[k].items,...next.items]}}));
  }catch{notify("Não foi possível carregar mais itens.");}finally{setLoading(false);}
 }
 const total=onlyFav?entries.length:allGroups.filter(g=>kind==="all"||g.kind===kind).reduce((n,g)=>n+(g.kind==="plugins"?plugins.filter(x=>[x.title,x.description].join(" ").toLowerCase().includes(term.toLowerCase())).length:pages[g.kind]?.total??0),0);
 // Keep the landing view in the same order as the visual preview, with
 // illustrated assets first. Search, filtering and pagination still use real records.
 const displayed=(k:Kind)=>entries.filter(e=>e.kind===k).sort((a,b)=>{
  if(sort==="use")return (uses[b.item.href]??0)-(uses[a.item.href]??0);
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
    [g.kind,await searchReferenceShelf({kind:g.kind,query:term,offset:pages[g.kind].nextOffset!,alphabetical:sort==="az"})] as const));
   setPages(old=>{const next={...old};for(const [k,page] of rows)next[k]={...page,items:[...old[k].items,...page.items]};return next;});
  }catch{notify("Não foi possível carregar mais itens.");}finally{setLoading(false);}
 }
 function scrollCarousel(button:HTMLElement,direction:number){
  const track=button.closest("section")?.querySelector<HTMLElement>(".rf-carousel");
  const card=track?.querySelector<HTMLElement>(".rf-showcase-wrap");
  if(track&&card)track.scrollBy({left:direction*(card.offsetWidth+parseFloat(getComputedStyle(track).columnGap||"20")),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }
 function shelfHead(title:string){
  return <div className="rf-reference-shelf-head"><h2>{title}</h2>
   {view==="carousel"&&<div className="rf-catalog-arrows"><button onClick={e=>scrollCarousel(e.currentTarget,-1)} aria-label="Voltar no carrossel"><ChevronLeft size={18}/></button><button onClick={e=>scrollCarousel(e.currentTarget,1)} aria-label="Avançar no carrossel"><ChevronRight size={18}/></button></div>}
  </div>;
 }
 const renderCard=(entry:Entry)=><CatalogShowcaseCard key={entry.kind+":"+entry.item.href} item={entry.item} kind={entry.kind} favorite={!!favorites[entry.item.href]} onFavorite={()=>toggle(entry)} onOpen={e=>open(entry,e)}/>;
 const group=allGroups.find(g=>g.kind===kind);
 const shown=group?displayed(group.kind):combined;
 const title=group?.title??"Recursos";
 const gridClass="grid "+(view==="lst"?"lst":view==="carousel"?"rf-carousel":"");
 return <ReferenceShell variant="catalog"><span id="top"/>
  <div className="rf-catalog-intro">
   <div className="rf-catalog-heading"><span>BIBLIOTECA ROFORGE</span><h1>Catálogo</h1><p>Recursos do catálogo Roforge.</p></div>
   <label className="rf-catalog-search"><Search size={19} aria-hidden="true"/><input ref={search} type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar nome, tema ou autor..." aria-label="Buscar no catálogo"/></label>
   <div className="rf-catalog-filter-bar">
   <div className="rf-catalog-categories" aria-label="Categorias">
    <button aria-pressed={kind==="all"} onClick={()=>changeCategory("all")}>Todos</button>
    {[...allGroups].sort((a,b)=>Number(b.kind==="assets")-Number(a.kind==="assets")).map(g=><button key={g.kind} aria-pressed={kind===g.kind} onClick={()=>changeCategory(g.kind)}>{g.title}</button>)}
   </div>
   <div className="tb rf-catalog-options">
    <button className={onlyFav?"on":""} aria-pressed={onlyFav} onClick={()=>setOnlyFav(v=>!v)}>♥ Favoritos</button>
    <select value={sort} onChange={e=>{setSort(e.target.value);setExpanded({});}} aria-label="Ordenar"><option value="top">Destaques</option><option value="use">Mais copiados</option><option value="az">A a Z</option></select>
    {(["grid","lst","carousel"] as const).map((v,i)=><button key={v} className={"vw "+(view===v?"on":"")} aria-pressed={view===v} onClick={()=>setView(v)}>{["Grade","Lista","Carrossel"][i]}</button>)}
   </div>
   </div>
  </div>
  <main className="cat" ref={transition.root}>
   {loading&&<p role="status">Buscando recursos…</p>}{error&&<p role="alert">{error}</p>}
   {!loading&&total===0?<div id="empty"><h2>Nada por aqui.</h2><button className="btn p" onClick={()=>{setQuery("");setKind("all");setOnlyFav(false);setSort("top");}}>Limpar filtros</button></div>:
    <section className="rf-reference-shelf" aria-label={title}>
     <div className="rf-catalog-section-heading">{shelfHead(title)}<span>{format(total)} recursos</span></div>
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
     {shown.length>1&&<button type="button" className="rf-preview-tile" data-preview-next="" onClick={step}><ArrowRight size={18} aria-hidden="true"/><span>Próximo modelo</span></button>}
    </div>
   </div>
   <div className="rf-preview-projector" data-preview-projector="" aria-hidden="true"><i/><i/></div>
   </ShowcaseTilt>
  </div>}
 </ReferenceShell>;
}
