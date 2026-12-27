import {NextRequest} from "next/server";
import {randomUUID} from "node:crypto";
import {COMMENT_IMAGE_LIMIT,COMMENT_IMAGE_TYPES,conversationKinds} from "@/lib/catalog-conversation";
import {COMMENT_IMAGE_BUCKET,normalizeCommentImage} from "@/lib/server/catalog-comment-image";
import {readBoundedJson} from "@/lib/server/request-guard";
import {z} from "zod";
import {resolveResource,ResourceKey} from "@/lib/community/resource-keys";
import {actorFrom,adminClient,answer,denied,guard} from "@/lib/server/community-phase4-core";
import {staffRole} from "@/lib/server/team-roles";
import {restrictWrite} from "@/lib/server/security-access";


async function handle(req:NextRequest){
 const limit=guard(req);if(limit)return limit;
 const key=ResourceKey.safeParse(req.nextUrl.searchParams.get("key"));
 if(!key.success||!key.data.startsWith("catalog:"))return denied("INVALID_RESOURCE");
 const db=adminClient();if(!db)return denied("SERVICE_UNAVAILABLE",503);
 const resource=await resolveResource(db,key.data);if(!resource)return denied("NOT_FOUND",404);
 const actor=await actorFrom(req);
 if(req.method!=="GET"){
  if(!actor)return denied("AUTH_REQUIRED",401);
  const restricted=await restrictWrite(db,actor.id);if(restricted)return restricted;
  const terms=await db.from("user_privacy_choices").select("terms_version").eq("user_id",actor.id).maybeSingle();
  if(terms.error)return denied("TERMS_VALIDATION_UNAVAILABLE",503);
  if(terms.data?.terms_version!=="2026-12-13")return denied("TERMS_ACCEPTANCE_REQUIRED",428);
 }
 let moderate=false;
 if(actor){
  const role=await staffRole(db,actor.id);
  moderate=role==="admin"||role==="owner";
  if(!moderate){
   const author=resource.author;
   if(author){
    const {data}=await db.from("catalog_author_profiles").select("manager_id").eq("author",author).maybeSingle();
    moderate=data?.manager_id===actor.id;
   }
  }
 }
 if(req.method==="GET"){
  const requested=req.nextUrl.searchParams.get("kind");
  const kind=z.enum(conversationKinds).safeParse(requested);
  if(requested!==null&&!kind.success)return denied("INVALID_KIND");
  let query=db.from("catalog_interactions").select("id,kind,body,status,created_at,image_path,profiles(username,display_name)").eq("resource_key",key.data);
  if(kind.success)query=query.eq("kind",kind.data);
  query=moderate?query.in("status",["pending","approved"]):query.eq("status","approved");
  const {data,error}=await query.order("created_at",{ascending:false}).limit(100);
  if(error)return denied("QUERY_FAILED",503);
  const paths=data.flatMap(row=>row.image_path===row.id+".webp"?[row.image_path]:[]);
  const signed=paths.length?await db.storage.from(COMMENT_IMAGE_BUCKET).createSignedUrls(paths,600):null;
  const urls=new Map(signed?.data?.flatMap(row=>row.path&&row.signedUrl?[[row.path,row.signedUrl] as const]:[])??[]);
  return answer({items:data.map(({image_path,...row})=>({...row,image_url:urls.get(image_path)??null,image_available:!!image_path})),moderate});
 }
 const input=await readBoundedJson(req,req.method==="POST"?Math.ceil(COMMENT_IMAGE_LIMIT/3)*4+16_384:4096);if(!input.ok)return input.response;
 if(req.method==="POST"){
  const parsed=z.object({
   kind:z.enum(conversationKinds),body:z.string().trim().max(3000),
   image:z.object({mediaType:z.enum(COMMENT_IMAGE_TYPES),content:z.string().max(Math.ceil(COMMENT_IMAGE_LIMIT/3)*4)}).strict().optional()
  }).strict().safeParse(input.data);
  if(!parsed.success)return denied("INVALID_POST");
  const {kind,body,image}=parsed.data;
  if(image&&kind!=="comment"||body.length<2&&(!image||body.length!==0))return denied("INVALID_POST");
  const id=randomUUID();
  const path=image?id+".webp":null;
  if(image&&path){
   const clean=await normalizeCommentImage(image.content,image.mediaType);
   if(!clean)return denied("INVALID_IMAGE");
   const upload=await db.storage.from(COMMENT_IMAGE_BUCKET).upload(path,clean,{contentType:"image/webp",upsert:false,cacheControl:"0"});
   if(upload.error)return denied("IMAGE_UPLOAD_FAILED",503);
  }
  const {error}=await db.from("catalog_interactions").insert({id,kind,body,image_path:path,author_id:actor!.id,resource_key:key.data});
  if(error&&path)await db.storage.from(COMMENT_IMAGE_BUCKET).remove([path]);
  return error?denied("WRITE_FAILED",503):answer({status:"pending"},201);
 }
 if(!moderate)return denied("FORBIDDEN",403);
 const parsed=z.object({id:z.string().uuid(),status:z.enum(["approved","rejected"])}).strict().safeParse(input.data);
 if(!parsed.success)return denied("INVALID_DECISION");
 const {data,error}=await db.from("catalog_interactions").update({status:parsed.data.status}).eq("id",parsed.data.id).eq("resource_key",key.data).eq("status","pending").select("id").maybeSingle();
 return error?denied("WRITE_FAILED",503):data?answer(data):denied("NOT_PENDING",409);
}
export const GET=handle;
export const POST=handle;
export const PATCH=handle;
