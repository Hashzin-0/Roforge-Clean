import {NextRequest,NextResponse} from "next/server";
import {ResourceKey,isExternalKey,rankRelated,resolveResource,searchResources,searchResourcesBatch,type Resource} from "@/lib/community/resource-keys";
import {RelationCreate,RelationModerate} from "@/lib/community/phase4-schema";
import {actorFrom,adminClient,answer,denied,guard,isAdmin,isOwner,jsonInput,relevantNamespace,uuid,type DB,type Namespace,type User} from "@/lib/server/community-phase4-core";

type Relation={id:string;source_key:string;target_key:string;relation:string;version_constraint:string;notes:string;target_label:string;target_url:string|null;submitted_by:string;status:string;created_at:string};
const preconditions=new Set(["requires","optional","development","incompatible"]);
const allowed=(namespace:Namespace,res:Resource)=>namespace!=="v1"&&relevantNamespace(namespace,res);
const selectRelations="id,source_key,target_key,relation,version_constraint,notes,target_label,target_url,submitted_by,status,created_at";

async function annotate(db:DB,rows:Relation[]){
 const mapped=await Promise.all(rows.map(async r=>({
  ...r,target:isExternalKey(r.target_key)?{
    key:r.target_key,title:r.target_label||r.target_key.slice(9),
    description:r.notes,kind:"library",tags:[],category:"Externo",url:r.target_url??"",
    owner_id:null,source_url:r.target_url
  }:await resolveResource(db,r.target_key)
 })));
 return mapped.filter(x=>x.target!==null);
}
export function classifyRelation(relation:string):"dependency"|"combination"{
 return preconditions.has(relation)?"dependency":"combination";
}
async function getRelations(req:NextRequest,db:DB,actor:User|null,namespace:Namespace,key:string){
 if(!ResourceKey.safeParse(key).success)return denied("INVALID_RESOURCE_KEY");
 const source=await resolveResource(db,key);
 if(!source||!allowed(namespace,source))return denied("NOT_FOUND",404);
 const {data,error}=await db.from("community_relations").select(selectRelations).eq("source_key",key).order("created_at",{ascending:false}).limit(150);
 if(error)return denied("RELATIONS_UNAVAILABLE",503);
 const visible=(data??[] as Relation[]).filter(r=>r.status==="approved"||r.submitted_by===actor?.id||isOwner(actor,source));
 const items=await annotate(db,visible);
 return answer({resource:source,dependencies:items.filter(x=>classifyRelation(x.relation)==="dependency"),combinations:items.filter(x=>classifyRelation(x.relation)==="combination")});
}
async function suggest(req:NextRequest,db:DB,namespace:Namespace,key:string){
 const source=await resolveResource(db,key);
 if(!source||!allowed(namespace,source))return denied("NOT_FOUND",404);
 const tokens=[...source.tags.filter(t=>t.trim().length>=2),...source.title.split(/\s+/).filter(t=>t.length>3)];
 const byKey=new Map<string,Resource>();
 const windows=await searchResourcesBatch(db,[...new Set(tokens)].slice(0,4),35);
 for(const entries of windows)for(const resource of entries)if(!byKey.has(resource.key))byKey.set(resource.key,resource);
 const candidate=rankRelated(source,[...byKey.values()],12);
 return answer({resource:source,results:candidate,verified_compatibility:false,method:"similaridade_textual_metadados"});
}
async function tree(db:DB,namespace:Namespace,key:string){
 const source=await resolveResource(db,key);
 if(!source||!allowed(namespace,source))return denied("NOT_FOUND",404);
 const color=new Map<string,number>();
 const cycles:Array<[string,string]>=[];
 const warnings:string[]=[];
 const order:string[]=[];
 const edges:Array<{source_key:string;target_key:string;relation:string;version_constraint:string}>=[];
 let scanned=0;
 const visit=async(current:string,depth:number):Promise<void>=>{
  if(depth>5||scanned>=80){warnings.push("LIMIT_REACHED");return;}
  color.set(current,1);scanned++;
  const {data,error}=await db.from("community_relations").select("target_key,relation,version_constraint").eq("source_key",current).eq("status","approved").in("relation",["requires","optional","development"]).limit(50);
  if(error){warnings.push("DATA_UNAVAILABLE");return;}
  for(const edge of data??[]){
   edges.push({source_key:current,target_key:edge.target_key,relation:edge.relation,version_constraint:edge.version_constraint});
   if(isExternalKey(edge.target_key)){warnings.push("EXTERNAL_LIBRARY_MANUAL_CHECK:"+edge.target_key);continue;}
   const target=await resolveResource(db,edge.target_key);
   if(!target){warnings.push("UNRESOLVED:"+edge.target_key);continue;}
   if(color.get(edge.target_key)===1){cycles.push([current,edge.target_key]);continue;}
   if(color.get(edge.target_key)!==2)await visit(edge.target_key,depth+1);
  }
  color.set(current,2);order.push(current);
 };
 await visit(key,0);
 return answer({resource:source,install_order:cycles.length?null:order,edges,cycles,warnings:[...new Set(warnings)],note:"Ordem estrutural para análise, sem instalar ou executar código; verifique compatibilidade de versões, licença e auditoria antes do uso."});
}
export async function handleCommunityRelations(req:NextRequest,namespace:Namespace,path:string[]):Promise<NextResponse|null>{
 const [area,id]=path;
 if(!["relations","suggestions","dependency-tree","resources"].includes(area))return null;
 const blocked=guard(req);if(blocked)return blocked;
 const db=adminClient();if(!db)return denied("COMMUNITY_SERVER_KEY_NOT_CONFIGURED",503);
 try{
  const actor=req.method==="GET"&&(area==="resources"||area==="suggestions"||area==="dependency-tree")?null:await actorFrom(req);
  if(req.method==="GET"){
   if(area==="resources"){
    const q=req.nextUrl.searchParams.get("q")??"";
    if(q.length>80)return denied("INVALID_QUERY");
    const data=await searchResources(db,q,Math.min(50,Math.max(1,Number(req.nextUrl.searchParams.get("limit")??20)||20)));
    return answer({results:data});
   }
   if(area==="relations"&&id)return getRelations(req,db,actor,namespace,id);
   if(area==="suggestions"&&id)return suggest(req,db,namespace,id);
   if(area==="dependency-tree"&&id)return tree(db,namespace,id);
   return denied("NOT_FOUND",404);
  }
  if(!actor)return denied("AUTH_REQUIRED",401);
  if(area!=="relations")return denied("METHOD_NOT_ALLOWED",405);
  if(req.method==="POST"&&!id){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=RelationCreate.safeParse(input.value);if(!parsed.success)return denied("INVALID_RELATION");
   const x=parsed.data;
   const source=await resolveResource(db,x.source_key);
   if(!source||!allowed(namespace,source))return denied("SOURCE_NOT_FOUND",404);
   const own=isOwner(actor,source);
   if(preconditions.has(x.relation)&&!own)return denied("SOURCE_OWNER_REQUIRED",403);
   if(isExternalKey(x.target_key)){
    if(x.target_label.trim().length<2||!x.target_url)return denied("EXTERNAL_PROVENANCE_REQUIRED");
   }else if(!await resolveResource(db,x.target_key))return denied("TARGET_NOT_FOUND",404);
   const status=own?"approved":"pending";
   const {data,error}=await db.from("community_relations").insert({...x,submitted_by:actor.id,status}).select("id,status").single();
   if(error)return denied(error.code==="23505"?"RELATION_ALREADY_EXISTS":"RELATION_SAVE_FAILED",error.code==="23505"?409:503);
   return answer({...data,message:status==="pending"?"Sugestão aguardando aprovação do autor ou moderação.":"Relação publicada."},201);
  }
  if(!id||!uuid.test(id))return denied("INVALID_RELATION");
  const {data:row}=await db.from("community_relations").select(selectRelations).eq("id",id).maybeSingle();
  if(!row)return denied("NOT_FOUND",404);
  const source=await resolveResource(db,row.source_key);
  if(!source||!allowed(namespace,source))return denied("NOT_FOUND",404);
  const owner=isOwner(actor,source);
  if(req.method==="PATCH"){
   if(!owner)return denied("FORBIDDEN",403);
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const p=RelationModerate.safeParse(input.value);if(!p.success)return denied("INVALID_STATUS");
   const {error}=await db.from("community_relations").update({status:p.data.status}).eq("id",id);
   return error?denied("RELATION_UPDATE_FAILED",503):answer({id,status:p.data.status});
  }
  if(req.method==="DELETE"){
   if(!owner&&row.submitted_by!==actor.id&&!isAdmin(actor))return denied("FORBIDDEN",403);
   const {error}=await db.from("community_relations").delete().eq("id",id);
   return error?denied("RELATION_DELETE_FAILED",503):answer({deleted:true});
  }
  return denied("METHOD_NOT_ALLOWED",405);
 }catch{return denied("RELATIONS_UNAVAILABLE",503);}
}
