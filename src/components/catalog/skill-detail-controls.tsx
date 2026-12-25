"use client";
import {ElasticFeedbackText} from "@/components/ui/elastic-label";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {ArrowUpRight,BookOpen,Check,ChevronLeft,ChevronRight,Copy,Layers,Share2,Star} from "lucide-react";
import {communityRequest,enc} from "@/components/community/phase4-client";
import type {SkillPreview} from "@/lib/skill-detail";


function saved(key:string){try{return localStorage.getItem(key)==="1";}catch{return false;}}
async function copy(text:string){if(!navigator.clipboard)throw new Error("Clipboard indisponível");await navigator.clipboard.writeText(text);}
export function SkillDetailActions({slug,title,resourceKey}:{slug:string;title:string;resourceKey?:string}){
 const key=resourceKey?"roforge:favorite:"+resourceKey:"roforge:skill-favorite:"+slug;
 const [favorite,setFavorite]=useState(false),[status,setStatus]=useState("");

 useEffect(()=>{setFavorite(saved(key));},[key]);

 function toggleFavorite(){
  const next=!favorite;
  try{localStorage.setItem(key,next?"1":"0");setFavorite(next);setStatus(next?"Favorito salvo neste dispositivo.":"Favorito removido deste dispositivo.");}
  catch{setStatus("Não foi possível salvar neste dispositivo.");}
 }
 async function share(){
  try{const canShare=typeof navigator.share==="function";if(canShare)await navigator.share({title,url:window.location.href});else await copy(window.location.href);setStatus(canShare?"Compartilhamento concluído.":"Link copiado.");}
  catch(e){if(e instanceof Error&&e.name==="AbortError")return;setStatus("Não foi possível compartilhar. Copie o endereço do navegador.");}
 }

 return <div className="skill-detail-action-wrap">
  <div className="skill-detail-action-bar">
   <button type="button" onClick={toggleFavorite} aria-pressed={favorite} title="Salvar favorito neste dispositivo"><Star size={20} fill={favorite?"currentColor":"none"}/><span>{favorite?"Favoritado":"Favoritar"}</span></button>
   <button type="button" onClick={()=>void share()}><Share2 size={20}/><span>Compartilhar</span></button>


  </div>
  {status&&<small className="skill-action-feedback" role="status"><ElasticFeedbackText>{status}</ElasticFeedbackText></small>}
 </div>;
}

export function SkillCodePreview({code,language}:{code:string;language:string}){
 const [status,setStatus]=useState<"idle"|"copied"|"error">("idle");
 async function handle(){try{await copy(code);setStatus("copied");}catch{setStatus("error");}}
 return <div className="skill-code-preview"><div><strong>Exemplo{language?" · "+language:""}</strong><button type="button" onClick={()=>void handle()} aria-label={status==="copied"?"Código copiado":"Copiar código"}>{status==="copied"?<Check size={17}/>:<Copy size={17}/>}</button></div><pre><code>{code}</code></pre>{status!=="idle"&&<small role="status"><ElasticFeedbackText>{status==="copied"?"Código copiado":"Selecione o código para copiar."}</ElasticFeedbackText></small>}</div>;
}

type Tile={href:string;title:string;subtitle:string};
function DetailCarousel({title,tiles,collections=false,empty}:{title:string;tiles:Tile[];collections?:boolean;empty?:string}){
 const track=useRef<HTMLDivElement>(null);
 const [centered,setCentered]=useState(0);
 useEffect(()=>{
  const element=track.current;if(!element)return;
  let frame=0;
  const sync=()=>{
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
    const half=Math.max(1,element.clientWidth/2);
    const center=element.scrollLeft+half;
    const radius=half*1.35;
    const slots=Array.from(element.children) as HTMLElement[];
    let nearest=0,best=Infinity;
    slots.forEach((slot,index)=>{
     const distance=slot.offsetLeft+slot.offsetWidth/2-center;
     const absolute=Math.abs(distance);
     if(absolute<best){best=absolute;nearest=index;}
     const normalized=Math.max(-1,Math.min(1,distance/half));
     const progress=Math.min(1,absolute/Math.max(1,slot.offsetWidth));
     const focus=1-progress*progress*(3-2*progress);
     const drop=radius-Math.sqrt(Math.max(0,radius*radius-(normalized*half)**2));
     slot.style.setProperty("--zoom",String(.5+.5*focus));
     slot.style.setProperty("--drop",drop*.38+"px");
     slot.style.setProperty("--turn",(-normalized*18)+"deg");
     slot.style.zIndex=String(1000-Math.round(absolute));
    });
    setCentered(previous=>previous===nearest?previous:nearest);
   });
  };
  sync();element.addEventListener("scroll",sync,{passive:true});
  const observer=new ResizeObserver(sync);observer.observe(element);
  return()=>{cancelAnimationFrame(frame);element.removeEventListener("scroll",sync);observer.disconnect();};
 },[tiles.length]);
 function centerAt(index:number){
  const el=track.current,slot=el?.children[index] as HTMLElement|undefined;
  if(!el||!slot)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="off";
  el.scrollTo({left:slot.offsetLeft+slot.offsetWidth/2-el.clientWidth/2,behavior:reduced?"auto":"smooth"});
 }
 function scroll(direction:number){centerAt(centered+direction);}
 return <section className="skill-related-carousel" aria-label={title}>
  <div className="skill-related-head"><Layers size={22}/><h2>{title}</h2>{tiles.length>0&&<div className="skill-related-arrows"><button type="button" disabled={centered===0} onClick={()=>scroll(-1)} aria-label={"Anterior: "+title}><ChevronLeft size={19}/></button><button type="button" disabled={centered===tiles.length-1} onClick={()=>scroll(1)} aria-label={"Próximo: "+title}><ChevronRight size={19}/></button></div>}</div>
  {tiles.length?<div className="skill-related-track" ref={track}>{tiles.map((tile,index)=><div key={tile.href} className="skill-related-slot" data-centered={index===centered}><Link href={tile.href} className="skill-related-tile" onFocus={()=>{if(index!==centered)centerAt(index);}} onClick={event=>{if(index!==centered){event.preventDefault();centerAt(index);}}}>{collections?<Layers size={29}/>:<BookOpen size={29}/>}<strong>{tile.title}</strong><small>{tile.subtitle}</small></Link></div>)}</div>:<div className="skill-related-empty"><p>{empty}</p>{collections&&<Link href="/catalogo/colecoes">Explorar coleções <ArrowUpRight size={14}/></Link>}</div>}
 </section>;
}
export function SkillDetailRecommendations({related,resourceKey}:{related:SkillPreview[];resourceKey:string}){
 const [state,setState]=useState<{key:string;tiles:Tile[];status:"loading"|"ready"|"error"}>({key:resourceKey,tiles:[],status:"loading"});
 useEffect(()=>{
  let live=true;
  communityRequest("/api/v3/community/collections/for/"+enc(resourceKey)).then(data=>{
   if(!live)return;
   const rows=Array.isArray(data.results)?data.results as Array<{id:string;title:string;visibility:string}>:[];
   setState({key:resourceKey,status:"ready",tiles:rows.filter(x=>x.visibility==="public"&&typeof x.id==="string"&&typeof x.title==="string").slice(0,12).map(x=>({href:"/catalogo/colecoes/"+encodeURIComponent(x.id),title:x.title,subtitle:"Coleção pública"}))});
  }).catch(()=>{if(live)setState({key:resourceKey,tiles:[],status:"error"});});
  return()=>{live=false;};
 },[resourceKey]);
 const current=state.key===resourceKey?state:{tiles:[],status:"loading"};
 return <div className="skill-recommendations">
  <DetailCarousel title="Mais da categoria" tiles={related.map(x=>({href:x.href,title:x.title,subtitle:x.category}))} empty="Ainda não há outras Skills nesta categoria."/>
  <DetailCarousel title="Coleções relacionadas" tiles={current.tiles} collections empty={current.status==="loading"?"Buscando coleções…":current.status==="error"?"Coleções temporariamente indisponíveis.":"Nenhuma coleção pública inclui esta Skill."}/>
 </div>;
}

