import {isVerifiedProfile} from "@/lib/profile-verification";
import {NextRequest,NextResponse} from "next/server";
import {catalogAuthorSlug,defaultGitHub,githubDestination,preferredCatalogSocial,slugifyAuthor} from "@/lib/catalog-author-links";
export {slugifyAuthor} from "@/lib/catalog-author-links";
import {invalidatePublicProfile} from "@/lib/server/catalog-cache-invalidation";
import {z} from "zod";
import {getCatalogIndex} from "@/lib/catalog";
import {getAssetIndex,getVaultIndex} from "@/lib/resource-catalog";
import {getDirectiveIndex} from "@/lib/directives";
import {getJailbreakIndex} from "@/lib/jailbreaks";
import {ProfileInput} from "@/lib/community/schema";
import {adminClient,actorFrom,answer,denied} from "@/lib/server/community-phase4-core";
import {staffRole} from "@/lib/server/team-roles";
import type {SupabaseClient} from "@supabase/supabase-js";

type DB=SupabaseClient;
type CatalogRecord={tags?:string[];authorUrl?:string;sourceUrl?:string;previewUrl?:string;category?:string;availability?:"available"|"development"|"soon";kind:string;slug:string;title:string;description:string;author:string;origin?:string;categories?:string[]};
const linkSchema=z.object({label:z.string().trim().min(1).max(40),url:z.string().url().refine(v=>v.startsWith("https://"))}).strict();
const managerInput=z.object({
 display_name:z.string().trim().min(1).max(120).optional(),
 bio:z.string().max(1600).optional(),
 avatar_url:z.union([z.string().url().refine(v=>v.startsWith("https://")),z.null()]).optional(),
 banner_url:z.union([z.string().url().refine(v=>v.startsWith("https://")),z.null()]).optional(),
 links:z.array(linkSchema).max(8).optional(),
 transfer_email:z.string().trim().email().max(254).optional(),
 assigned_admin_id:z.union([z.string().uuid(),z.null()]).optional(),
 assigned_admin_can_transfer:z.boolean().optional()
}).strict();
const publicEntry=<T extends {id:string;kind:string;slug:string;title:string;description:string;href:string;created_at?:string|null;origin?:string}>(item:T)=>({...item,status:"approved",created_at:item.created_at??null});
const authorHref=(item:CatalogRecord)=>{
 if(item.kind==="asset")return "/catalogo/assets/"+encodeURIComponent(item.categories?.[0]??"")+"/"+encodeURIComponent(item.slug);
 if(item.kind==="vault")return "/catalogo/vault/"+encodeURIComponent(item.slug);
 if(item.kind==="diretriz")return "/catalogo/diretriz/"+encodeURIComponent(item.slug);
 return "/catalogo/"+encodeURIComponent(item.kind)+"/"+encodeURIComponent(item.slug);
};
async function staticEntries():Promise<CatalogRecord[]>{
 const [catalog,assets,vaults,directives]=await Promise.all([getCatalogIndex(),getAssetIndex(),getVaultIndex(),getDirectiveIndex()]);
 return [
  ...catalog.map(item=>({...item,kind:item.kind})),
  ...assets.map(item=>({...item,kind:"asset"})),
  ...vaults.map(item=>({...item,kind:"vault"})),
  ...directives.map(item=>({...item,kind:"diretriz"})),
  ...getJailbreakIndex().map(item=>({...item,kind:"jailbreak"}))
 ];
}
async function getStaff(db:DB,id:string|null){return id?staffRole(db,id).catch(()=>null):null;}
export function canManageInstitutionalProfile(slug:string,role:string|null,actorId:string|null,row:{owner_user_id?:string|null;assigned_admin_id?:string|null}|null){
 if(slug==="roforge")return role==="owner";
 return role==="owner"||!!actorId&&(row?.owner_user_id===actorId||role==="admin"&&row?.assigned_admin_id===actorId);
}
export const canTransferInstitutionalProfile=(slug:string,role:string|null,actorId:string|null,row:{owner_user_id?:string|null;manager_user_id?:string|null;assigned_admin_id?:string|null;assigned_admin_can_transfer?:boolean}|null)=>{
 if(slug==="roforge")return false;
 if(role==="owner")return true;
 if(role==="admin")return !!actorId&&row?.assigned_admin_id===actorId&&row?.assigned_admin_can_transfer===true;
 return false;
};
async function findStaticAuthor(slug:string){
 const entries=await staticEntries();
 return {entries,author:entries.find(item=>slugifyAuthor(item.author)===slug)?.author??null};
}
/** Only public links are read. Never accept an arbitrary fallback redirect. */
async function handleCatalogAuthorLink(req:NextRequest,requested:string){
 const slug=catalogAuthorSlug(requested);
 const fallback=githubDestination(req.nextUrl.searchParams.get("fallback"))??defaultGitHub;
 const redirect=(url:string)=>NextResponse.redirect(url,{status:302,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
 const db=adminClient();
 if(!db||!slug)return redirect(fallback);
 try {
  const [institution,account]=await Promise.all([
   db.from("institutional_author_profiles").select("links").eq("slug",slug).abortSignal(AbortSignal.timeout(3500)).maybeSingle(),
   db.from("profiles").select("links").eq("username",slug).abortSignal(AbortSignal.timeout(3500)).maybeSingle(),
  ]);
  return redirect(preferredCatalogSocial(institution.data?.links??account.data?.links)??fallback);
 }catch{return redirect(fallback);}
}

export async function handleAuthorProfile(req:NextRequest,requested:string){
 if(req.nextUrl.searchParams.get("section")==="catalog-link")return handleCatalogAuthorLink(req,requested);
 const db=adminClient();
 if(!db)return denied("SERVICE_UNAVAILABLE",503);
 const section=req.nextUrl.searchParams.get("section");
 const identityOnly=section==="identity",streamArchive=section==="archive";
 const actor=await actorFrom(req);
 const slug=requested==="me"?"me":slugifyAuthor(requested);
 const isMe=slug==="me";
 const rolePromise=getStaff(db,actor?.id??null);
 const staticLookup=identityOnly?null:findStaticAuthor(isMe?"":slug);
 let account:{id:string;username:string;display_name:string;avatar_url:string|null;banner_url:string|null;bio:string;links:Array<{label:string;url:string}>;created_at:string}|null=null;
 if(isMe){
  if(!actor)return denied("AUTH_REQUIRED",401);
  const {data}=await db.from("profiles").select("id,username,display_name,avatar_url,banner_url,bio,links,created_at").eq("id",actor.id).maybeSingle();
  if(!data)return denied("PROFILE_NOT_FOUND",404);
  account=data;
 }else{
  const {data}=await db.from("profiles").select("id,username,display_name,avatar_url,banner_url,bio,links,created_at").eq("username",slug).maybeSingle();
  if(data)account=data;
 }
 const {data:institution,error:institutionError}=isMe?{data:null,error:null}:await db.from("institutional_author_profiles").select("slug,display_name,bio,avatar_url,banner_url,links,owner_user_id,manager_user_id,assigned_admin_id,assigned_admin_can_transfer,author_user_id,created_at").eq("slug",slug).maybeSingle();
 if(institutionError)return denied("PROFILE_LOOKUP_FAILED",503);
 if(institution){
  if(institution.author_user_id){const {data:claimed}=await db.from("profiles").select("id,username,display_name,avatar_url,banner_url,bio,links,created_at").eq("id",institution.author_user_id).maybeSingle();account=claimed;}
  else account=null;
 }
 const [{entries,author},role]=await Promise.all([
  staticLookup??(!account&&!institution?findStaticAuthor(slug):Promise.resolve({entries:[],author:null})),rolePromise
 ]);
 if(!account&&!institution&&!author)return denied("PROFILE_NOT_FOUND",404);
 const institutional=!!institution||!account;
 const displayName=institution?.display_name??account?.display_name??author??slug;
 const profile={
  id:institution?.author_user_id??account?.id??null,username:institution?slug:account?.username??slug,display_name:displayName,
  avatar_url:institution?.avatar_url??account?.avatar_url??null,banner_url:institution?.banner_url??account?.banner_url??null,
  bio:institution?.bio??account?.bio??"",links:institution?.links??account?.links??[],
  created_at:institution?.created_at??account?.created_at??null,institutional,
  verified:isVerifiedProfile({slug,accountId:account?.id??null,institutional,hasInstitutionalOwner:!!institution?.owner_user_id}, process.env.ROFORGE_VERIFIED_PROFILE_IDS),
  can_manage:canManageInstitutionalProfile(slug,role,actor?.id??null,institution??(account?{owner_user_id:account.id}:null)),
  roforge_owner_only:slug==="roforge",
  can_assign_admin:role==="owner"&&slug!=="roforge",
  assigned_admin_id:role==="owner"?institution?.assigned_admin_id??null:null,
  assigned_admin_can_transfer:role==="owner"?institution?.assigned_admin_can_transfer??false:false,
  can_transfer:canTransferInstitutionalProfile(slug,role,actor?.id??null,institution??(account?{owner_user_id:account.id}:null))
 };
 let adminOptions:Array<{id:string;label:string}>=[];
 if(!streamArchive&&role==="owner"&&slug!=="roforge"){
  const {data:members}=await db.from("team_members").select("user_id").eq("role","admin").limit(100);
  const ids=(members??[]).map(member=>member.user_id);
  if(ids.length){
   const {data:staffProfiles}=await db.from("profiles").select("id,username,display_name").in("id",ids);
   adminOptions=(staffProfiles??[]).map(member=>({id:member.id,label:member.display_name||member.username}));
  }
 }
 let manageable_profiles:Array<{slug:string;label:string}>=[];
 if(!streamArchive&&isMe&&actor&&(role==="owner"||role==="admin")){
  const query=db.from("institutional_author_profiles").select("slug,display_name,owner_user_id,assigned_admin_id").limit(200);
  const {data:managed}=await (role==="owner"?query:query.eq("assigned_admin_id",actor.id));
  manageable_profiles=(managed??[]).filter(row=>canManageInstitutionalProfile(row.slug,role,actor.id,row))
   .map(row=>({slug:row.slug,label:row.display_name}));
 }
 if(identityOnly)return answer({profile,admin_options:adminOptions,manageable_profiles});
 const authorSlugs=new Set([slug]);
 if(isMe){
  const {data:linkedProfiles,error:linkedError}=await db.from("institutional_author_profiles").select("slug").eq("author_user_id",actor!.id);
  if(linkedError)return denied("PROFILE_LOOKUP_FAILED",503);
  for(const linked of linkedProfiles??[])authorSlugs.add(linked.slug);
 }
 const matchName=(item:CatalogRecord)=>authorSlugs.has(slugifyAuthor(item.author))||!!account&&slugifyAuthor(item.author)===slugifyAuthor(account.display_name);
 const publications:Array<{id:string;kind:string;slug:string;title:string;description:string;href:string;status:string;created_at:string|null;origin?:string;author?:string;authorUrl?:string;avatarUrl?:string|null;tags?:string[];category?:string;sourceUrl?:string|null;previewUrl?:string;availability?:"available"|"development"|"soon"}>=entries.filter(matchName).map(item=>publicEntry({
  id:"catalog:"+item.kind+":"+item.slug,kind:item.kind,slug:item.slug,title:item.title,description:item.description,
  href:authorHref(item),origin:item.origin,author:item.author,authorUrl:item.authorUrl,tags:item.tags,category:item.category,sourceUrl:item.sourceUrl,previewUrl:item.previewUrl,availability:item.availability
 }));
 const ownerId=institution?institution.author_user_id??null:account?.id??null;
 if(ownerId){
  const {data:posts,error}=await db.from("community_submissions").select("id,kind,slug,title,description,created_at,category,tags,source_url").eq("owner_id",ownerId).eq("status","approved").order("created_at",{ascending:false}).limit(200);
  if(error)return denied("PROFILE_PUBLICATIONS_FAILED",503);
  for(const post of posts??[])publications.push(publicEntry({...post,author:profile.display_name,authorUrl:"/perfil/"+profile.username,avatarUrl:profile.avatar_url,origin:"community",sourceUrl:post.source_url,href:"/catalogo/comunidade/"+encodeURIComponent(post.id)+"?namespace="+(post.kind==="asset"?"v3.5":"v3")}));
 }
 const profileDb=db;
 async function loadRoadmap(signal?:AbortSignal){
  const keys=publications.map(p=>p.id.startsWith("catalog:")?p.id:"community:"+p.id);
  const roadmap:Array<{id:string;resource_key:string;title:string;status:string;progress:number;target_version:string}>=[];
  for(let i=0;i<keys.length;i+=100){
   if(signal?.aborted)break;
   const query=profileDb.from("community_roadmap_items").select("id,resource_key,title,status,progress,target_version")
    .in("resource_key",keys.slice(i,i+100)).in("status",["planned","in_progress","completed"]).limit(100);
   const {data,error}=await (signal?query.abortSignal(signal):query);
   if(!error)roadmap.push(...(data??[]));
  }
  return roadmap;
 }
 if(streamArchive){
  const encoder=new TextEncoder(),abort=new AbortController();
  const cancel=()=>abort.abort();
  if(req.signal.aborted)cancel();
  else req.signal.addEventListener("abort",cancel,{once:true});
  const body=new ReadableStream<Uint8Array>({
   async start(controller){
    const send=(event:unknown)=>controller.enqueue(encoder.encode(JSON.stringify(event)+"\n"));
    try{
     send({type:"publications",publications});
     const roadmap=await loadRoadmap(abort.signal);
     if(!abort.signal.aborted)send({type:"roadmap",roadmap});
     controller.close();
    }catch(error){if(!abort.signal.aborted)controller.error(error);}
    finally{req.signal.removeEventListener("abort",cancel);}
   },
   cancel(){cancel();req.signal.removeEventListener("abort",cancel);}
  });
  return new Response(body,{headers:{"Content-Type":"application/x-ndjson; charset=utf-8","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }
 return answer({profile,publications,admin_options:adminOptions,manageable_profiles,roadmap:await loadRoadmap()});
}
export async function updateAuthorProfile(req:NextRequest,requested:string){
 const db=adminClient();
 if(!db)return denied("SERVICE_UNAVAILABLE",503);
 const actor=await actorFrom(req);
 if(!actor)return denied("AUTH_REQUIRED",401);
 const slug=slugifyAuthor(requested);
 if(!slug||slug.length>80)return denied("INVALID_PROFILE",400);
 const parsed=managerInput.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return denied("INVALID_PROFILE",400);
 const input=parsed.data;
 const [{data:row},role,{author}]=await Promise.all([
  db.from("institutional_author_profiles").select("slug,display_name,bio,avatar_url,banner_url,links,owner_user_id,manager_user_id,assigned_admin_id,assigned_admin_can_transfer,author_user_id,created_by").eq("slug",slug).maybeSingle(),
  getStaff(db,actor.id),findStaticAuthor(slug)
 ]);
 const {data:account}=await db.from("profiles").select("id,username,display_name").eq("username",slug).maybeSingle();
 if(!row&&!author&&!account)return denied("PROFILE_NOT_FOUND",404);
 if(account&&!row&&!author&&account.id!==actor.id)return denied("FORBIDDEN",403);
 if(account&&!row&&!author&&input.transfer_email)return denied("FORBIDDEN",403);
 if(!row&&account?.id!==actor.id&&!canManageInstitutionalProfile(slug,role,actor.id,null))return denied("FORBIDDEN",403);
 if(row&&!canManageInstitutionalProfile(slug,role,actor.id,row))return denied("FORBIDDEN",403);
 if(input.assigned_admin_id!==undefined||input.assigned_admin_can_transfer!==undefined){
  if(role!=="owner"||slug==="roforge")return denied("FORBIDDEN",403);
  const nextAdminId=input.assigned_admin_id===undefined?row?.assigned_admin_id??null:input.assigned_admin_id;
  const nextTransfer=input.assigned_admin_can_transfer===undefined?row?.assigned_admin_can_transfer??false:input.assigned_admin_can_transfer;
  if(nextTransfer&&!nextAdminId)return denied("ADMIN_NOT_FOUND",400);
  if(nextAdminId){
   const {data:member}=await db.from("team_members").select("user_id").eq("user_id",nextAdminId).eq("role","admin").maybeSingle();
   if(!member)return denied("ADMIN_NOT_FOUND",404);
  }
 }
 if(input.transfer_email&&!canTransferInstitutionalProfile(slug,role,actor.id,row))return denied("FORBIDDEN",403);
 if(account&&!row&&account.id===actor.id){
  const userInput=ProfileInput.safeParse({display_name:input.display_name??account.display_name,bio:input.bio??"",username:account.username,links:input.links??[],banner_url:input.banner_url??null});
  if(!userInput.success)return denied("INVALID_PROFILE",400);
  const {error}=await db.from("profiles").update(userInput.data).eq("id",actor.id);
  if(error)return denied("PROFILE_UPDATE_FAILED",503);
  invalidatePublicProfile(slug);
  return answer({updated:true});
 }
 const displayName=input.display_name??row?.display_name??author??account?.display_name??slug;
 const {error:saveError}=await db.from("institutional_author_profiles").upsert({
  slug,display_name:displayName,bio:input.bio??row?.bio??"",avatar_url:input.avatar_url===undefined?row?.avatar_url??null:input.avatar_url,
  banner_url:input.banner_url===undefined?row?.banner_url??null:input.banner_url,links:input.links??row?.links??[],
  owner_user_id:row?.owner_user_id??null,manager_user_id:row?.manager_user_id??actor.id,assigned_admin_id:input.assigned_admin_id===undefined?row?.assigned_admin_id??null:input.assigned_admin_id,
  assigned_admin_can_transfer:input.assigned_admin_id===null?false:input.assigned_admin_can_transfer===undefined?row?.assigned_admin_can_transfer??false:input.assigned_admin_can_transfer,
  author_user_id:row?.author_user_id??null,
  created_by:row?.created_by??actor.id,updated_by:actor.id,updated_at:new Date().toISOString()
 },{onConflict:"slug"});
 if(saveError)return denied("PROFILE_UPDATE_FAILED",503);
 invalidatePublicProfile(slug);
 if(input.transfer_email){
  const {data:transferred,error}=await db.rpc("transfer_institutional_author_profile",{p_slug:slug,p_actor:actor.id,p_email:input.transfer_email});
  if(error)return denied(error.message==="PROFILE_TRANSFER_FORBIDDEN"||error.message==="OWNER_ONLY_PROFILE_CANNOT_TRANSFER"?"FORBIDDEN":"PROFILE_TRANSFER_FAILED",error.message?.includes("FORBIDDEN")?403:409);
  if(!transferred)return denied("TRANSFER_TARGET_EMAIL_UNVERIFIED",409);
 }
 await db.from("institutional_author_profile_audit").insert({slug,actor_id:actor.id,action:input.transfer_email?"profile_updated_and_transferred":"profile_updated",detail:{fields:Object.keys(input).filter(k=>k!=="transfer_email")}});
 return answer({updated:true,transferred:!!input.transfer_email});
}
