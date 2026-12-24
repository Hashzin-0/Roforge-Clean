import {describe,it,expect} from "vitest";
import {ResourceKey,resourceUrl,rankRelated,type Resource} from "./resource-keys";
import {RelationCreate,CollectionCreate,RoadmapInput,FAQInput,ShowcaseCreate} from "./phase4-schema";
const resource=(key:string,tags:string[],kind="skill"):Resource=>({key,title:key,description:"Test item",tags,category:"Roblox UI",kind,owner_id:null,url:"/catalogo"});
describe("Phase 4 cross catalog contracts",()=>{
 it("accepts community and curated keys, rejects traversal",()=>{
  expect(ResourceKey.safeParse("catalog:skill:roblox-ui-design").success).toBe(true);
  expect(ResourceKey.safeParse("community:01234567-1234-4234-8234-0123456789ab").success).toBe(true);
  expect(ResourceKey.safeParse("catalog:skill:../secrets").success).toBe(false);
  expect(resourceUrl("catalog:vault:doom")).toBe("/catalogo/vault/doom");
 });
 it("validates library dependencies and rejects self links",()=>{
  const base={source_key:"catalog:skill:roblox-ui-design",target_key:"external:fusion",relation:"requires"};
  expect(RelationCreate.safeParse({...base,target_label:"Fusion",target_url:"https://elttob.uk"}).success).toBe(true);
  expect(RelationCreate.safeParse({...base,target_key:base.source_key}).success).toBe(false);
  expect(RelationCreate.safeParse({...base,target_url:"javascript:alert(1)"}).success).toBe(false);
 });
 it("ranks suggestions by documented tags, not claimed runtime compatibility",()=>{
  const a=resource("catalog:skill:alpha",["UI","Luau"]);
  const b=resource("catalog:agent:beta",["ui"],"agent");
  const c=resource("catalog:asset:gamma",["unrelated"],"asset");
  expect(rankRelated(a,[a,b,c]).map(x=>x.key)).toEqual([b.key]);
 });
 it("enforces visibility, roadmap progress, FAQ and media bounds",()=>{
  expect(CollectionCreate.safeParse({slug:"my-set",title:"Meus recursos",visibility:"private"}).success).toBe(true);
  expect(RoadmapInput.safeParse({resource_key:"catalog:skill:alpha",title:"Release",progress:101}).success).toBe(false);
  expect(FAQInput.safeParse({resource_key:"catalog:skill:alpha",question:"Como instalar?",answer:"Leia o manual."}).success).toBe(true);
  expect(ShowcaseCreate.safeParse({primary_resource_key:"catalog:skill:alpha",title:"Projeto",description:"Demonstração completa do recurso",resource_keys:["catalog:skill:alpha"],media:[]}).success).toBe(false);
 });
});
