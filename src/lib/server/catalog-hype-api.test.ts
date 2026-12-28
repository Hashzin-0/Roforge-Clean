import {NextRequest} from "next/server";
import {beforeEach,describe,expect,it,vi} from "vitest";
import {handleCatalogHype} from "./catalog-hype-api";
import type {DB} from "./community-phase4-core";
import {resolveNativeHype,getReferenceHypeServer} from "../reference-catalog-hype-server";
import {flagSuspiciousInteraction} from "./security-access";
import {invalidatePublicHype} from "./catalog-cache-invalidation";

vi.mock("../reference-catalog-hype-server",()=>({
 resolveNativeHype:vi.fn(),
 getReferenceHypeServer:vi.fn(),
}));
vi.mock("./community-phase4-core",()=>({
 answer:(value:unknown,status=200)=>Response.json(value,{status}),
 denied:(error:string,status=400)=>Response.json({error},{status}),
}));
vi.mock("./security-access",()=>({flagSuspiciousInteraction:vi.fn()}));
vi.mock("./catalog-cache-invalidation",()=>({invalidatePublicHype:vi.fn()}));

const key="catalog:skill:sample";
const actor={id:"42"};
function req(method:string,body?:unknown,suffix=""){
 return new NextRequest("https://example.test/api/v3/community/catalog-hype"+suffix,{
  method,body:body?JSON.stringify(body):undefined,headers:{"content-type":"application/json"},
 });
}
function makeDb(manager?:string){
 const vote=new Set<string>();
 const native={
  upsert:vi.fn(async(row:{user_id:string;resource_key:string})=>{vote.add(row.user_id);return {error:null};}),
  delete:vi.fn(()=>({eq:()=>({eq:(_field:string,id:string)=>{vote.delete(id);return {error:null};}})})),
  select:vi.fn((_columns:string,options?:{head?:boolean})=>({eq:()=>options?.head?{count:vote.size,error:null}:{
   eq:(_field:string,id:string)=>({maybeSingle:async()=>({data:vote.has(id)?{resource_key:key}:null,error:null})}),
  }})),
 };
 const total=vi.fn(async()=>({data:vote.size?{hypes:vote.size}:null,error:null}));
 const db={from:vi.fn((name:string)=>name==="catalog_public_hypes"?native:{
  select:()=>({eq:()=>({maybeSingle:name==="catalog_hype_totals"?total:async()=>({data:manager?{manager_id:manager}:null,error:null})})}),
 })} as unknown as DB;
 return {db,native};
}

beforeEach(()=>{
 vi.resetAllMocks();
 vi.mocked(resolveNativeHype).mockResolvedValue({resourceKey:key,title:"Sample",href:"/catalogo/skill/sample",availability:"available",author:"Roforge"});
 vi.mocked(flagSuspiciousInteraction).mockResolvedValue({suspicious:false,reason:null});
});
describe("catalog public hype API",()=>{
 it("returns public ranking without authenticating the viewer",async()=>{
  const auth=vi.fn();
  vi.mocked(getReferenceHypeServer).mockResolvedValue([]);
  const response=await handleCatalogHype(req("GET",null,"?tab=skill&q=abc"),makeDb().db,auth);
  expect(await response.json()).toEqual({results:[],ranked_sample_limit_per_kind:72});
  expect(auth).not.toHaveBeenCalled();
  expect(getReferenceHypeServer).toHaveBeenCalledWith("skills","abc");
 });
 it("cannot write anonymously or target retired/malformed resources",async()=>{
  const {db,native}=makeDb();
  expect((await handleCatalogHype(req("PUT",{key}),db,async()=>null)).status).toBe(401);
  expect((await handleCatalogHype(req("PUT",{key,user_id:"spoof"}),db,async()=>actor)).status).toBe(400);
  vi.mocked(resolveNativeHype).mockResolvedValueOnce(null);
  expect((await handleCatalogHype(req("PUT",{key}),db,async()=>actor)).status).toBe(404);
  expect(native.upsert).not.toHaveBeenCalled();
 });
 it("blocks authors' self-hype and coordinated activity before the write",async()=>{
  const own=makeDb(actor.id),unowned=makeDb();
  expect((await handleCatalogHype(req("PUT",{key}),own.db,async()=>actor)).status).toBe(403);
  vi.mocked(flagSuspiciousInteraction).mockResolvedValueOnce({suspicious:true,reason:"NEW_ACCOUNT_COORDINATED_PATTERN"});
  expect((await handleCatalogHype(req("PUT",{key}),unowned.db,async()=>actor)).status).toBe(409);
  expect(own.native.upsert).not.toHaveBeenCalled();
  expect(unowned.native.upsert).not.toHaveBeenCalled();
 });
 it("sets idempotent native votes from authenticated identity, reads one voter, and withdraws",async()=>{
  const {db,native}=makeDb();
  for(const _ of [1,2]){
   const write=await handleCatalogHype(req("PUT",{key}),db,async()=>actor);
   expect(await write.json()).toEqual({active:true,hypes:1});
  }
  const read=await handleCatalogHype(req("GET",null,"?key="+encodeURIComponent(key)),db,async()=>actor);
  expect(await read.json()).toEqual({active:true,hypes:1});
  expect(native.upsert).toHaveBeenLastCalledWith({resource_key:key,user_id:actor.id},
   {onConflict:"resource_key,user_id",ignoreDuplicates:true});
  const removed=await handleCatalogHype(req("DELETE",{key}),db,async()=>actor);
  expect(await removed.json()).toEqual({active:false,hypes:0});
  expect(vi.mocked(invalidatePublicHype).mock.calls).toEqual([["skill"],["skill"],["skill"]]);
 });
});
