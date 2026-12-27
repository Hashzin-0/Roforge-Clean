import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import {existsSync} from "node:fs";
import {FilterCarousel} from "./filter-carousel";
import {ResourceCarousel} from "./resource-carousel";
import {CatalogInfoPanel} from "./catalog-info-panel";
import {SkillDownloadActions} from "./skill-download-actions";

describe("Navegação orgânica do catálogo",()=>{
 it("mostra recursos reais em carrossel em vez de links genéricos",()=>{
  const html=renderToStaticMarkup(createElement(ResourceCarousel,{
   title:"Skills",viewAllHref:"/catalogo?tab=skill",
   items:[{href:"/catalogo/skill/roblox-ui",title:"Engenharia Roblox UI",description:"Componentes nativos",category:"Roblox"}]
  }));
  expect(html).toContain("Engenharia Roblox UI");
  expect(html).toContain("/catalogo/skill/roblox-ui");
  expect(html).toContain("resource-carousel-track");
  expect(html).toContain("aria-label=\"Skills\"");
 });
 it("exibe filtros acessíveis com seleção e contagem",()=>{
  const html=renderToStaticMarkup(createElement(FilterCarousel,{
   title:"Categorias",value:"ui",onChange:()=>{},
   options:[{id:"all",label:"Todas",count:17},{id:"ui",label:"UI/UX",count:6}]
  }));
  expect(html).toContain("UI/UX");
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain("filter-carousel-track");
 });
 it("apresenta metadados em Bento sem card externo ou popup",()=>{
  const html=renderToStaticMarkup(createElement(CatalogInfoPanel,{
   entries:[{label:"Autor",value:"Luks"},{label:"Origem",value:"Parceiro"}]
  }));
  expect(html).toContain("<dl");
  expect(html).toContain("Luks");
  expect(html).not.toContain("<details");
 });
 it("separa o download do seletor de formato",()=>{
  const html=renderToStaticMarkup(createElement(SkillDownloadActions,{
   kind:"skill",slug:"teste",markdownUrl:"/arquivo.md",hasCompletePackage:true
  }));
  expect(html).toContain("mudar para .MD");
  expect(html).toContain("Baixar");
  expect(html).toContain(".ZIP");
  expect(html.match(/<a /g)).toHaveLength(1);
  expect(html).toContain("/api/v3/catalog/skill/teste/archive");
 });
 it("rotas pessoais e de modos foram efetivamente migradas",()=>{
  expect(existsSync("src/app/engines/page.tsx")).toBe(true);
  expect(existsSync("src/app/perfil/page.tsx")).toBe(true);
  expect(existsSync("src/app/engine/modos/page.tsx")).toBe(false);
  for(const path of ["src/app/editor/page.tsx","src/app/editor/modos/page.tsx","src/app/perfil/conta/page.tsx","src/app/engine/page.tsx","src/app/desejos/page.tsx","src/app/seguranca/page.tsx","src/app/configuracoes/privacidade/page.tsx"])
   expect(existsSync(path)).toBe(false);
 });
});
