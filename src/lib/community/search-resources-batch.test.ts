import {expect,it,vi} from "vitest";
const a=vi.hoisted(()=>({
 assets:vi.fn(async()=>new Map([
  ["a",{slug:"a",title:"Wood accent",description:"texture",categories:["materials"],tags:["wood"]}],
  ["b",{slug:"b",title:"Metal material",description:"mesh",categories:["3d"],tags:["metal"]}],
 ])),
 skills:vi.fn(async()=>[{slug:"woodcraft",kind:"skill",title:"Wood craft",description:"model",category:"modeling",tags:["wood"]}]),
}));
vi.mock("@/lib/catalog",()=>({getCatalogIndex:a.skills}));
vi.mock("@/lib/resource-catalog",()=>({getAssetGroupingRecords:a.assets,getVaultIndex:async()=>[]}));
vi.mock("@/lib/directives",()=>({getDirectiveIndex:async()=>[]}));
vi.mock("@/lib/jailbreaks",()=>({getJailbreakIndex:async()=>[]}));

import {searchResourcesBatch} from "./resource-keys";
import type {SupabaseClient} from "@supabase/supabase-js";

it("resolve janelas limitadas de várias buscas sem copiar o índice para cada consulta",async()=>{
 const calls:string[]=[];
 const scope={select:()=>scope,eq:()=>scope,ilike:(_name:string,q:string)=>{
  calls.push(q);return {limit:async()=>({data:[]})};
 }};
 const db={from:()=>scope} as unknown as SupabaseClient;
 const result=await searchResourcesBatch(db,["wood","metal","w"],2);
 expect(result.map(rows=>rows.map(row=>row.key))).toEqual([
  ["catalog:skill:woodcraft","catalog:asset:a"],["catalog:asset:b"],[],
 ]);
 expect(a.assets).toHaveBeenCalledOnce();
 expect(a.skills).toHaveBeenCalledOnce();
 expect(calls).toEqual(["%wood%","%metal%"]);
});
