import {readPreparedCommunitySuggestions} from "@/lib/community/prepared-suggestions";
import {adminClient} from "@/lib/server/community-phase4-core";
import {readPreparedNativeSuggestions} from "@/lib/server/catalog-prepared-relations";
import type {ReactNode} from "react";
import {SkillDetailTabs,type DetailTab} from "./skill-detail-tabs";
import {CatalogInteractions} from "@/components/community/catalog-interactions";
import {ResourceConnections} from "@/components/community/resource-connections";
import {CommunityRoadmap} from "@/components/community/community-roadmap-ui";
import {CommunityFAQ} from "@/components/community/community-faq-ui";
import {CommunityShowcaseGallery} from "@/components/community/community-showcase-ui";

export async function CatalogDetailMaterials({resourceKey,namespace,children,resourceTabs=[],materialsTitle="Documentação"}:{resourceKey:string;namespace?:"v3"|"v3.5";children?:ReactNode;resourceTabs?:DetailTab[];materialsTitle?:string}){
 const db=resourceKey.startsWith("community:")?adminClient():null;
 const prepared=resourceKey.startsWith("catalog:")?await readPreparedNativeSuggestions(resourceKey)
  :db?await readPreparedCommunitySuggestions(db,resourceKey):undefined;
 const preparedSuggestions=prepared?.map(({key,title,kind,url,reason})=>({key,title,kind,url,reason}));
 const tabs=[
  {id:"community",title:"Comunidade",content:<CatalogInteractions key={resourceKey} resourceKey={resourceKey}/>},
  ...resourceTabs,
  ...(children?[{id:"documentation",title:materialsTitle,content:children}]:[]),
  {id:"relations",title:"Dependências e combinações",prefetch:true,content:<ResourceConnections resourceKey={resourceKey} namespace={namespace} initialSuggestions={preparedSuggestions} full={false}/>},
  {id:"roadmap",title:"Roadmap",content:<CommunityRoadmap resourceKey={resourceKey} namespace={namespace}/>},
  {id:"faq",title:"Perguntas frequentes",content:<CommunityFAQ resourceKey={resourceKey} namespace={namespace}/>},
  {id:"showcase",title:"Showcase",content:<CommunityShowcaseGallery resourceKey={resourceKey} namespace={namespace}/>}
 ];
 return <SkillDetailTabs key={resourceKey} tabs={tabs} layout="sidebar"/>;
}
