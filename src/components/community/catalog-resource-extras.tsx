"use client";
import {useState} from "react";
import {CatalogInteractions} from "./catalog-interactions";
import {ResourceConnections} from "./resource-connections";
import {CommunityRoadmap} from "./community-roadmap-ui";
import {CommunityFAQ} from "./community-faq-ui";
import {CommunityShowcaseGallery} from "./community-showcase-ui";
import {FilterCarousel} from "@/components/catalog/filter-carousel";
type TabId="relations"|"roadmap"|"faq"|"showcase";
const definitions:{id:TabId;title:string}[]=[
 {id:"relations",title:"Dependências e combinações"},
 {id:"roadmap",title:"Roadmap"},
 {id:"faq",title:"Perguntas frequentes"},
 {id:"showcase",title:"Showcase"}
];
export function CatalogResourceExtras({resourceKey,namespace}:{resourceKey:string;namespace?:"v3"|"v3.5"}){
 const [tab,setTab]=useState<TabId>("relations");
 return <section id="avaliacoes" className="community-section phase4-module catalog-resource-extras">
  <h2>Comunidade e ecossistema</h2>
  <span id="avaliacoes-positivas"/><span id="avaliacoes-negativas"/>
  <CatalogInteractions key={resourceKey} resourceKey={resourceKey}/>
  <FilterCarousel title="Explorar conteúdo relacionado" value={tab} onChange={v=>setTab(v as TabId)} options={definitions.map(t=>({id:t.id,label:t.title}))}/>
  {tab==="relations"&&<ResourceConnections resourceKey={resourceKey} namespace={namespace} full={false}/>}
  {tab==="roadmap"&&<CommunityRoadmap resourceKey={resourceKey} namespace={namespace}/>}
  {tab==="faq"&&<CommunityFAQ resourceKey={resourceKey} namespace={namespace}/>}
  {tab==="showcase"&&<CommunityShowcaseGallery resourceKey={resourceKey} namespace={namespace}/>}
 </section>;
}
