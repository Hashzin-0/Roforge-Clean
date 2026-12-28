"use client";
import {attachSkillInteractions} from "./skill-interactions";
import {useCallback,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {BookOpen,FolderOpen,Images,Terminal,ShieldCheck,MessagesSquare,Network,Milestone,CircleHelp,GalleryHorizontal} from "lucide-react";
import {BeveledTabStroke} from "./beveled-tab-stroke";
export type DetailTab={id:string;title:string;content:ReactNode;prefetch?:boolean};
export function SkillDetailTabs({tabs,layout="horizontal"}:{tabs:DetailTab[];layout?:"horizontal"|"sidebar"}){
 useEffect(attachSkillInteractions,[]);
 const [selected,setSelected]=useState(tabs[0]?.id??"");
 const [opened,setOpened]=useState<string[]>([]);
 const [leaving,setLeaving]=useState<string|null>(null);
 const [direction,setDirection]=useState(1);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const stage=useRef<HTMLDivElement>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 const select=useCallback((id:string)=>{
  if(id===selected)return;
  setDirection(tabs.findIndex(t=>t.id===id)>=tabs.findIndex(t=>t.id===selected)?1:-1);
  if(timer.current)clearTimeout(timer.current);
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="off";
  if(stage.current)stage.current.style.minHeight=reduced?"":stage.current.offsetHeight+"px";
  setLeaving(reduced?null:selected);
  if(!reduced)timer.current=setTimeout(()=>{
   setLeaving(null);
   if(stage.current)stage.current.style.minHeight="";
  },620);
  setSelected(id);setOpened(previous=>previous.includes(id)?previous:[...previous,id]);
 },[selected,tabs]);
 const selectRef=useRef(select);
 useEffect(()=>{selectRef.current=select;},[select]);
 const nav=useRef<HTMLDivElement>(null);
 const indicator=useRef<HTMLSpanElement>(null);
 const [vertical,setVertical]=useState(false);
 useEffect(()=>{if(layout!=="sidebar")return;const query=window.matchMedia("(min-width: 761px)");const sync=()=>setVertical(query.matches);sync();query.addEventListener("change",sync);return()=>query.removeEventListener("change",sync);},[layout]);
 useEffect(()=>{
  const followHash=()=>{
   if(!["#skill-community","#avaliacoes","#avaliacoes-positivas","#avaliacoes-negativas"].includes(location.hash)||!tabs.some(t=>t.id==="community"))return;
   selectRef.current("community");
   document.getElementById("skill-tab-community")?.focus();
  };
  followHash();
  window.addEventListener("hashchange",followHash);
  return()=>window.removeEventListener("hashchange",followHash);
 },[tabs]);
 const current=tabs.find(t=>t.id===selected)??tabs[0];
 const currentId=current?.id;
 useLayoutEffect(()=>{
  const list=nav.current,mark=indicator.current;
  if(!list||!mark||!currentId)return;
  const sync=()=>{
   const button=document.getElementById("skill-tab-"+currentId);
   if(!button||!list.contains(button))return;
   mark.style.width=button.offsetWidth+"px";
   mark.style.height=button.offsetHeight+"px";
   mark.style.transform="translate3d("+button.offsetLeft+"px,"+button.offsetTop+"px,0)";
   mark.dataset.ready="true";
  };
  sync();
  const observer=new ResizeObserver(sync);
  observer.observe(list);
  const button=document.getElementById("skill-tab-"+currentId);
  if(button)observer.observe(button);
  window.addEventListener("resize",sync);
  return()=>{observer.disconnect();window.removeEventListener("resize",sync);};
 },[currentId,vertical]);
 if(!current)return null;
 const icons:Record<string,typeof BookOpen>={package:FolderOpen,documentation:BookOpen,references:Images,installation:Terminal,license:ShieldCheck,community:MessagesSquare,relations:Network,roadmap:Milestone,faq:CircleHelp,showcase:GalleryHorizontal};
 return <section className={"skill-tabs"+(layout==="sidebar"?" skill-tabs--sidebar":"")} aria-label="Materiais do recurso">
  <div ref={nav} className="skill-tabs-nav" role="tablist" aria-orientation={vertical?"vertical":"horizontal"} aria-label="Conteúdo do recurso">
   <span ref={indicator} className="skill-tab-indicator" aria-hidden="true"><span key={current.id} className="skill-tab-paint"><i/><i/></span></span>
   {tabs.map(tab=>{const Icon=icons[tab.id]??BookOpen;return <button key={tab.id} type="button" role="tab" id={"skill-tab-"+tab.id} aria-controls={"skill-panel-"+tab.id} aria-selected={current.id===tab.id} tabIndex={current.id===tab.id?0:-1} onClick={()=>select(tab.id)} onKeyDown={e=>{if(!["ArrowRight","ArrowLeft","ArrowUp","ArrowDown","Home","End"].includes(e.key))return;e.preventDefault();const i=tabs.findIndex(t=>t.id===current.id);const next=e.key==="Home"?0:e.key==="End"?tabs.length-1:(i+((e.key==="ArrowRight"||e.key==="ArrowDown")?1:-1)+tabs.length)%tabs.length;select(tabs[next].id);document.getElementById("skill-tab-"+tabs[next].id)?.focus();}}><Icon size={16}/>{tab.title}<BeveledTabStroke/>{current.id===tab.id&&<span key={current.id} className="skill-tab-beam" aria-hidden="true"/>}</button>;})}
  </div>
  <div ref={stage} className="skill-tab-stage" data-direction={direction===1?"forward":"back"}>
  {tabs.map(tab=><div key={tab.id} role="tabpanel" id={"skill-panel-"+tab.id} aria-labelledby={"skill-tab-"+tab.id} tabIndex={tab.id===current.id?0:-1} hidden={tab.id!==current.id&&tab.id!==leaving} inert={tab.id!==current.id} aria-hidden={tab.id!==current.id} data-phase={tab.id===current.id?(leaving?"enter":"active"):tab.id===leaving?"leave":"hidden"} className="skill-tabs-panel">{tab.id===current.id||opened.includes(tab.id)||tab.prefetch||!["community","relations","roadmap","faq","showcase"].includes(tab.id)?tab.content:null}</div>)}
  </div>
 </section>;
}
