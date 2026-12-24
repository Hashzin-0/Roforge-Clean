import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {ResourceKey,resolveResource} from "@/lib/community/resource-keys";
import {CollectionCreate,CollectionPatch,CollectionItem} from "@/lib/community/phase4-schema";
import {adminClient,actorFrom,answer,denied,guard,jsonInput,uuid,type DB,type User,type Namespace} from "@/lib/server/community-phase4-core";

type Collection={id:string;owner_id:string;slug:string;title:string;description:string;visibility:"public"|"unlisted"|"private";cover_url:string|null;created_at:string;updated_at:string};
const view="id,owner_id,slug,title,description,visibility,cover_url,created_at,updated_at";
export const visibleCollection=(c:Pick<Collection,"owner_id"|"visibility">,actor:User|null,listed=false)=>
 c.owner_id===actor?.id||c.visibility==="public"||(!listed&&c.visibility==="unlisted");
const own=(c:Pick<Collection,"owner_id">,actor:User|null)=>!!actor&&c.owner_id===actor.id;
async function find(db:DB,id:string):Promise<Collection|null>{
 if(!uuid.test(id))return null;
 const {data}=await db.from("community_collections").select(view).eq("id",id).maybeSingle();
 return data as Collection|null;
}
async function list(db:DB,actor:User|null,mode:string){
 if(mode==="mine"&&!actor)return denied("AUTH_REQUIRED",401);
 if(mode==="following"&&!actor)return denied("AUTH_REQUIRED",401);
 let keys:string[]|undefined;
 if(mode==="following"){
  const {data}=await db.from("community_collection_follows").select("collection_id").eq("follower_id",actor!.id).limit(200);
  keys=(data??[]).map(row=>row.collection_id);
  if(!keys.length)return answer({results:[]});
 }
 let q=db.from("community_collections").select(view);
 if(mode==="mine")q=q.eq("owner_id",actor!.id);
 else if(mode==="following")q=q.in("id",keys!);
 else q=q.eq("visibility","public");
 const {data,error}=await q.order("updated_at",{ascending:false}).limit(100);
 if(error)return denied("COLLECTIONS_UNAVAILABLE",503);
 const rows=(data??[]) as Collection[];
 const ownerIds=[...new Set(rows.map(c=>c.owner_id))];
 const {data:owners}=ownerIds.length?await db.from("profiles").select("id,username,display_name").in("id",ownerIds):{data:[]};
 const names=new Map((owners??[]).map(o=>[o.id,o]));
 return answer({results:rows.filter(c=>visibleCollection(c,actor,mode==="public")).map(c=>({...c,owner:names.get(c.owner_id)??null}))});
}
export async function handleCommunityCollections(req:NextRequest,ns:Namespace,path:string[]):Promise<NextResponse|null>{
 const [area,id,detail]=path;
 if(!["collections","collection-items","collection-follows"].includes(area))return null;
 const blocked=guard(req);if(blocked)return blocked;
 const db=adminClient();if(!db)return denied("COMMUNITY_SERVER_KEY_NOT_CONFIGURED",503);
 try{
  const actor=await actorFrom(req),method=req.method;
  if(method==="GET"){
   if(area==="collections"){
    if(id==="for"&&detail){
     if(!ResourceKey.safeParse(detail).success)return denied("INVALID_RESOURCE_KEY");
     const resource=await resolveResource(db,detail);if(!resource)return denied("NOT_FOUND",404);
     const {data:items}=await db.from("community_collection_items").select("collection_id").eq("resource_key",detail).limit(150);
     const ids=[...new Set((items??[]).map(i=>i.collection_id))];
     if(!ids.length)return answer({results:[]});
     const {data}=await db.from("community_collections").select(view).in("id",ids).limit(100);
     const rows=(data??[] as Collection[]).filter(c=>visibleCollection(c,actor,true));
     return answer({resource,results:rows});
    }
    if(!id||["mine","following"].includes(id))return list(db,actor,id??"public");
    const c=await find(db,id);if(!c||!visibleCollection(c,actor))return denied("NOT_FOUND",404);
    const {data:items,error}=await db.from("community_collection_items").select("id,resource_key,notes,position,added_at").eq("collection_id",id).order("position").order("added_at").limit(120);
    if(error)return denied("COLLECTION_ITEMS_UNAVAILABLE",503);
    const entries=await Promise.all((items??[]).map(async item=>({...item,resource:await resolveResource(db,item.resource_key)})));
    const {count}=await db.from("community_collection_follows").select("follower_id",{count:"exact",head:true}).eq("collection_id",id);
    const {data:following}=actor?await db.from("community_collection_follows").select("follower_id").eq("collection_id",id).eq("follower_id",actor.id).maybeSingle():{data:null};
    const {data:author}=await db.from("profiles").select("username,display_name").eq("id",c.owner_id).maybeSingle();
    return answer({collection:{...c,owner:author,followers:count??0,following:!!following},items:entries.filter(x=>x.resource)});
   }
   if(area==="collection-follows")return list(db,actor,"following");
   return denied("NOT_FOUND",404);
  }
  if(!actor)return denied("AUTH_REQUIRED",401);
  if(area==="collections"&&method==="POST"&&!id){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=CollectionCreate.safeParse(input.value);if(!parsed.success)return denied("INVALID_COLLECTION");
   const {count}=await db.from("community_collections").select("id",{head:true,count:"exact"}).eq("owner_id",actor.id);
   if((count??0)>=100)return denied("COLLECTION_QUOTA",409);
   const {data,error}=await db.from("community_collections").insert({...parsed.data,owner_id:actor.id}).select(view).single();
   return error?denied(error.code==="23505"?"COLLECTION_SLUG_EXISTS":"COLLECTION_SAVE_FAILED",error.code==="23505"?409:503):answer({collection:data},201);
  }
  if(area==="collections"&&id&&uuid.test(id)){
   const c=await find(db,id);if(!c)return denied("NOT_FOUND",404);
   if(!own(c,actor))return denied("FORBIDDEN",403);
   if(method==="PATCH"){
    const input=await jsonInput(req);if("error" in input)return input.error!;
    const parsed=CollectionPatch.safeParse(input.value);if(!parsed.success)return denied("INVALID_COLLECTION");
    const {error}=await db.from("community_collections").update(parsed.data).eq("id",id).eq("owner_id",actor.id);
    return error?denied("COLLECTION_UPDATE_FAILED",503):answer({updated:true});
   }
   if(method==="DELETE"){
    const {error}=await db.from("community_collections").delete().eq("id",id).eq("owner_id",actor.id);
    return error?denied("COLLECTION_DELETE_FAILED",503):answer({deleted:true});
   }
  }
  if(area==="collection-items"){
   if(method==="POST"&&!id){
    const input=await jsonInput(req);if("error" in input)return input.error!;
    const parsed=CollectionItem.extend({collection_id:z.string().uuid()}).safeParse(input.value);
    if(!parsed.success)return denied("INVALID_COLLECTION_ITEM");
    const data=parsed.data;
    const c=await find(db,data.collection_id);
    if(!c||!own(c,actor))return denied("FORBIDDEN",403);
    if(!await resolveResource(db,data.resource_key))return denied("RESOURCE_NOT_FOUND",404);
    const {count}=await db.from("community_collection_items").select("id",{count:"exact",head:true}).eq("collection_id",c.id);
    if((count??0)>=100)return denied("COLLECTION_ITEM_QUOTA",409);
    const {data:created,error}=await db.from("community_collection_items").insert(data).select("id").single();
    return error?denied(error.code==="23505"?"ALREADY_IN_COLLECTION":"COLLECTION_ITEM_SAVE_FAILED",error.code==="23505"?409:503):answer({id:created.id},201);
   }
   if(id&&uuid.test(id)){
    const {data:item}=await db.from("community_collection_items").select("id,collection_id").eq("id",id).maybeSingle();
    if(!item)return denied("NOT_FOUND",404);
    const c=await find(db,item.collection_id);
    if(!c||!own(c,actor))return denied("FORBIDDEN",403);
    if(method==="DELETE"){
     const {error}=await db.from("community_collection_items").delete().eq("id",id);
     return error?denied("COLLECTION_ITEM_DELETE_FAILED",503):answer({deleted:true});
    }
    if(method==="PATCH"){
     const input=await jsonInput(req);if("error" in input)return input.error!;
     const parsed=z.object({position:z.number().int().min(0).max(10000).optional(),notes:z.string().trim().max(500).optional()}).strict().refine(x=>Object.keys(x).length>0).safeParse(input.value);
     if(!parsed.success)return denied("INVALID_COLLECTION_ITEM");
     const {error}=await db.from("community_collection_items").update(parsed.data).eq("id",id);
     return error?denied("COLLECTION_ITEM_UPDATE_FAILED",503):answer({updated:true});
    }
   }
  }
  if(area==="collection-follows"&&id&&uuid.test(id)&&["PUT","DELETE"].includes(method)){
   const c=await find(db,id);
   if(!c||!visibleCollection(c,actor)||c.visibility==="private")return denied("NOT_FOUND",404);
   if(own(c,actor))return denied("SELF_FOLLOW_FORBIDDEN",403);
   if(method==="PUT"){
    const {error}=await db.from("community_collection_follows").upsert({collection_id:id,follower_id:actor.id},{onConflict:"collection_id,follower_id"});
    return error?denied("FOLLOW_FAILED",503):answer({following:true});
   }
   const {error}=await db.from("community_collection_follows").delete().eq("collection_id",id).eq("follower_id",actor.id);
   return error?denied("UNFOLLOW_FAILED",503):answer({following:false});
  }
  return denied("NOT_FOUND",404);
 }catch{return denied("COLLECTIONS_UNAVAILABLE",503);}
}
