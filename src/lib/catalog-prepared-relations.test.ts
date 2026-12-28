import {describe,expect,it} from "vitest";
import {PREPARED_RELATIONS_LIMIT,preparedRelationBucket,prepareResourceRelations,selectPreparedRelations} from "./catalog-prepared-relations";
import type {Resource} from "./community/resource-keys";

const row=(kind:string,id:string,tags:string[],category="Interface"):Resource=>({
 key:"catalog:"+kind+":"+id,title:id,description:"Recurso "+id,kind,category,tags,url:"/catalogo/"+kind+"/"+id,owner_id:null,
});
const initial=[
 row("skill","fonte",["ui","rig"]),
 row("asset","modelo",[" UI ","RIG"],"Modelos"),
 row("agent","agente",["ui"]),
 row("mcp","mcp",["rig"]),
 row("vault","arquivo",["som"],"Áudio"),
];
const prepared=(data:Resource[],key:string,eligible?:(key:string)=>boolean)=>{
 const {index,buckets}=prepareResourceRelations(data);
 return selectPreparedRelations(index,buckets[preparedRelationBucket(key)],key,eligible);
};
describe("referências preparadas no catálogo",()=>{
 it("usa tags normalizadas, exclui o próprio item e conserva relações entre categorias",()=>{
  const result=prepared(initial,initial[0].key);
  expect(result.map(x=>x.key)).toEqual([initial[1].key,initial[2].key,initial[3].key]);
  expect(result[0].shared_tags).toEqual(["rig","ui"]);
  expect(prepared(initial,initial[4].key)).toEqual([]);
 });
 it("novo snapshot acumula itens compatíveis sem alterar o snapshot anterior",()=>{
  const added=row("api","novo",["ui","rig"]);
  expect(prepared(initial,initial[0].key).some(x=>x.key===added.key)).toBe(false);
  expect(prepared([...initial,added],initial[0].key)[0].key).toBe(added.key);
  expect(prepared([...initial,added].reverse(),initial[0].key)).toEqual(prepared([...initial,added],initial[0].key));
 });
 it("usa a fila já pronta e aplica exclusões sem ordenar ou recalcular",()=>{
  const data=[initial[0],...Array.from({length:40},(_,i)=>row("asset","r-"+i,["ui","rig"],"Modelos"))];
  const refs=prepared(data,data[0].key,key=>key!==data[1].key);
  expect(refs).toHaveLength(PREPARED_RELATIONS_LIMIT);
  expect(refs.some(x=>x.key===data[1].key)).toBe(false);
  expect(selectPreparedRelations(undefined,undefined,data[0].key)).toEqual([]);
 });
});
