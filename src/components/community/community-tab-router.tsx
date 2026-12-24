"use client";
import {useSearchParams} from "next/navigation";
import {CommunityDetail} from "@/components/community/community-ui";
import {CommunityNavigation,CommunityThreads,CommunityThread,CommunityVersions} from "@/components/community/community-social-ui";
import {CommunityRoadmap} from "@/components/community/community-roadmap-ui";
import {CommunityFAQ} from "@/components/community/community-faq-ui";
import {CommunityShowcaseGallery} from "@/components/community/community-showcase-ui";
import {ResourceCollections} from "@/components/community/community-collections-ui";
import {ResourceConnections} from "@/components/community/resource-connections";
const tabs=new Set(["geral","colecoes","dependencias","discussoes","faq","pedidos","roadmap","showcase","versoes"]);
export function CommunityTabRouter({id}:{id:string}){
 const params=useSearchParams();
 const namespace=params.get("namespace")==="v3.5"||params.get("namespace")==="v4"?"v3.5":"v3";
 const requested=params.get("tab")??"geral";
 const tab=tabs.has(requested)?requested:"geral";
 const key="community:"+id;
 const thread=params.get("thread");
 if(tab==="geral")return <CommunityDetail id={id} namespace={namespace}/>;
 if((tab==="discussoes"||tab==="pedidos")&&thread)return <><CommunityNavigation id={id} namespace={namespace} active={tab}/><CommunityThread id={id} threadId={thread} namespace={namespace}/></>;
 switch(tab){
 case "colecoes":return <><CommunityNavigation id={id} namespace={namespace} active="colecoes"/><ResourceCollections resourceKey={key}/></>;
 case "dependencias":return <><CommunityNavigation id={id} namespace={namespace} active="dependencias"/><ResourceConnections resourceKey={key} namespace={namespace}/></>;
 case "discussoes":return <CommunityThreads id={id} namespace={namespace} kind="discussion"/>;
 case "faq":return <><CommunityNavigation id={id} namespace={namespace} active="faq"/><CommunityFAQ resourceKey={key} namespace={namespace}/></>;
 case "pedidos":return <CommunityThreads id={id} namespace={namespace} kind="request" group={["pendentes","andamento","finalizados"].includes(params.get("group")??"")?params.get("group")!:"pendentes"}/>;
 case "roadmap":return <><CommunityNavigation id={id} namespace={namespace} active="roadmap"/><CommunityRoadmap resourceKey={key} namespace={namespace}/></>;
 case "showcase":return <><CommunityNavigation id={id} namespace={namespace} active="showcase"/><CommunityShowcaseGallery resourceKey={key} namespace={namespace}/></>;
 case "versoes":return <CommunityVersions id={id} namespace={namespace}/>;
 default:return null;
 }
}
