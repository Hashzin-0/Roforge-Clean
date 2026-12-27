import {describe,expect,it} from "vitest";
import {createElement as h} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {PublishedResourceDetail} from "./published-resource-detail";

describe("catalog detail scene",()=>{
 it("renders shared navigation, provenance and resource actions",()=>{
  const html=renderToStaticMarkup(h(PublishedResourceDetail,{
   area:"skill",back:{href:"/catalogo?tab=skill",label:"Voltar às Skills",category:"UI"},
   eyebrow:"Skill",title:"Interface",description:"Descrição",origin:"own",
   info:[{label:"Autor",value:"Kardec"},{label:"Licença",value:"MIT"}],
   tags:h("span",null,"UI"),download:h("a",{href:"/file"},"Baixar"),
   actions:h("button",null,"Favoritar"),children:h("p",null,"Conteúdo")
  }));
  expect(html).toContain("skill-detail-page");
  expect(html).toContain('href="/catalogo?tab=skill"');
  expect(html).toContain('aria-label="Origem: Própria"');
  expect(html).toContain("skill-hero-backdrop");
  expect(html).toContain("Kardec");
  expect(html).toContain('href="/file"');
  expect(html).toContain("Favoritar");
  expect(html).toContain("MIT");
  expect(html).toContain("Conteúdo");
 });
 it("uses the same scene for every catalog area",()=>{
  for(const area of ["skill","agent","mcp","plugin","assets","api","directive","vault","jailbreak"] as const){
   const html=renderToStaticMarkup(h(PublishedResourceDetail,{
    area,back:{href:"/catalogo",label:"Voltar",category:"Catálogo"},
    eyebrow:area,title:"Recurso",description:"Descrição",info:[]
   }));
   expect(html).toContain('data-detail-kind="'+area+'"');
   expect(html).toContain("skill-detail-hero");
   expect(html).toContain("skill-return");
  }
 });
 it("does not invent an origin for resources without one",()=>{
  const html=renderToStaticMarkup(h(PublishedResourceDetail,{
   area:"vault",back:{href:"/catalogo?tab=vault",label:"Voltar",category:"Vault"},
   eyebrow:"Vault",title:"Biblioteca",description:"Descrição",info:[]
  }));
  expect(html).not.toContain('aria-label="Origem:');
 });
});
