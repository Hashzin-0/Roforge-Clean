import {NextRequest,NextResponse} from "next/server";
import {handleCommunityRelations} from "./community-relations-api";
import {handleCommunityCollections} from "./community-collections-api";
import {handleCommunityRoadmap} from "./community-roadmap-api";
import {handleCommunityFaq} from "./community-faq-api";
import {handleCommunityShowcase} from "./community-showcase-api";
import type {Namespace} from "./community-phase4-core";
const handlers=[handleCommunityRelations,handleCommunityCollections,handleCommunityRoadmap,handleCommunityFaq,handleCommunityShowcase];
export async function handleCommunityPhase4(req:NextRequest,namespace:Namespace,path:string[]):Promise<NextResponse|null>{
 for(const handler of handlers){
  const response=await handler(req,namespace,path);
  if(response)return response;
 }
 return null;
}
