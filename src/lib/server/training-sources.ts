import {z} from "zod";
import catalog from "@/lib/training/sources.json";

const sha=z.string().regex(/^[a-f0-9]{40}$/);
const ref=z.string().regex(/^refs\/pr\/[1-9]\d{0,8}$/);
const head=z.object({num:z.number().int().positive(),author:z.object({name:z.string()}),status:z.enum(["open","draft"]),isPullRequest:z.literal(true)});
const repo=z.string().regex(/^[a-z0-9][a-z0-9_.-]*\/[a-z0-9][a-z0-9_.-]*$/i).max(160);
const approved=z.object({repo,revision:sha}).strict();

export type TrainingEngine=keyof typeof catalog.engines;
export type EngineSource={
 repo:string;nativeRevision:string;live:{ref:string;revision:string;status:"open"|"draft"}|null;
 discovery:"ok"|"unavailable";
};
export const smokeSource=catalog.smoke;
export const engineRegistry=catalog.engines;

async function hubJSON(path:string,request:typeof fetch){
 const res=await request("https://huggingface.co"+path,{
  signal:AbortSignal.timeout(4500),redirect:"error",headers:{Accept:"application/json"},
  next:{revalidate:30}
 });
 if(!res.ok)throw new Error("HF indisponível");
 return res.json() as Promise<unknown>;
}

export async function discoverEngine(engine:TrainingEngine,request:typeof fetch=fetch):Promise<EngineSource>{
 const entry=catalog.engines[engine];
 const base="/api/models/"+entry.repo;
 try{
  const [rawRefs,rawPrs]=await Promise.all([
   hubJSON(base+"/refs?include_prs=1",request),
   hubJSON(base+"/discussions?discussion_type=pull_request&discussion_status=open",request)
  ]);
  const refs=z.object({pullRequests:z.array(z.unknown()).max(200)}).parse(rawRefs);
  const prs=z.object({discussions:z.array(z.unknown()).max(100)}).parse(rawPrs);
  const parsed=new Map<string,string>();
  for(const item of refs.pullRequests){
   const row=z.object({ref,targetCommit:sha}).safeParse(item);
   if(row.success)parsed.set(row.data.ref,row.data.targetCommit);
  }
  const trusted=prs.discussions.flatMap(item=>{const p=head.safeParse(item);return p.success?[p.data]:[];})
   .filter(pr=>pr.author.name.toLowerCase()===entry.repo.split("/")[0].toLowerCase()&&parsed.has("refs/pr/"+pr.num))
   .sort((a,b)=>b.num-a.num)[0];
  return {...entry,discovery:"ok",live:trusted?{ref:"refs/pr/"+trusted.num,revision:parsed.get("refs/pr/"+trusted.num)!,status:trusted.status}:null};
 }catch{return {...entry,discovery:"unavailable",live:null};}
}

/** Only the server/operator can register a native dataset. Never interpret its payload as executable instructions. */
export function nativeDataset(engine:TrainingEngine,provided="",registry=process.env.ROFORGE_NATIVE_DATASETS){
 if(!registry||registry.length>20_000)return null;
 try{
  const entries=z.object({audio:z.array(approved).max(20).optional(),"3d":z.array(approved).max(20).optional()}).strict().parse(JSON.parse(registry))[engine]??[];
  return (provided?entries.find(item=>item.repo===provided):entries[0])??null;
 }catch{return null;}
}
