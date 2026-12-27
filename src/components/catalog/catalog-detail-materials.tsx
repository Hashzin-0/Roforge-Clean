import type {ReactNode} from "react";
import {SkillDetailTabs,type DetailTab} from "./skill-detail-tabs";
import {CatalogInteractions} from "@/components/community/catalog-interactions";
import {ResourceConnections} from "@/components/community/resource-connections";
import {CommunityRoadmap} from "@/components/community/community-roadmap-ui";
import {CommunityFAQ} from "@/components/community/community-faq-ui";
import {CommunityShowcaseGallery} from "@/components/community/community-showcase-ui";

export function CatalogDetailMaterials({resourceKey,namespace,children,resourceTabs=[],materialsTitle="Documentação"}:{resourceKey:string;namespace?:"v3"|"v3.5";children?:ReactNode;resourceTabs?:DetailTab[];materialsTitle?:string}){
 const tabs=[
  {id:"community",title:"Comunidade",content:<CatalogInteractions key={resourceKey} resourceKey={resourceKey}/>},
  ...resourceTabs,
  ...(children?[{id:"documentation",title:materialsTitle,content:children}]:[]),
  {id:"relations",title:"Dependências e combinações",prefetch:true,content:<ResourceConnections resourceKey={resourceKey} namespace={namespace} full={false}/>},
  {id:"roadmap",title:"Roadmap",content:<CommunityRoadmap resourceKey={resourceKey} namespace={namespace}/>},
  {id:"faq",title:"Perguntas frequentes",content:<CommunityFAQ resourceKey={resourceKey} namespace={namespace}/>},
  {id:"showcase",title:"Showcase",content:<CommunityShowcaseGallery resourceKey={resourceKey} namespace={namespace}/>}
 ];
 return <SkillDetailTabs key={resourceKey} tabs={tabs} layout="sidebar"/>;
}
