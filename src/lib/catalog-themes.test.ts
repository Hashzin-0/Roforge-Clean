import {describe,expect,it} from "vitest";
import {catalogThemeForId,resolveCatalogTheme} from "./catalog-themes";

describe("canonical catalog publication themes",()=>{
 it("ignores an incorrect publisher category",()=>{
  expect(resolveCatalogTheme({kind:"skill",title:"Otimização por culling",category:"UI/UX"})).toEqual({id:"performance",title:"Performance e testes"});
 });
 it("normalizes near-duplicates to the same existing ID",()=>{
  for(const category of ["UI / UX","UX/UI","user interface","UI e UX","UI-UX"])
   expect(resolveCatalogTheme({kind:"agent",title:"UI e UX do Roblox",category}).id).toBe("ui-ux");
 });
 it("does not create a theme from a free-text category or keyword-stuffed tags",()=>{
  expect(resolveCatalogTheme({kind:"plugin",title:"Ferramenta geral",category:"Novíssimas ferramentas ++",tags:Array(12).fill("performance")}).id).toBe("other");
  expect(resolveCatalogTheme({kind:"mcp",title:"Servidor geral",category:"Animação"}).id).toBe("other");
 });
 it("uses matching descriptions and tags without relying on a category",()=>{
  expect(resolveCatalogTheme({kind:"api",title:"Bridge Studio",description:"Integração para efeitos visuais e partículas",tags:["VFX"]}).id).toBe("vfx");
 });
 it("chooses between corroborated themes without broadening the taxonomy",()=>{
  expect(resolveCatalogTheme({kind:"skill",title:"UI design Roblox",category:"User interface"}).id).toBe("ui-ux");
  expect(resolveCatalogTheme({kind:"skill",title:"UI design Roblox",category:"curvas aleatórias"}).id).toBe("design");
 });
 it("keeps asset shelves and the legacy format separate",()=>{
  expect(resolveCatalogTheme({kind:"asset",title:"Castelo 3D low-poly",category:"Modelos 3D",tags:["low poly"]}).id).toBe("low-poly");
  expect(resolveCatalogTheme({kind:"assets",title:"Castelo medieval",categories:["3d"]}).id).toBe("3d");
  expect(catalogThemeForId("asset","animations")?.title).toBe("Animações");
  expect(catalogThemeForId("skill","animations")).toBeNull();
  expect(catalogThemeForId("asset","temas-do-usuario")).toBeNull();
 });
});

