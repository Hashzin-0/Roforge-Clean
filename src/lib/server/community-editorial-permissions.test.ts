import {beforeEach,describe,expect,it,vi} from "vitest";
import {NextRequest} from "next/server";
import {handleCommunityShowcase} from "./community-showcase-api";
import {handleCommunityFaq} from "./community-faq-api";

const setup=vi.hoisted(()=>{
 const key="catalog:asset:kit-demo";
 const resource={key,kind:"asset",owner_id:null};
 const state={actor:null as {id:string}|null,allowed:false};
 const stages={
  select:vi.fn(),eq:vi.fn(),order:vi.fn(),limit:vi.fn(async()=>({data:[],error:null,count:0}))
 };
 stages.select.mockReturnValue(stages);stages.eq.mockReturnValue(stages);stages.order.mockReturnValue(stages);
 const from=vi.fn(()=>stages);
 const audit=vi.fn();
 const requireOwnedResource=vi.fn(async()=>state.actor&&state.allowed?resource:null);
 return {key,resource,state,from,stages,audit,requireOwnedResource};
});

vi.mock("@/lib/community/resource-keys",async(importOriginal)=>{
 const actual=await importOriginal<typeof import("@/lib/community/resource-keys")>();
 return {...actual,resolveResource:vi.fn(async()=>setup.resource)};
});
vi.mock("@/lib/server/community-phase4-core",async(importOriginal)=>{
 const actual=await importOriginal<typeof import("@/lib/server/community-phase4-core")>();
 return {...actual,adminClient:()=>({from:setup.from}),actorFrom:async()=>setup.state.actor,
  guard:()=>null,canManageResource:async()=>Boolean(setup.state.actor&&setup.state.allowed),requireOwnedResource:setup.requireOwnedResource};
});
vi.mock("@/lib/capabilities/antivirus",()=>({auditCapabilityWithAntivirus:setup.audit}));

const url="https://example.test/api/v3.5/community";
describe("public editorial panels and management capability",()=>{
 beforeEach(()=>{vi.clearAllMocks();setup.state.actor=null;setup.state.allowed=false});
 it("keeps public FAQ and showcase readable without exposing a management capability",async()=>{
  const faq=await handleCommunityFaq(new NextRequest(url+"/faq"),"v3.5",["faq",setup.key]);
  expect(faq?.status).toBe(200);
  expect(await faq?.json()).toMatchObject({results:[],can_manage:false});
  const gallery=await handleCommunityShowcase(new NextRequest(url+"/showcases?resource_key="+setup.key),"v3.5",["showcases"]);
  expect(gallery?.status).toBe(200);
  expect(await gallery?.json()).toMatchObject({results:[],can_manage:false});
 });
 it("lets the authoritative resolver grant a delegated manager access to both forms",async()=>{
  setup.state.actor={id:"delegate"};
  setup.state.allowed=true;
  const faq=await handleCommunityFaq(new NextRequest(url+"/faq"),"v3.5",["faq",setup.key]);
  const gallery=await handleCommunityShowcase(new NextRequest(url+"/showcases?resource_key="+setup.key),"v3.5",["showcases"]);
  expect(await faq?.json()).toMatchObject({can_manage:true});
  expect(await gallery?.json()).toMatchObject({can_manage:true});
 });
 it("rejects authenticated viewers before showcase audit or database use",async()=>{
  setup.state.actor={id:"viewer"};
  const req=new NextRequest(url+"/showcases",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
   primary_resource_key:setup.key,resource_keys:[setup.key],title:"Projeto feito",description:"Um projeto pronto para mostrar.",media:[{name:"imagem.png",mediaType:"image/png",content:"A".repeat(32)}]
  })});
  const response=await handleCommunityShowcase(req,"v3.5",["showcases"]);
  expect(response?.status).toBe(403);
  expect(await response?.json()).toEqual({error:"OWNER_REQUIRED"});
  expect(setup.audit).not.toHaveBeenCalled();
  expect(setup.from).not.toHaveBeenCalled();
 });
});
