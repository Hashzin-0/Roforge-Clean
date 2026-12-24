import { NextRequest } from "next/server";
import { z } from "zod";
import { liveIdentity } from "./mcp-live";

const string={type:"string"},obj={type:"object",additionalProperties:true};
const kinds=["skill","agent","mcp","api","asset","diretriz","vault"] as const;
function tool(name:string,description:string,properties:Record<string,unknown>,required:string[]=[]){
  return {name,description,inputSchema:{type:"object",properties,required,additionalProperties:false}};
}
export const accountTools=[
  tool("account_profile","Consultar perfil Roforge próprio.",{}),
  tool("account_profile_update","Atualizar nome e avatar do próprio perfil.",{display_name:string,avatar_url:{type:["string","null"]}}),
  tool("account_preferences","Consultar preferências pessoais.",{}),
  tool("account_preferences_update","Mesclar configurações pessoais existentes.",{settings:obj},["settings"]),
  tool("account_favorites","Listar favoritos pessoais.",{}),
  tool("account_favorite_set","Adicionar ou remover favorito pessoal.",{kind:{type:"string",enum:kinds},slug:string,active:{type:"boolean"}},["kind","slug","active"])
];
const settings=z.record(z.string(),z.unknown());
const inputs:Record<string,z.ZodTypeAny>={
  account_profile:z.object({}).strict(),
  account_profile_update:z.object({display_name:z.string().trim().min(1).max(100).optional(),
    avatar_url:z.string().url().max(2048).refine(v=>v.startsWith("https://")).nullable().optional()}).strict(),
  account_preferences:z.object({}).strict(),
  account_preferences_update:z.object({settings}).strict(),
  account_favorites:z.object({}).strict(),
  account_favorite_set:z.object({kind:z.enum(kinds),slug:z.string().regex(/^[a-z0-9][a-z0-9-]{0,159}$/),active:z.boolean()}).strict()
};
const output=(value:unknown,failed=false)=>({content:[{type:"text",text:JSON.stringify(value)}],...(failed?{isError:true}:{})});
export async function accountTool(request:NextRequest,name:string,raw:unknown){
  const parsed=inputs[name]?.safeParse(raw);
  if(!parsed?.success)return output({error:"INVALID_INPUT"},true);
  const identity=await liveIdentity(request);
  if(!identity)return output({error:"AUTH_REQUIRED"},true);
  const {db,userId}=identity;
  const a=parsed.data as Record<string,unknown>;
  if(name==="account_profile"||name==="account_profile_update"){
    const q=name==="account_profile"?db.from("profiles").select("id,display_name,avatar_url,updated_at").eq("id",userId)
      :db.from("profiles").update(a).eq("id",userId).select("id,display_name,avatar_url,updated_at");
    const {data,error}=await q.maybeSingle();
    return output(error?{error:"DATABASE_ERROR"}:data,!!error);
  }
  if(name==="account_preferences"){
    const {data,error}=await db.from("user_preferences").select("settings,updated_at").eq("user_id",userId).maybeSingle();
    return output(error?{error:"DATABASE_ERROR"}:data??{settings:{}},!!error);
  }
  if(name==="account_preferences_update"){
    const {data:existing,error:readError}=await db.from("user_preferences").select("settings,updated_at").eq("user_id",userId).maybeSingle();
    if(readError)return output({error:"DATABASE_ERROR"},true);
    const merged={...(existing?.settings??{}),...(a.settings as object)};
    if(Buffer.byteLength(JSON.stringify(merged))>32000)return output({error:"SETTINGS_TOO_LARGE"},true);
    const q=existing?db.from("user_preferences").update({settings:merged}).eq("user_id",userId).eq("updated_at",existing.updated_at)
      :db.from("user_preferences").insert({user_id:userId,settings:merged});
    const {data,error}=await q.select("settings,updated_at").maybeSingle();
    return output(error||!data?{error:"PREFERENCES_CHANGED"}:data,!!error||!data);
  }
  if(name==="account_favorites"){
    const {data,error}=await db.from("user_favorites").select("kind,slug,created_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(500);
    return output(error?{error:"DATABASE_ERROR"}:data,!!error);
  }
  const q=a.active?db.from("user_favorites").upsert({user_id:userId,kind:a.kind,slug:a.slug},{onConflict:"user_id,kind,slug"})
    :db.from("user_favorites").delete().eq("user_id",userId).eq("kind",a.kind).eq("slug",a.slug);
  const {error}=await q;
  return output(error?{error:"DATABASE_ERROR"}:{ok:true},!!error);
}
