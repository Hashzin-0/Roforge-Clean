import {describe,expect,it,vi} from "vitest";
import type {SupabaseClient} from "@supabase/supabase-js";
import {readAdminArea,readTrainingRuns} from "./admin-panel-data";

function dbWithTrainingData(data:unknown[]){
 const limit=vi.fn().mockResolvedValue({data,error:null});
 const order=vi.fn(()=>({limit}));
 const select=vi.fn(()=>({order}));
 const from=vi.fn(()=>({select}));
 return {db:{from} as unknown as SupabaseClient,from,select,order,limit};
}

describe("pré-carregamento autenticado do admin",()=>{
 it("não consulta tabelas sem o cargo da aba",async()=>{
  const {db,from}=dbWithTrainingData([{id:"privado"}]);
  expect(await readAdminArea(db,"reviewer","logs")).toBeNull();
  expect(await readTrainingRuns(db,"moderator")).toBeNull();
  expect(from).not.toHaveBeenCalled();
 });
 it("busca só os registros da aba ativa, com limite mantido",async()=>{
  const {db,from,limit}=dbWithTrainingData([{id:"publicacao"}]);
  expect(await readAdminArea(db,"reviewer","submissions")).toEqual({results:[{id:"publicacao"}]});
  expect(from.mock.calls).toEqual([["community_submissions"]]);
  expect(limit).toHaveBeenCalledWith(100);
 });
 it("carrega execuções do treino separadamente e aplica o limite anterior",async()=>{
  const {db,from,limit}=dbWithTrainingData([{id:"execucao"}]);
  expect(await readTrainingRuns(db,"admin")).toEqual([{id:"execucao"}]);
  expect(from.mock.calls).toEqual([["training_runs"]]);
  expect(limit).toHaveBeenCalledWith(30);
 });
});
