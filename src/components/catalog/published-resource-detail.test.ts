import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import {PublishedResourceDetail} from "./published-resource-detail";

describe("Published resource detail",()=>{
 it("keeps the published asset shell and order on different resource types",()=>{
  for(const area of ["assets","skill","agent","mcp","plugin"] as const){
   const html=renderToStaticMarkup(createElement(PublishedResourceDetail,{
    area,back:{href:"/catalogo",label:"Voltar",category:"2D"},eyebrow:"RECURSO / EXTERNAL",
    title:"Recurso",description:"Descrição",info:[{label:"Autor",value:"Autor da publicação"}]
   },createElement("section",{className:"resource-section"},"Pré-visualização")));
   const parts=["class=\"site-shell\"","class=\"detail-back\"","class=\"catalog-nav\"","class=\"site-hero site-hero--detail\"","class=\"catalog-info-panel\"","class=\"resource-section\""];
   const positions=parts.map(x=>html.indexOf(x));expect(positions.every(i=>i>=0)).toBe(true);
   expect(positions).toEqual([...positions].sort((a,b)=>a-b));
   expect(html).not.toContain("skill-detail-hero");
  }
 });
});
