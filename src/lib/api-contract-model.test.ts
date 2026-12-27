import {describe,expect,it} from "vitest";
import {apiRouteVersion,makeApiContract} from "./api-contract-model";

describe("endpoint contract view",()=>{
 it("reads required fields and response shapes without inventing an example",()=>{
  const json=(schema:unknown)=>({content:{"application/json":{schema}}});
  const body=json({type:"object",required:["accepted"],properties:{accepted:{type:"boolean",const:true}}});
  const root={components:{requestBodies:{Consent:body}},security:[{BearerAuth:[]}],
   paths:{"/privacy/consent":{post:{requestBody:{$ref:"#/components/requestBodies/Consent"},
    responses:{"200":{description:"Aceito",...json({type:"object",properties:{version:{type:"string"}}})}}}}}};
  const c=makeApiContract(root,"/privacy/consent","POST","/api/v1/privacy/consent","v1");
  expect(c?.auth).toBe("required");
  expect(c?.request?.example).toBeUndefined();
  expect(c?.request?.fields).toEqual([{name:"accepted",type:"true",required:true,description:""}]);
  expect(c?.responses[0].fields[0]).toMatchObject({name:"version",type:"string"});
 });
 it("uses operation overrides and merges path parameter declarations",()=>{
  const parameter={name:"slug",in:"path",schema:{type:"string"},description:"Identificador"};
  const doc={security:[{Token:[]}],paths:{"/{slug}":{parameters:[parameter],get:{security:[],parameters:[{...parameter,description:"Recurso"}]}}}};
  expect(makeApiContract(doc,"/{slug}","GET","/api/v3/{slug}","v3")).toMatchObject({auth:"none",parameters:[{name:"slug",required:true,description:"Recurso"}]});
  expect(makeApiContract(doc,"/absent","GET","/api/v3/absent","v3")).toBeNull();
  expect(apiRouteVersion("https://roforge.vercel.app/api/v2.7/mesh")).toBe("v2.7");
 });
});
