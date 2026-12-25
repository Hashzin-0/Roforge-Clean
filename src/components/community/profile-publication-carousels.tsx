"use client";
import React,{useState} from "react";
import {CatalogShowcaseCard} from "@/components/catalog/catalog-showcase-card";
import {ChevronLeft,ChevronRight} from "lucide-react";

export type ProfilePublication={
 author?:string;authorUrl?:string;avatarUrl?:string|null;tags?:string[];category?:string;sourceUrl?:string|null;previewUrl?:string;origin?:string;availability?:"available"|"development"|"soon";
 id:string;kind:string;slug:string;title:string;description:string;href:string;status:string;created_at:string|null;
};

const categories:Record<string,string>={
 skill:"Skills",agent:"Agentes",mcp:"MCPs",api:"APIs",diretriz:"Diretrizes",
 vault:"Vaults",asset:"Assets",jailbreak:"Pesquisa de segurança",plugin:"Plugins",
 template:"Templates",script:"Scripts"
};

export function groupProfilePublications(publications:ProfilePublication[]){
 const groups=new Map<string,ProfilePublication[]>();
 for(const item of publications){
  const group=groups.get(item.kind);
  if(group)group.push(item);
  else groups.set(item.kind,[item]);
 }
 const order=[...Object.keys(categories),...[...groups.keys()].filter(kind=>!Object.prototype.hasOwnProperty.call(categories,kind)).sort()];
 return order.flatMap(kind=>{
  const items=groups.get(kind);
  return items?[{kind,title:Object.prototype.hasOwnProperty.call(categories,kind)?categories[kind]:kind,items}]:[];
 });
}

const showcaseKinds: Record<string,string>={skill:"skills",agent:"agents",mcp:"mcps",api:"apis",diretriz:"directives",vault:"vaults",asset:"assets",plugin:"plugins"};

function PublicationCard({item,kind}:{item:ProfilePublication;kind:string}){

 const [favorite,setFavorite]=useState(false);
 const storage="profile-favorite:"+item.id;
 React.useEffect(()=>{try{setFavorite(localStorage.getItem(storage)==="1");}catch{}},[storage]);
 function toggle(){try{localStorage.setItem(storage,favorite?"0":"1");setFavorite(!favorite);}catch{}}
 const resourceKey=item.id.startsWith("catalog:")?item.id:"community:"+item.id;
 return <CatalogShowcaseCard item={{href:item.href,title:item.title,description:item.description,category:item.category??kind,resourceKey,author:item.author,authorUrl:item.authorUrl,avatarUrl:item.avatarUrl??undefined,tags:item.tags,sourceUrl:item.sourceUrl??undefined,previewUrl:item.previewUrl,availability:item.availability??"available",
  submissionId:item.id.startsWith("catalog:")?undefined:item.id,origin:item.origin??(item.id.startsWith("catalog:")?"own":"community")}}
  kind={showcaseKinds[kind]??kind} favorite={favorite} onFavorite={toggle} onOpen={()=>window.location.assign(item.href)}/>;
}
function PublicationGroup({group}:{group:ReturnType<typeof groupProfilePublications>[number]}){
 const track=React.useRef<HTMLDivElement>(null);
 function move(direction:number){track.current?.scrollBy({left:direction*(track.current.clientWidth*.8),behavior:"smooth"});}
 return <section aria-label={group.title}><header><h3>{group.title}</h3><button type="button" aria-label={"Voltar itens de "+group.title} onClick={()=>move(-1)}><ChevronLeft size={18}/></button><button type="button" aria-label={"Avançar itens de "+group.title} onClick={()=>move(1)}><ChevronRight size={18}/></button></header><div ref={track} className="profile-card-track resource-carousel-track">{group.items.map(item=><PublicationCard key={item.id} item={item} kind={group.kind}/>)}</div></section>;
}
export function ProfilePublicationCarousels({publications}:{publications:ProfilePublication[]}){
 return <div className="profile-publication-carousels">{groupProfilePublications(publications).map(group=>
  <PublicationGroup key={group.kind} group={group}/>)}</div>;
}
