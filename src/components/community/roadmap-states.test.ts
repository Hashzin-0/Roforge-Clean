import {describe,expect,it} from "vitest";
import {groupRoadmapStatuses} from "./roadmap-states";

describe("colunas do roadmap",()=>{
 it("não cria slides para estados vazios",()=>{
  expect(groupRoadmapStatuses([])).toEqual([]);
  expect(groupRoadmapStatuses([{status:"completed"}]).map(x=>x.status)).toEqual(["completed"]);
 });
 it("mantém a ordem dos estados e os itens de cada grupo",()=>{
  const later={status:"completed",id:"fim"},first={status:"planned",id:"a"},second={status:"planned",id:"b"};
  expect(groupRoadmapStatuses([later,first,second])).toEqual([
   {status:"planned",label:"Planejado",entries:[first,second]},
   {status:"completed",label:"Concluído",entries:[later]},
  ]);
 });
});
