import { createHash, randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { prepareStudioBind } from "@/lib/studio/protocol";
import { robloxProfileNames } from "./roblox-profile";
type DB = SupabaseClient;
const assetEndpoint="https://apis.roblox.com/assets/v1/";
const oauthEndpoint="https://apis.roblox.com/oauth/v1/";
const hash=(value:string|Buffer)=>createHash("sha256").update(value).digest("hex");
export const assetUuid=z.string().uuid();
export const BindingSchema=z.object({
  session_id:assetUuid,documentId:assetUuid,nodeId:z.string().min(1).max(100),
  property:z.enum(["Image","SoundId","AnimationId","Video","Texture","ColorMap","NormalMap","RoughnessMap","MetalnessMap","MeshId","Asset"]),
  partId:z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/).optional()
}).strict();
export const PublishSchema=z.object({
  asset_type:z.enum(["Image","Audio","Video","Animation","Model"]),
  mime_type:z.enum(["image/png","image/jpeg","image/bmp","audio/mpeg","audio/ogg","audio/wav","audio/flac",
    "video/mp4","video/mov","model/fbx","model/gltf+json","model/gltf-binary","model/x-rbxm"]),
  filename:z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_. -]{0,119}$/),
  name:z.string().trim().min(1).max(100), description:z.string().max(1000).default("Created with Roforge Studio"),
  bindings:z.array(BindingSchema).max(100).default([])
}).strict();
export type PublishInput=z.infer<typeof PublishSchema>;
export class AssetError extends Error {
  constructor(public readonly code:string,message:string){super(message);}
}
function config(){
  const clientId=process.env.ROBLOX_OAUTH_CLIENT_ID;
  const clientSecret=process.env.ROBLOX_OAUTH_CLIENT_SECRET;
  const keyHex=process.env.ROBLOX_OAUTH_ENCRYPTION_KEY;
  const origin=process.env.ROFORGE_PUBLIC_ORIGIN;
  if(!clientId||!clientSecret||!keyHex||!origin)throw new AssetError("OAUTH_UNCONFIGURED","OAuth Roblox não configurado.");
  if(!/^[0-9a-fA-F]{64}$/.test(keyHex))throw new AssetError("BAD_ENCRYPTION_KEY","Chave de cifragem inválida.");
  const url=new URL(origin);
  if(url.protocol!=="https:"||url.username||url.password||url.pathname!=="/"||url.search||url.hash)throw new AssetError("INVALID_ORIGIN","ROFORGE_PUBLIC_ORIGIN precisa ser uma origem HTTPS.");
  return {clientId,clientSecret,key:Buffer.from(keyHex,"hex"),origin:url.origin,redirect:url.origin+"/api/studio/roblox/callback"};
}
export function robloxPublicOrigin(){
  const value=process.env.ROFORGE_PUBLIC_ORIGIN;
  if(!value)throw new AssetError("OAUTH_UNCONFIGURED","ROFORGE_PUBLIC_ORIGIN is not configured.");
  let url:URL;
  try{url=new URL(value);}catch{throw new AssetError("INVALID_ORIGIN","ROFORGE_PUBLIC_ORIGIN is invalid.");}
  if(url.protocol!=="https:"||url.username||url.password||url.pathname!=="/"||url.search||url.hash)
    throw new AssetError("INVALID_ORIGIN","ROFORGE_PUBLIC_ORIGIN must be an HTTPS origin.");
  return url.origin;
}
export function adminAssetsDb():DB{
  const secret=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!secret)throw new AssetError("STUDIO_STORAGE_UNCONFIGURED","Servidor não configurado.");
  return createClient(SUPABASE_URL,secret,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
function encrypt(text:string){
  const {key}=config(),iv=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",key,iv);
  const data=Buffer.concat([cipher.update(text,"utf8"),cipher.final()]);
  return [iv.toString("base64url"),cipher.getAuthTag().toString("base64url"),data.toString("base64url")].join(".");
}
function decrypt(text:string){
  const {key}=config();
  const parts=text.split(".");
  if(parts.length!==3)throw new AssetError("TOKEN_INVALID","Credencial inválida.");
  const decipher=createDecipheriv("aes-256-gcm",key,Buffer.from(parts[0],"base64url"));
  decipher.setAuthTag(Buffer.from(parts[1],"base64url"));
  return Buffer.concat([decipher.update(Buffer.from(parts[2],"base64url")),decipher.final()]).toString("utf8");
}
async function oauthToken(payload:URLSearchParams){
  const res=await fetch(oauthEndpoint+"token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:payload,cache:"no-store",signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw new AssetError("ROBLOX_OAUTH_FAILED","Falha na autorização Roblox.");
  const json=await res.json() as Record<string,unknown>;
  if(typeof json.access_token!=="string"||typeof json.refresh_token!=="string"||typeof json.expires_in!=="number")
    throw new AssetError("ROBLOX_TOKEN_INVALID","Credenciais Roblox incompletas.");
  return {access:json.access_token,refresh:json.refresh_token,expires:new Date(Date.now()+json.expires_in*1000).toISOString(),scope:String(json.scope??"")};
}
export async function createRobloxAuthorizeUrl(db:DB,ownerId:string){
  const cfg=config(),state=randomBytes(32).toString("base64url"),codeVerifier=randomBytes(32).toString("base64url");
  const {error}=await db.from("studio_roblox_oauth_states").insert({
    state_hash:hash(state),owner_id:ownerId,code_verifier_cipher:encrypt(codeVerifier),expires_at:new Date(Date.now()+600_000).toISOString()
  });
  if(error)throw new AssetError("OAUTH_STORAGE_FAILED","Não foi possível iniciar a autorização.");
  const url=new URL(oauthEndpoint+"authorize");
  url.searchParams.set("client_id",cfg.clientId);
  url.searchParams.set("redirect_uri",cfg.redirect);
  url.searchParams.set("response_type","code");
  url.searchParams.set("scope","openid profile asset:read asset:write");
  url.searchParams.set("state",state);
  // Let Roblox choose the required account-selection/login/consent screens; forcing prompt caused an authorization error.
  url.searchParams.set("code_challenge",createHash("sha256").update(codeVerifier).digest("base64url"));
  url.searchParams.set("code_challenge_method","S256");
  return url.toString();
}
export async function completeRobloxAuth(db:DB,code:string,state:string){
  if(!/^[A-Za-z0-9_-]{40,100}$/.test(state)||!code||code.length>500)throw new AssetError("INVALID_STATE","Autorização inválida.");
  const stateHash=hash(state);
  const {data:claim,error}=await db.from("studio_roblox_oauth_states").update({used_at:new Date().toISOString()})
    .eq("state_hash",stateHash).is("used_at",null).gt("expires_at",new Date().toISOString())
    .select("owner_id,code_verifier_cipher").maybeSingle();
  if(error||!claim)throw new AssetError("STATE_EXPIRED","Autorização expirada ou utilizada.");
  const cfg=config();
  let codeVerifier:string|undefined;
  if(typeof claim.code_verifier_cipher==="string"){
    codeVerifier=decrypt(claim.code_verifier_cipher);
    const {error:clearError}=await db.from("studio_roblox_oauth_states").update({code_verifier_cipher:null}).eq("state_hash",stateHash);
    if(clearError)throw new AssetError("OAUTH_STORAGE_FAILED","Falha ao consumir o verificador PKCE.");
  }
  const token=await oauthToken(new URLSearchParams({
    grant_type:"authorization_code",code,client_id:cfg.clientId,client_secret:cfg.clientSecret,redirect_uri:cfg.redirect,
    ...(codeVerifier?{code_verifier:codeVerifier}:{})
  }));
  const profile=await fetch(oauthEndpoint+"userinfo",{headers:{Authorization:"Bearer "+token.access},cache:"no-store",signal:AbortSignal.timeout(15000)});
  if(!profile.ok)throw new AssetError("ROBLOX_USERINFO_FAILED","Não foi possível identificar a conta Roblox.");
  const user=await profile.json() as {sub?:unknown;name?:unknown;nickname?:unknown;preferred_username?:unknown};
  if(typeof user.sub!=="string"||!/^[1-9]\d{0,19}$/.test(user.sub))throw new AssetError("INVALID_ROBLOX_USER","Usuário Roblox inválido.");
  const {error:storeError}=await db.from("studio_roblox_accounts").upsert({
    owner_id:claim.owner_id,roblox_user_id:user.sub,...robloxProfileNames(user),access_cipher:encrypt(token.access),
    refresh_cipher:encrypt(token.refresh),expires_at:token.expires,scopes:token.scope,updated_at:new Date().toISOString()
  },{onConflict:"owner_id"});
  if(storeError)throw new AssetError("OAUTH_STORAGE_FAILED","Falha ao salvar autorização.");
  const {error:completionError}=await db.from("studio_roblox_oauth_states").update({completed_at:new Date().toISOString()}).eq("state_hash",stateHash).eq("owner_id",claim.owner_id);
  if(completionError)throw new AssetError("OAUTH_STORAGE_FAILED","Falha ao confirmar autorização.");
  return {roblox_user_id:user.sub,...robloxProfileNames(user)};
}
async function getAccount(db:DB,ownerId:string){
  const {data,error}=await db.from("studio_roblox_accounts").select("*").eq("owner_id",ownerId).maybeSingle();
  if(error)throw new AssetError("ASSET_STORAGE_FAILED","Falha ao consultar autorização.");
  return data as {owner_id:string;roblox_user_id:string;roblox_display_name:string|null;roblox_username:string|null;access_cipher:string;refresh_cipher:string;expires_at:string;scopes:string}|null;
}
export async function robloxAccountStatus(db:DB,ownerId:string){
  const account=await getAccount(db,ownerId);
  if (!account) return {connected:false as const};
  let names = {roblox_display_name:account.roblox_display_name ?? null,roblox_username:account.roblox_username ?? null};
  if (!names.roblox_display_name && !names.roblox_username) {
    // Older connections are enriched lazily using the already authorized profile scope.
    try {
      const {token} = await accessToken(db,ownerId);
      const response = await fetch(oauthEndpoint+"userinfo",{headers:{Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(15000)});
      if (response.ok) {
        const user = await response.json() as {sub?:unknown;name?:unknown;nickname?:unknown;preferred_username?:unknown};
        if (user.sub === account.roblox_user_id) {
          names = robloxProfileNames(user);
          if (names.roblox_display_name || names.roblox_username) {
            await db.from("studio_roblox_accounts").update(names).eq("owner_id",ownerId).eq("roblox_user_id",account.roblox_user_id);
          }
        }
      }
    } catch { /* The connection remains valid if the profile is temporarily unavailable. */ }
  }
  return {connected:true as const,roblox_user_id:account.roblox_user_id,...names,scopes:account.scopes};
}
async function accessToken(db:DB,ownerId:string){
  const account=await getAccount(db,ownerId);
  if(!account)throw new AssetError("ROBLOX_NOT_CONNECTED","Conecte sua conta Roblox via studio_asset_connect.");
  if(Date.parse(account.expires_at)>Date.now()+60_000)return {token:decrypt(account.access_cipher),userId:account.roblox_user_id};
  const cfg=config();
  const renewed=await oauthToken(new URLSearchParams({
    grant_type:"refresh_token",refresh_token:decrypt(account.refresh_cipher),client_id:cfg.clientId,client_secret:cfg.clientSecret
  }));
  const {error}=await db.from("studio_roblox_accounts").update({
    access_cipher:encrypt(renewed.access),refresh_cipher:encrypt(renewed.refresh),
    expires_at:renewed.expires,scopes:renewed.scope,updated_at:new Date().toISOString()
  }).eq("owner_id",ownerId);
  if(error)throw new AssetError("OAUTH_STORAGE_FAILED","Falha ao renovar autorização.");
  return {token:renewed.access,userId:account.roblox_user_id};
}
export async function disconnectRoblox(db:DB,ownerId:string){
  const account=await getAccount(db,ownerId);
  if(!account)return {disconnected:true};
  try{
    const cfg=config();
    await fetch(oauthEndpoint+"token/revoke",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},
      body:new URLSearchParams({token:decrypt(account.refresh_cipher),client_id:cfg.clientId,client_secret:cfg.clientSecret}),
      signal:AbortSignal.timeout(8000),cache:"no-store"});
  }catch{/* Revogação local sempre continua; o token remoto também pode ser revogado no Roblox. */}
  const {error}=await db.from("studio_roblox_accounts").delete().eq("owner_id",ownerId);
  if(error)throw new AssetError("ASSET_STORAGE_FAILED","Falha ao desconectar.");
  return {disconnected:true};
}
const formats:Record<string,{type:string;extensions:string[]}>={
  "image/png":{type:"Image",extensions:["png"]},
  "image/jpeg":{type:"Image",extensions:["jpg","jpeg"]},
  "image/bmp":{type:"Image",extensions:["bmp"]},
  "audio/mpeg":{type:"Audio",extensions:["mp3"]},
  "audio/ogg":{type:"Audio",extensions:["ogg"]},
  "audio/wav":{type:"Audio",extensions:["wav"]},
  "audio/flac":{type:"Audio",extensions:["flac"]},
  "video/mp4":{type:"Video",extensions:["mp4"]},
  "video/mov":{type:"Video",extensions:["mov"]},
  "model/fbx":{type:"Model",extensions:["fbx"]},
  "model/gltf+json":{type:"Model",extensions:["gltf"]},
  "model/gltf-binary":{type:"Model",extensions:["glb"]},
  "model/x-rbxm":{type:"Animation",extensions:["rbxm","rbxmx"]}
};
export function validateAssetFile(input:PublishInput,buffer:Buffer){
  const format=formats[input.mime_type];
  if(!format||format.type!==input.asset_type)throw new AssetError("INVALID_FORMAT","Tipo e MIME incompatíveis.");
  const ext=input.filename.toLowerCase().split(".").pop()??"";
  if(!format.extensions.includes(ext))throw new AssetError("INVALID_EXTENSION","Extensão de arquivo não corresponde ao tipo.");
  if(buffer.length===0||buffer.length>20_000_000)throw new AssetError("FILE_SIZE_LIMIT","Tamanho permitido: até 20 MB.");
  const start=buffer.subarray(0,24).toString("latin1");
  const prefix=(v:string)=>start.startsWith(v);
  const hex=(v:string)=>buffer.subarray(0,v.length/2).toString("hex")===v;
  const valid=input.mime_type==="image/png"?hex("89504e470d0a1a0a"):
    input.mime_type==="image/jpeg"?hex("ffd8"):
    input.mime_type==="image/bmp"?prefix("BM"):
    input.mime_type==="audio/ogg"?prefix("OggS"):
    input.mime_type==="audio/wav"?prefix("RIFF")&&buffer.subarray(8,12).toString("ascii")==="WAVE":
    input.mime_type==="audio/flac"?prefix("fLaC"):
    input.mime_type==="audio/mpeg"?prefix("ID3")||hex("fffb")||hex("fff3")||hex("fff2"):
    input.mime_type==="video/mp4"||input.mime_type==="video/mov"?buffer.subarray(4,8).toString("ascii")==="ftyp":
    input.mime_type==="model/gltf-binary"?prefix("glTF"):
    input.mime_type==="model/fbx"?prefix("Kaydara FBX Binary"):
    input.mime_type==="model/gltf+json"?start.trimStart().startsWith("{"):
    input.mime_type==="model/x-rbxm"?prefix("<roblox")||prefix("<!DOCTYPE")||prefix("<\u003fxml")||prefix("<roblox")||prefix("RBX"):
    false;
  if(!valid)throw new AssetError("INVALID_SIGNATURE","Assinatura de arquivo incompatível.");
}
const readOperation=(value:unknown)=>{
  const path=(value as {path?:unknown}|null)?.path;
  if(typeof path!=="string"||!/^operations\/[A-Za-z0-9_-]{1,180}$/.test(path))throw new AssetError("OPERATION_INVALID","Resposta inesperada do Open Cloud.");
  return path;
};
async function createBindings(db:DB,ownerId:string,uploadId:string,bindings:PublishInput["bindings"]){
  if(!bindings.length)return;
  const ids=Array.from(new Set(bindings.map(b=>b.session_id)));
  const {data:sessions,error}=await db.from("studio_sessions").select("id").eq("owner_id",ownerId).eq("enabled",true).in("id",ids);
  if(error||sessions?.length!==ids.length)throw new AssetError("SESSION_NOT_OWNED","Sessão Studio não autorizada.");
  const {error:saveError}=await db.from("studio_asset_bindings").insert(bindings.map(b=>({
    owner_id:ownerId,upload_id:uploadId,session_id:b.session_id,document_id:b.documentId,node_id:b.nodeId,
    property:b.property,part_id:b.partId??null
  })));
  if(saveError)throw new AssetError("ASSET_STORAGE_FAILED","Falha ao salvar referência de asset.");
}
export async function publishAsset(db:DB,ownerId:string,input:PublishInput,buffer:Buffer){
  validateAssetFile(input,buffer);
  const {token,userId}=await accessToken(db,ownerId);
  const contentHash=hash(buffer);
  const {data:existing}=await db.from("studio_asset_uploads").select("id,status,asset_id,operation_path").eq("owner_id",ownerId)
    .eq("roblox_user_id",userId).eq("asset_type",input.asset_type).eq("content_hash",contentHash).maybeSingle();
  if(existing&&existing.status!=="failed"){
    await createBindings(db,ownerId,existing.id,input.bindings);
    return {upload_id:existing.id,status:existing.status,asset_id:existing.asset_id,deduplicated:true};
  }
  // O status uploading reserva o hash e evita criar uploads duplicados na concorrência.
  const reserved=existing?
    await db.from("studio_asset_uploads").update({status:"uploading",error_message:null}).eq("id",existing.id).eq("status","failed").select("id").maybeSingle():
    await db.from("studio_asset_uploads").insert({owner_id:ownerId,roblox_user_id:userId,content_hash:contentHash,
      asset_type:input.asset_type,name:input.name,status:"uploading"}).select("id").maybeSingle();
  if(reserved.error)throw new AssetError("ASSET_ALREADY_RESERVED","Um upload equivalente já está em andamento.");
  if(!reserved.data)throw new AssetError("ASSET_ALREADY_RESERVED","Um upload equivalente já está em andamento.");
  const id=reserved.data.id as string;
  let operationCreated=false;
  try{
    const form=new FormData();
    form.set("request",JSON.stringify({assetType:input.asset_type,displayName:input.name,description:input.description,
      creationContext:{creator:{userId},expectedPrice:0,
        ...(input.asset_type==="Image"?{assetPrivacy:"restricted"}:{})}}));
    form.set("fileContent",new Blob([new Uint8Array(buffer)],{type:input.mime_type}),input.filename);
    const res=await fetch(assetEndpoint+"assets",{method:"POST",headers:{Authorization:"Bearer "+token},body:form,
      cache:"no-store",signal:AbortSignal.timeout(25000)});
    if(!res.ok)throw new AssetError("ROBLOX_UPLOAD_REJECTED","Roblox rejeitou o upload (HTTP "+res.status+").");
    const path=readOperation(await res.json());
    operationCreated=true;
    const {error}=await db.from("studio_asset_uploads").update({status:"processing",operation_path:path,
      checked_at:null,updated_at:new Date().toISOString()}).eq("id",id);
    if(error)throw new AssetError("ASSET_STORAGE_FAILED","Upload recebido pelo Roblox mas não registrado.");
    await createBindings(db,ownerId,id,input.bindings);
    return {upload_id:id,status:"processing",operation_path:path,deduplicated:false};
  }catch(error){
    if(!operationCreated)await db.from("studio_asset_uploads").update({status:"failed",error_message:error instanceof AssetError?error.code:"UPLOAD_FAILED"}).eq("id",id);
    throw error;
  }
}
async function queueReadyBindings(db:DB,ownerId:string,upload:{id:string;asset_id:string}){
  const {data:bindings,error}=await db.from("studio_asset_bindings").select("*").eq("upload_id",upload.id).eq("owner_id",ownerId).is("queued_at",null).limit(100);
  if(error)throw new AssetError("ASSET_STORAGE_FAILED","Falha na resolução das referências.");
  for(const binding of bindings??[]){
    const {data:session}=await db.from("studio_sessions").select("id").eq("id",binding.session_id).eq("owner_id",ownerId).eq("enabled",true).maybeSingle();
    if(!session)continue;
    const payload=prepareStudioBind({documentId:binding.document_id,nodeId:binding.node_id,property:binding.property,
      assetId:upload.asset_id,partId:binding.part_id??undefined});
    const {error:queued}=await db.from("studio_commands").insert({
      owner_id:ownerId,session_id:session.id,kind:"patch",request_id:binding.id,payload
    });
    if(queued&&queued.code!=="23505")throw new AssetError("BIND_FAILED","Falha no vínculo automático.");
    await db.from("studio_asset_bindings").update({queued_at:new Date().toISOString()}).eq("id",binding.id);
  }
}
export async function assetUploadStatus(db:DB,ownerId:string,uploadId:string,allowPoll=true){
  const {data:upload,error}=await db.from("studio_asset_uploads").select("*").eq("owner_id",ownerId).eq("id",uploadId).maybeSingle();
  if(error)throw new AssetError("ASSET_STORAGE_FAILED","Falha na consulta do upload.");
  if(!upload)throw new AssetError("ASSET_NOT_FOUND","Upload não encontrado.");
  if(upload.status==="processing"&&allowPoll&&upload.operation_path&&
    (!upload.checked_at||Date.now()-Date.parse(upload.checked_at)>5000)){
    const {token}=await accessToken(db,ownerId);
    const res=await fetch(assetEndpoint+upload.operation_path,{headers:{Authorization:"Bearer "+token},
      cache:"no-store",signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw new AssetError("ROBLOX_STATUS_FAILED","Falha ao consultar operação Roblox.");
    const operation=await res.json() as {done?:boolean;response?:{assetId?:string;moderationResult?:{moderationState?:string}};error?:{message?:string}};
    const patch:Record<string,unknown>={checked_at:new Date().toISOString(),updated_at:new Date().toISOString()};
    if(operation.done){
      if(operation.error){patch.status="failed";patch.error_message="ROBLOX_ASSET_PROCESSING_FAILED";}
      else if(/^[1-9]\d{0,19}$/.test(operation.response?.assetId??"")){
        const moderation=operation.response?.moderationResult?.moderationState??"Pending";
        patch.status=moderation==="Approved"?"completed":moderation==="Rejected"?"failed":"moderating";
        patch.asset_id=operation.response?.assetId;
        patch.moderation_state=moderation;
        if(moderation==="Rejected")patch.error_message="ROBLOX_MODERATION_REJECTED";
      }else{patch.status="failed";patch.error_message="ASSET_ID_NOT_RETURNED";}
    }
    const {error:save}=await db.from("studio_asset_uploads").update(patch).eq("id",upload.id);
    if(save)throw new AssetError("ASSET_STORAGE_FAILED","Falha ao registrar resultado.");
    Object.assign(upload,patch);
  }
  if(upload.status==="moderating"&&upload.asset_id&&allowPoll&&
    (!upload.checked_at||Date.now()-Date.parse(upload.checked_at)>10000)){
    const {token}=await accessToken(db,ownerId);
    const res=await fetch(assetEndpoint+"assets/"+upload.asset_id,{headers:{Authorization:"Bearer "+token},
      cache:"no-store",signal:AbortSignal.timeout(12000)});
    if(res.ok){
      const metadata=await res.json() as {moderationResult?:{moderationState?:string}};
      const moderation=metadata.moderationResult?.moderationState??"Pending";
      const status=moderation==="Approved"?"completed":moderation==="Rejected"?"failed":"moderating";
      const patch={status,moderation_state:moderation,checked_at:new Date().toISOString(),
        error_message:status==="failed"?"ROBLOX_MODERATION_REJECTED":null};
      const {error:save}=await db.from("studio_asset_uploads").update(patch).eq("id",upload.id);
      if(save)throw new AssetError("ASSET_STORAGE_FAILED","Falha ao registrar moderação.");
      Object.assign(upload,patch);
    }
  }
  if(upload.status==="completed"&&upload.asset_id)await queueReadyBindings(db,ownerId,upload as {id:string;asset_id:string});
  return {upload_id:upload.id,status:upload.status,asset_id:upload.asset_id??null,
    moderation_state:upload.moderation_state??null,operation_path:upload.operation_path??null,
    error:upload.error_message??null,
    ...(upload.asset_type==="Model"&&upload.status==="completed"?{next:"Insira o modelo autorizado pelo inventário ou Importer do Roblox Studio."}:{})};
}
export async function advanceStudioAssets(db:DB,ownerId:string,sessionId:string){
  const {data:bindings}=await db.from("studio_asset_bindings").select("upload_id").eq("owner_id",ownerId).eq("session_id",sessionId).is("queued_at",null).limit(10);
  const ids=Array.from(new Set((bindings??[]).map(x=>x.upload_id)));
  if(!ids.length)return false;
  const {data:uploads}=await db.from("studio_asset_uploads").select("id,status,checked_at").eq("owner_id",ownerId).in("id",ids)
    .in("status",["processing","moderating","completed"]).order("checked_at",{ascending:true,nullsFirst:true}).limit(1);
  if(!uploads?.[0])return false;
  const result=await assetUploadStatus(db,ownerId,uploads[0].id);
  return result.status==="processing"||result.status==="moderating"||ids.length>1;
}
