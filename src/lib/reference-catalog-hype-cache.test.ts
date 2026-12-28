import {describe,expect,it,vi} from "vitest";
import {getInitialReferenceHype,getReferenceHypeServer} from "./reference-catalog-hype-server";
import {revalidateTag} from "next/cache";

const {db,cache}=vi.hoisted(()=>({
 db:{rpc:vi.fn(async()=>({data:[],error:null}))},
 cache:new Map<string,{tags:string[];result:Promise<unknown>}>(),
}));
vi.mock("next/cache",()=>({
 unstable_cache:(load:()=>Promise<unknown>,keys:string[],options:{tags:string[]})=>()=>{
  const key=keys.join(":");
  if(!cache.has(key))cache.set(key,{tags:options.tags,result:load()});
  return cache.get(key)!.result;
 },
 revalidateTag:(tag:string)=>{for(const [key,value] of cache)if(value.tags.includes(tag))cache.delete(key);},
}));
vi.mock("./server/community-phase4-core",()=>({adminClient:()=>db}));
vi.mock("./catalog",()=>({getCatalogIndex:async()=>[]}));
vi.mock("./directives",()=>({getDirectiveIndex:async()=>[]}));
vi.mock("./jailbreaks",()=>({getJailbreakIndex:()=>[]}));
vi.mock("./resource-catalog",()=>({getAssetEntry:async()=>null,getVaultIndex:async()=>[]}));
vi.mock("./studio-plugin-catalog",()=>({getStudioPluginCards:()=>[]}));

describe("bounded Hype cache",()=>{
 it("batches cold categories, answers warm requests and only re-reads the changed kind",async()=>{
  const snapshot=await getInitialReferenceHype();
  expect(snapshot.all).toEqual([]);
  expect(db.rpc).toHaveBeenCalledTimes(1);
  const [[,cold]]=db.rpc.mock.calls as unknown as [string,{p_kinds:string[]}][]; // fixture receives real RPC arguments
  expect(cold.p_kinds).toHaveLength(9);
  await getReferenceHypeServer("skills");
  await getReferenceHypeServer("all");
  expect(db.rpc).toHaveBeenCalledTimes(1);
  revalidateTag("catalogo:hype:asset");
  await getReferenceHypeServer("all");
  expect(db.rpc).toHaveBeenCalledTimes(2);
  expect(db.rpc).toHaveBeenLastCalledWith("read_catalog_hype",{p_kinds:["asset"],p_offset:0,p_limit:12});
  await getReferenceHypeServer("plugins","literal");
  expect(db.rpc).toHaveBeenCalledTimes(3);
  expect(db.rpc).toHaveBeenLastCalledWith("read_catalog_hype",{p_kinds:["plugin"],p_offset:0,p_limit:12});
 });
});
