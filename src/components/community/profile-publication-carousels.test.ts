import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import {groupProfilePublications,ProfilePublicationCarousels,type ProfilePublication} from "./profile-publication-carousels";

function publication(kind:string,id:string):ProfilePublication{
 return {id,kind,slug:id,title:id,description:"Descrição",href:"/catalogo/"+kind+"/"+id,status:"approved",created_at:null};
}
describe("Carrosséis de publicações do perfil",()=>{
 it("agrupa por tipo, preserva a ordem dos itens e inclui categorias desconhecidas",()=>{
  const groups=groupProfilePublications([publication("agent","a"),publication("skill","s1"),publication("skill","s2"),publication("custom","c")]);
  expect(groups.map(x=>x.kind)).toEqual(["skill","agent","custom"]);
  expect(groups[0].items.map(x=>x.id)).toEqual(["s1","s2"]);
  expect(groupProfilePublications([])).toEqual([]);
 });
 it("renderiza uma seção acessível por tipo com links e controles",()=>{
  const html=renderToStaticMarkup(createElement(ProfilePublicationCarousels,{publications:[publication("skill","s1"),publication("agent","a")]}));
  expect(html).toContain('aria-label="Skills"');
  expect(html).toContain('aria-label="Agentes"');
  expect(html).toContain("/catalogo/skill/s1");
  expect(html).toContain("resource-carousel-track");
  expect(html).toContain("Avançar itens de Skills");
 });
});
