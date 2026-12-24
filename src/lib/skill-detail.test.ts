import {describe,expect,it} from "vitest";
import {firstCodeExample,relatedSkills} from "./skill-detail";
import type {CatalogItem} from "./catalog";

function skill(slug:string,category="Blender",author="Luks"):CatalogItem{
 return {slug,title:slug,description:"",category,author,origin:"partner",kind:"skill",tags:[],sourceLabel:"Fonte"};
}
describe("Skill detail",()=>{
 it("recommends only other Skills in the same category, prioritizing the author",()=>{
  const current=skill("current");
  const result=relatedSkills(current,[current,skill("z"),skill("a","Blender","Outro"),skill("other","UI"),{...skill("agent"),kind:"agent"}]);
  expect(result.map(entry=>entry.href)).toEqual(["/catalogo/skill/z","/catalogo/skill/a"]);
 });
 it("bounds recommendations and omits the current item",()=>{
  const current=skill("current");
  expect(relatedSkills(current,[current,...Array.from({length:20},(_,i)=>skill("skill-"+i))])).toHaveLength(12);
 });
 it("previews only real closed fenced examples and never fabricates a snippet",()=>{
  const fence=String.fromCharCode(96).repeat(3);
  expect(firstCodeExample("Descrição")).toBeUndefined();
  expect(firstCodeExample(fence+"lua\nprint(1)")).toBeUndefined();
  expect(firstCodeExample(fence+"lua\nprint(1)\n"+fence)).toEqual({language:"lua",code:"print(1)"});
 });
});
