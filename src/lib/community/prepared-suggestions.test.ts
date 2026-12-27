import type {SupabaseClient} from "@supabase/supabase-js";
import {describe,expect,it,vi} from "vitest";
import {readPreparedCommunitySuggestions} from "./prepared-suggestions";

const SOURCE="00000000-0000-4000-8000-000000000001";
const TARGET="00000000-0000-4000-8000-000000000002";
const OWNER="00000000-0000-4000-8000-000000000003";

describe("prepared community suggestions",()=>{
 it("reads only the ranked RPC for community keys and preserves its shape/order",async()=>{
  const row={id:TARGET,owner_id:OWNER,kind:"asset",title:"Asset",description:"Description",category:"Category",
   tags:["UI","match"],version:"1",source_url:null,shared_tags:["match"]};
  const rpc=vi.fn().mockResolvedValue({data:[row],error:null});
  const result=await readPreparedCommunitySuggestions({rpc} as unknown as SupabaseClient,"community:"+SOURCE);
  expect(rpc).toHaveBeenCalledExactlyOnceWith("catalog_related_community_suggestions",{p_source_id:SOURCE});
  expect(result).toEqual([{
   owner_id:OWNER,kind:"asset",title:"Asset",description:"Description",category:"Category",
   tags:["UI","match"],version:"1",source_url:null,shared_tags:["match"],
   key:"community:"+TARGET,url:"/catalogo/comunidade/"+TARGET+"?namespace=v3.5",reason:"Tags em comum: match",
  }]);
 });

 it("never calls the database for native or invalid keys",async()=>{
  const rpc=vi.fn();
  const db={rpc} as unknown as SupabaseClient;
  await expect(readPreparedCommunitySuggestions(db,"catalog:skill:example")).resolves.toEqual([]);
  await expect(readPreparedCommunitySuggestions(db,"community:bad-id")).resolves.toEqual([]);
  expect(rpc).not.toHaveBeenCalled();
 });
 
 it("does not recompute or leak anything if the migration or rows are missing",async()=>{
  const rpc=vi.fn().mockResolvedValueOnce({data:null,error:{code:"PGRST202"}})
   .mockResolvedValueOnce({data:[{id:TARGET}],error:null});
  const db={rpc} as unknown as SupabaseClient;
  await expect(readPreparedCommunitySuggestions(db,"community:"+SOURCE)).resolves.toEqual([]);
  await expect(readPreparedCommunitySuggestions(db,"community:"+SOURCE)).resolves.toEqual([]);
  expect(rpc).toHaveBeenCalledTimes(2);
 });
});
