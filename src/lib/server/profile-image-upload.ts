import {NextRequest} from "next/server";
import {randomUUID} from "node:crypto";
import {adminClient,actorFrom,answer,denied} from "./community-phase4-core";
import {canManageInstitutionalProfile,slugifyAuthor} from "./author-profile-api";
import {staffRole} from "./team-roles";
import {invalidatePublicProfile} from "./catalog-cache-invalidation";
import {restrictWrite} from "./security-access";
const limit=3*1024*1024;
export function imageType(b:Uint8Array):"png"|"jpg"|"webp"|null{
 if(b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return "png";
 if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return "jpg";
 if(b.length>=12&&Buffer.from(b.subarray(0,4)).toString()==="RIFF"&&Buffer.from(b.subarray(8,12)).toString()==="WEBP")return "webp";
 return null;
}
export async function uploadProfileImage(req:NextRequest,requested:string){
 const db=adminClient(),actor=await actorFrom(req);
 if(!db)return denied("SERVICE_UNAVAILABLE",503);
 if(!actor)return denied("AUTH_REQUIRED",401);
 const restricted=await restrictWrite(db,actor.id);if(restricted)return restricted;
 const kind=req.nextUrl.searchParams.get("kind");
 if(kind!=="avatar"&&kind!=="banner")return denied("INVALID_IMAGE_KIND",400);
 if(requested!=="me"){
  const slug=slugifyAuthor(requested);
  const [{data:row},role]=await Promise.all([
   db.from("institutional_author_profiles").select("owner_user_id,assigned_admin_id").eq("slug",slug).maybeSingle(),
   staffRole(db,actor.id).catch(()=>null)
  ]);
  if(!row||!canManageInstitutionalProfile(slug,role,actor.id,row))return denied("FORBIDDEN",403);
 }
 if(Number(req.headers.get("content-length")??0)>limit)return denied("IMAGE_TOO_LARGE",413);
 const reader=req.body?.getReader();if(!reader)return denied("EMPTY_IMAGE",400);
 const chunks:Uint8Array[]=[];let size=0;
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;
  if(size>limit){await reader.cancel();return denied("IMAGE_TOO_LARGE",413);}chunks.push(value);
 }
 const bytes=Buffer.concat(chunks),ext=imageType(bytes);
 if(!ext)return denied("INVALID_IMAGE",400);
 const mime=ext==="jpg"?"image/jpeg":"image/"+ext;
 const path=actor.id+"/"+kind+"/"+randomUUID()+"."+ext;
 const {error}=await db.storage.from("roforge-profile-images").upload(path,bytes,{contentType:mime,upsert:false});
 if(error)return denied("IMAGE_UPLOAD_FAILED",503);
 const url=db.storage.from("roforge-profile-images").getPublicUrl(path).data.publicUrl;
 const field=kind==="avatar"?"avatar_url":"banner_url";
 if(requested==="me"){
  const update=await db.from("profiles").update({[field]:url}).eq("id",actor.id).select("username").maybeSingle();
  if(update.error)return denied("PROFILE_UPDATE_FAILED",503);
  if(!update.data)return denied("PROFILE_NOT_FOUND",404);
  invalidatePublicProfile(update.data.username);
  invalidatePublicProfile("me");
 }else{
  const slug=slugifyAuthor(requested);
  const update=await db.from("institutional_author_profiles")
   .update({[field]:url,updated_by:actor.id,updated_at:new Date().toISOString()}).eq("slug",slug).select("slug").maybeSingle();
  if(update.error)return denied("PROFILE_UPDATE_FAILED",503);
  if(!update.data)return denied("PROFILE_NOT_FOUND",404);
  invalidatePublicProfile(slug);
 }
 return answer({url});
}
