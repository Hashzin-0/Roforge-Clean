import {afterEach,describe,expect,it,vi} from "vitest";
import {loadReferenceHype} from "./reference-catalog-hype-server";
import type {DB} from "./server/community-phase4-core";
import {getReferenceHype} from "@/components/reference/reference-catalog-hype";

vi.mock("./catalog",()=>({getCatalogIndex:async()=>[
 {slug:"native",title:"Native brush",description:"Canvas brush",category:"UI",origin:"own",tags:["Canvas"]},
 {slug:"unreleased",title:"Future brush",description:"Canvas",category:"UI",tags:[],availability:"development"},
]}));
vi.mock("./resource-catalog",()=>({getVaultIndex:async()=>[],getAssetEntry:async(slug:string)=>slug==="boat"?{
 slug,title:"Barco",description:"Modelo",categories:["3d"],tags:[],availability:"available",
}:null}));
vi.mock("./directives",()=>({getDirectiveIndex:async()=>[]}));
vi.mock("./jailbreaks",()=>({getJailbreakIndex:()=>[]}));
vi.mock("./studio-plugin-catalog",()=>({getStudioPluginCards:()=>[]}));
vi.mock("./server/community-phase4-core",()=>({adminClient:()=>null}));

const uuid="4606c9c2-0ab3-4c27-99bc-08284dff7307";
const community={resource_key:"community:"+uuid,resource_kind:"asset",hypes:6,entry:{
 id:uuid,title:"Community sail",description:"Public ship",category:"3D",tags:["mesh"],author:null,
 audit_status:"",source_url:null,review_count:0,positive_reviews:0,negative_reviews:0,efficacy:0,
}};
const native={resource_key:"catalog:skill:native",resource_kind:"skill",hypes:5};
const boat={resource_key:"catalog:asset:boat",resource_kind:"asset",hypes:3};
const dbFor=(...rows:unknown[])=>({rpc:vi.fn().mockResolvedValue({data:rows,error:null})}) as unknown as DB;

afterEach(()=>{vi.unstubAllGlobals();});
describe("public hype snapshot",()=>{
 it("merges real native and released community reactions using canonical detail links",async()=>{
  const db=dbFor(community,native,boat,{...native,resource_key:"catalog:skill:deleted",hypes:9},
   {...native,resource_key:"catalog:skill:unreleased",hypes:9});
  const result=await loadReferenceHype(db,["asset","skill","plugin"]);
  expect(db.rpc).toHaveBeenCalledTimes(1);
  expect(result.plugins).toEqual([]);
  expect(result.all?.map(x=>[x.href,x.referenceKind,x.metrics?.hypes])).toEqual([
   ["/catalogo/comunidade/"+uuid+"?namespace=v3.5","assets",6],
   ["/catalogo/skill/native","skills",5],
   ["/catalogo/assets/3d/boat","assets",3],
  ]);
 });
 it("removes the canceled vote result after the public count reaches zero",async()=>{
  expect((await loadReferenceHype(dbFor({...native,hypes:0}),["skill"])).skills).toEqual([]);
 });
 it("keeps actual counts while filtering on a search term",async()=>{
  const {all}=await loadReferenceHype(dbFor(community,native,boat),["asset","skill"],"canvas");
  expect(all?.map(x=>x.metrics?.hypes)).toEqual([5]);
 });
 it("bounds an unmatched search to six shortlist windows",async()=>{
  const db=dbFor(...Array.from({length:12},(_,i)=>({...native,resource_key:"catalog:skill:retired-"+i})));
  const result=await loadReferenceHype(db,["skill"],"no such search");
  expect(result.skills).toEqual([]);
  expect(db.rpc).toHaveBeenCalledTimes(6);
  expect(db.rpc).toHaveBeenLastCalledWith("read_catalog_hype",{p_kinds:["skill"],p_offset:60,p_limit:12});
 });
 it("forwards client abort signals without swallowing the cancellation",async()=>{
  const abort=new AbortController();
  vi.stubGlobal("fetch",vi.fn(async(_url:string,init:RequestInit)=>{
   expect(init.signal).toBe(abort.signal);
   throw abort.signal.reason;
  }));
  abort.abort();
  await expect(getReferenceHype("all",abort.signal,"")).rejects.toMatchObject({name:"AbortError"});
 });
});

