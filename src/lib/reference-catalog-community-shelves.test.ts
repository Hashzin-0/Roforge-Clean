import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {getCommunityThemeShelves} from "./reference-catalog-community-shelves";
const {rpc}=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock("@supabase/supabase-js",()=>({createClient:()=>({rpc})}));
vi.mock("next/cache",()=>({unstable_cache:(load:unknown)=>load}));
beforeEach(()=>{vi.stubEnv("SUPABASE_SECRET_KEY","fixture");vi.clearAllMocks();});
afterEach(()=>vi.unstubAllEnvs());
describe("community rails on tab preparation",()=>{
 it("distinguishes a legitimate empty community from upstream failure in strict navigation",async()=>{
  rpc.mockResolvedValueOnce({data:[],error:null});
  await expect(getCommunityThemeShelves("skills",{strict:true})).resolves.toEqual([]);
  rpc.mockResolvedValueOnce({error:{code:"fixture-failure"}});
  await expect(getCommunityThemeShelves("skills",{strict:true})).rejects.toThrow("Carrosséis da comunidade indisponíveis.");
 });
 it("preserves the existing non-strict fallback for ordinary rendering",async()=>{
  rpc.mockResolvedValueOnce({error:{code:"fixture-failure"}});
  await expect(getCommunityThemeShelves("skills")).resolves.toEqual([]);
 });
});
