import {createHash} from "node:crypto";
import type {SupabaseClient} from "@supabase/supabase-js";
import {z} from "zod";
import {Kind} from "@/lib/community/schema";
import {auditPublication} from "@/lib/capabilities/publication-audit";
import type {PackageFile} from "@/lib/capabilities/converter";

const bucket="roforge-community-private";
const pathSchema=z.string().min(1).max(300).regex(/^[a-zA-Z0-9_./ ()-]+$/)
 .refine(p=>!p.startsWith("/")&&!p.split("/").some(s=>!s||s==="."||s===".."));
const manifestSchema=z.array(z.object({path:pathSchema,bytes:z.number().int().nonnegative().optional(),
 sha256:z.string().regex(/^[a-f0-9]{64}$/).optional()})).min(1).max(40);
export type QuarantineType="submission"|"version";
type Entry={id:string;owner_id:string|null;storage_owner_id?:string|null;current_storage_prefix?:string|null;
 submission_id?:string;storage_prefix?:string;file_manifest:unknown;status:string;kind?:unknown};
type Failure={error:string;status:number};
type Loaded={entry:Entry;owner:string;submission:string;prefix:string;manifest:z.infer<typeof manifestSchema>;kind:unknown};
export function quarantinePath(owner:string,submission:string,prefix:string,path:string):string|null{
 if(!z.string().uuid().safeParse(owner).success||!z.string().uuid().safeParse(submission).success||
  !/^(?:package|versions\/[0-9a-f-]{36})$/i.test(prefix)||!pathSchema.safeParse(path).success)return null;
 return [owner,submission,prefix,path].join("/");
}
export async function loadQuarantine(db:SupabaseClient,type:QuarantineType,id:string):Promise<Loaded|Failure>{
 const fields=type==="submission"?"id,owner_id,storage_owner_id,current_storage_prefix,file_manifest,status,kind":
  "id,owner_id,submission_id,storage_prefix,file_manifest,status";
 const {data,error}=await db.from(type==="submission"?"community_submissions":"community_versions").select(fields).eq("id",id).maybeSingle();
 if(error)return {error:"QUARANTINE_LOOKUP_FAILED",status:503};
 if(!data)return {error:"QUARANTINE_NOT_FOUND",status:404};
 const entry=data as unknown as Entry;
 const manifest=manifestSchema.safeParse(entry.file_manifest);
 if(!manifest.success)return {error:"QUARANTINE_MANIFEST_INVALID",status:409};
 let owner=entry.storage_owner_id??entry.owner_id;
 const submission=type==="submission"?entry.id:entry.submission_id;
 let kind=entry.kind;
 if(type==="version"){
  const parent=await db.from("community_submissions").select("owner_id,storage_owner_id,kind").eq("id",submission??"").maybeSingle();
  if(parent.error)return {error:"QUARANTINE_LOOKUP_FAILED",status:503};
  if(!parent.data)return {error:"QUARANTINE_NOT_FOUND",status:404};
  owner=entry.owner_id??parent.data.storage_owner_id;kind=parent.data.kind;
 }
 const prefix=type==="submission"?entry.current_storage_prefix??"package":entry.storage_prefix??"";
 if(!owner||!submission||!quarantinePath(owner,submission,prefix,manifest.data[0].path))
  return {error:"QUARANTINE_LOCATION_INVALID",status:409};
 return {entry,owner,submission,prefix,manifest:manifest.data,kind};
}
export async function signQuarantine(db:SupabaseClient,loaded:Loaded,path:string):Promise<Failure|{url:string}>{
 if(!loaded.manifest.some(f=>f.path===path))return {error:"QUARANTINE_NOT_FOUND",status:404} as const;
 const location=quarantinePath(loaded.owner,loaded.submission,loaded.prefix,path);
 if(!location)return {error:"QUARANTINE_LOCATION_INVALID",status:409} as const;
 const split=location.lastIndexOf("/"),dir=location.slice(0,split),name=location.slice(split+1);
 const listed=await db.storage.from(bucket).list(dir,{search:name,limit:100});
 if(listed.error)return {error:"QUARANTINE_STORAGE_UNAVAILABLE",status:503} as const;
 if(!listed.data?.some(f=>f.name===name))return {error:"QUARANTINE_FILE_MISSING",status:404} as const;
 const {data,error}=await db.storage.from(bucket).createSignedUrl(location,60,{download:name});
 if(error||!data)return {error:"QUARANTINE_STORAGE_UNAVAILABLE",status:503} as const;
 return {url:data.signedUrl} as const;
}
/** Check that the reviewed package still exists before publishing it. */
export async function verifyQuarantineFiles(db:SupabaseClient,type:QuarantineType,id:string):Promise<Failure|null>{
 const loaded=await loadQuarantine(db,type,id);
 if("error" in loaded)return loaded;
 for(const file of loaded.manifest){
  const location=quarantinePath(loaded.owner,loaded.submission,loaded.prefix,file.path);
  if(!location)return {error:"QUARANTINE_LOCATION_INVALID",status:409};
  const slash=location.lastIndexOf("/"),name=location.slice(slash+1);
  const result=await db.storage.from(bucket).list(location.slice(0,slash),{search:name,limit:100});
  if(result.error)return {error:"QUARANTINE_STORAGE_UNAVAILABLE",status:503};
  if(!result.data?.some(item=>item.name===name))return {error:"QUARANTINE_FILE_MISSING",status:404};
 }
 return null;
}
/** Recheck the stored bytes without executing them. Never approve automatically. */
export async function reauditQuarantine(db:SupabaseClient,type:QuarantineType,id:string):Promise<Failure|{status:"blocked"|"review";audit_status:string;antivirus_status:string}>{
 const loaded=await loadQuarantine(db,type,id);
 if("error" in loaded)return loaded;
 if(!["blocked","review"].includes(loaded.entry.status))return {error:"MODERATION_NOT_PENDING",status:409};
 const kind=Kind.safeParse(loaded.kind);
 if(!kind.success)return {error:"QUARANTINE_KIND_INVALID",status:409};
 if(loaded.manifest.some(f=>!f.sha256||f.bytes===undefined||f.bytes>1_000_000)||
    loaded.manifest.reduce((n,f)=>n+(f.bytes??0),0)>1_500_000)
  return {error:"QUARANTINE_MANIFEST_INVALID",status:409};
 const files:PackageFile[]=[];
 for(const f of loaded.manifest){
  const location=quarantinePath(loaded.owner,loaded.submission,loaded.prefix,f.path);
  if(!location)return {error:"QUARANTINE_LOCATION_INVALID",status:409};
  const {data,error}=await db.storage.from(bucket).download(location);
  if(error||!data)return {error:"QUARANTINE_FILE_MISSING",status:404};
  if(data.size!==f.bytes)return {error:"QUARANTINE_INTEGRITY_FAILED",status:409};
  const bytes=Buffer.from(await data.arrayBuffer());
  if(createHash("sha256").update(bytes).digest("hex")!==f.sha256)return {error:"QUARANTINE_INTEGRITY_FAILED",status:409};
  const text=bytes.toString("utf8");
  files.push(Buffer.from(text,"utf8").equals(bytes)?{path:f.path,content:text}:{path:f.path,content:bytes.toString("base64"),encoding:"base64"});
 }
 let audit:Awaited<ReturnType<typeof auditPublication>>;
 try{audit=await auditPublication(kind.data,files);}catch{return {error:"REAUDIT_UNAVAILABLE",status:503};}
 const status=audit.status==="blocked"?"blocked":"review";
 const {data,error}=await db.from(type==="submission"?"community_submissions":"community_versions").update({
  status,...(type==="submission"?{published_at:null}:{}),audit_status:audit.status,audit_summary:{findings:audit.findings,antivirus:audit.antivirus,disclaimer:audit.disclaimer,format:audit.format}
 }).eq("id",id).in("status",["blocked","review"]).select("id");
 if(error)return {error:"REAUDIT_SAVE_FAILED",status:503};
 if(!data?.length)return {error:"MODERATION_NOT_PENDING",status:409};
 return {status,audit_status:audit.status,antivirus_status:audit.antivirus.status};
}
