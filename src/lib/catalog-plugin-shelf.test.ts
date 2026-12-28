import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {getCatalogPluginShelf} from "./catalog-plugin-shelf";
import {mergePluginShelfPage,nextPluginShelfQuery,pluginSeedQuery,pluginShelfFallback} from "./catalog-plugin-shelf-query";

const {rpc,from}=vi.hoisted(()=>({rpc:vi.fn(),from:vi.fn()}));
vi.mock("@supabase/supabase-js",()=>({createClient:()=>({rpc,from})}));
// Exercise invocation and projection; the Data Cache itself is Next.js.
vi.mock("next/cache",()=>({unstable_cache:(load:unknown)=>load}));
const id="10000000-0000-0000-0000-000000000000";
const row={id,title:"Remote",description:"Plugin description",category:"UI",availability:"soon",internal_file_manifest:"private",author:{
 username:"maker",display_name:"Maker",
}};
beforeEach(()=>{
 vi.stubEnv("SUPABASE_SECRET_KEY","local-fixture");
 vi.clearAllMocks();
 rpc.mockImplementation(()=>({abortSignal:async()=>({data:[{items:[row],total:148}],error:null})}));
});
afterEach(()=>vi.unstubAllEnvs());

describe("bounded reference plugin shelf",()=>{
 it("seeds only Todos and Plugins, promotes the preview without re-reading it",()=>{
  expect(pluginSeedQuery("skills")).toBeNull();
  expect(pluginSeedQuery("all")).toMatchObject({preview:true,offset:0});
  expect(pluginSeedQuery("plugins")).toMatchObject({preview:false,offset:0});
  const initial={page:{items:[],total:140,nextOffset:1},preview:true};
  expect(nextPluginShelfQuery("all","","recent",initial)).toBeNull();
  expect(nextPluginShelfQuery("plugins","","recent",initial)).toMatchObject({offset:1});
  expect(nextPluginShelfQuery("skills","find","recent")).toBeNull();
  expect(nextPluginShelfQuery("plugins","","recent",{...initial,page:{...initial.page,nextOffset:null}})).toBeNull();
 });
 it("renders Studio + a bounded preview, a stable count and the external offset",async()=>{
  const result=await getCatalogPluginShelf({query:"",offset:0,preview:true,order:"recent"});
  expect(rpc).toHaveBeenCalledWith("roforge_public_plugin_shelf",{p_query:"",p_offset:0,p_limit:1,p_order:"recent"});
  expect(result.total).toBe(149);
  expect(result.nextOffset).toBe(1);
  expect(result.items.map(x=>x.href)).toEqual(["/catalogo/plugin/roforge-studio","/catalogo/plugin/"+id]);
  expect(result.items[1]).toMatchObject({availability:"soon",authorUrl:"/perfil/maker"});
  expect(result.items[1]).not.toHaveProperty("internal_file_manifest");
 });
 it("searches the full approved set via a bounded query and omits nonmatching Studio",async()=>{
  const result=await getCatalogPluginShelf({query:" Remote ",offset:120,order:"az"});
  expect(rpc).toHaveBeenCalledWith("roforge_public_plugin_shelf",{p_query:"Remote",p_offset:120,p_limit:12,p_order:"az"});
  expect(result).toMatchObject({total:148,nextOffset:121});
  expect(result.items.map(x=>x.title)).toEqual(["Remote"]);
 });
 it("deduplicates a repeated resource across windows and replaces only its changed row",()=>{
  const previous=pluginShelfFallback("");
  const oldRow={href:"/p/first",title:"Old"};
  const previousPage={...previous,items:[...previous.items,oldRow]};
  const appended=mergePluginShelfPage(previousPage,{items:[{...oldRow,title:"New"},{href:"/p/second",title:"Second"}],total:3,nextOffset:null},1);
  expect(appended.items.map(x=>x.title)).toEqual(["Roforge Studio","New","Second"]);
  expect(appended.items[0]).toBe(previousPage.items[0]);
  expect(previousPage.items[1].title).toBe("Old");
 });
 it("falls back to an equally bounded approved slice on an outdated schema",async()=>{
  const missing={abortSignal:async()=>({error:{code:"PGRST202"}})};
  rpc.mockReturnValueOnce(missing);
  const range=vi.fn().mockReturnValue({abortSignal:async()=>({data:[],count:0,error:null})});
  const select=vi.fn().mockReturnThis(),eq=vi.fn().mockReturnThis(),order=vi.fn().mockReturnThis(),or=vi.fn().mockReturnThis();
  from.mockReturnValue({select,eq,order,or,range});
  expect((await getCatalogPluginShelf({query:"name (abc)*",offset:36,order:"recent"})).items).toEqual([]);
  expect(from).toHaveBeenCalledOnce();
  expect(eq.mock.calls).toEqual([["kind","plugin"],["status","approved"]]);
  expect(range).toHaveBeenCalledWith(36,47);
  expect(or).toHaveBeenCalledOnce();
 });
 it("does not fall back around an authorization error",async()=>{
  rpc.mockReturnValueOnce({abortSignal:async()=>({error:{code:"42501"}})});
  await expect(getCatalogPluginShelf({query:"",offset:0,order:"recent"})).rejects.toThrow("42501");
  expect(from).not.toHaveBeenCalled();
 });
});
