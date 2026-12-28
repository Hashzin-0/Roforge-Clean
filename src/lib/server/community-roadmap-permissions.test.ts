import {describe,expect,it} from "vitest";
import {canManageResource,type DB,type User} from "./community-phase4-core";
import type {Resource} from "../community/resource-keys";

const catalog:Resource={key:"catalog:asset:test-model",title:"Modelo",description:"Descrição",kind:"asset",tags:[],category:"3d",url:"/test-model",owner_id:null,author:"Autora"};
const community:Resource={...catalog,key:"community:test",owner_id:"dono"};
const viewer=(id:string,role=""):User=>({id,app_metadata:{roforge_role:role}});
function db(staff?:string,managerId?:string){
 return {from:(table:string)=>({select:()=>({eq:()=>({maybeSingle:async()=>({
  data:table==="team_members"?{role:staff}:{manager_id:managerId},
 })})})})} as unknown as DB;
}
describe("permissão de publicação no roadmap",()=>{
 it("nega visitante, outra pessoa logada e membro sem papel de gestão",async()=>{
  expect(await canManageResource(db("owner"),null,catalog)).toBe(false);
  expect(await canManageResource(db("viewer"),viewer("outra"),catalog)).toBe(false);
  expect(await canManageResource(db("owner"),viewer("outra"),community)).toBe(false);
 });
 it("autoriza proprietário do recurso, administrador ou gestor atribuído do catálogo",async()=>{
  expect(await canManageResource(db(),viewer("dono"),community)).toBe(true);
  expect(await canManageResource(db(),viewer("admin","admin"),catalog)).toBe(true);
  expect(await canManageResource(db("admin"),viewer("equipe"),catalog)).toBe(true);
  expect(await canManageResource(db(undefined,"gestor"),viewer("gestor"),catalog)).toBe(true);
  expect(await canManageResource(db(undefined,"gestor"),viewer("outra"),catalog)).toBe(false);
 });
});
