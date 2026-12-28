import {existsSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {catalogTabHref,catalogTabSlugs,readCatalogTab,type CatalogTab} from "./catalog-tabs";

describe("catalog category URLs",()=>{
 it("round-trips all categories, including the public tab=api URL",()=>{
  for(const tab of Object.keys(catalogTabSlugs) as CatalogTab[]){
   const url=new URL(catalogTabHref(tab),"https://roforge.example");
   expect(url.pathname).toBe("/catalogo");
   expect(readCatalogTab(url.searchParams.get("tab"))).toBe(tab);
  }
  expect(catalogTabHref("apis")).toBe("/catalogo?tab=api");
  expect(catalogTabHref("all")).toBe("/catalogo?tab=todos");
 });
 it("preserves unrelated parameters, validates the tab, and keeps Todos as an explicit tab",()=>{
  expect(catalogTabHref("plugins","tab=api&roblox=connected")).toBe("/catalogo?tab=plugin&roblox=connected");
  expect(catalogTabHref("all","tab=api&roblox=connected")).toBe("/catalogo?tab=todos&roblox=connected");
  for(const value of [null,"invalid","__proto__",["api","skill"]])expect(readCatalogTab(value)).toBe("all");
 });
 it("does not leave pages or route handlers under the old categories",()=>{
  for(const slug of [...Object.values(catalogTabSlugs).filter(Boolean),"assets/[category]"]){
   for(const file of ["page.tsx","route.ts"])expect(existsSync(`src/app/catalogo/${slug}/${file}`)).toBe(false);
  }
  for(const path of ["api/[slug]","api/roforge","assets/[category]/[slug]","skill/[slug]","vault/[slug]/arquivo/[...path]"]){
   expect(existsSync(`src/app/catalogo/${path}/page.tsx`)).toBe(true);
  }
 });
});
