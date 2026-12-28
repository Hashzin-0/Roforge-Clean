import type {CatalogShelfKind} from "./catalog-shelf-pagination";

export type CatalogTab=CatalogShelfKind|"plugins"|"all";
export const catalogTabSlugs={
 all:"todos",
 skills:"skill",
 agents:"agent",
 mcps:"mcp",
 apis:"api",
 directives:"diretriz",
 vaults:"vault",
 assets:"assets",
 jailbreaks:"jailbreak",
 plugins:"plugin"
} as const satisfies Record<CatalogTab,string>;

export function readCatalogTab(value:string|readonly string[]|null|undefined):CatalogTab{
 if(typeof value!=="string"||!value)return "all";
 return (Object.keys(catalogTabSlugs) as CatalogTab[])
  .find(tab=>catalogTabSlugs[tab]===value||tab===value)??"all";
}

export function catalogTabHref(tab:CatalogTab,search=""):string{
 const params=new URLSearchParams(search);
 const slug=catalogTabSlugs[tab];
 if(slug)params.set("tab",slug);else params.delete("tab");
 const query=params.toString();
 return query?"/catalogo?"+query:"/catalogo";
}
