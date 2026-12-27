import {catalogTabHref} from "@/lib/catalog-tabs";
import {shelfAssetPreview} from "./catalog-shelf-projection";
import {catalogCarousels,type GroupedShelfKind} from "./catalog-carousel-groups";
import {getCatalogIndex,type CatalogItem} from "./catalog";
import {getDirectiveIndex} from "./directives";
import {getJailbreakIndex} from "./jailbreaks";
import {getAssetIndex,getAssetIndexPage,getVaultIndex} from "./resource-catalog";
import {CATALOG_SHELF_PAGE_SIZE,sliceCatalogShelf,type CatalogShelfKind} from "./catalog-shelf-pagination";

export const catalogShelfInfo:Record<CatalogShelfKind,{title:string;description:string;href:string}> = {
  skills:{title:"Skills",description:"Fluxos de desenvolvimento e engenharia Roblox.",href:catalogTabHref("skills")},
  agents:{title:"Agents",description:"Agentes especializados para diferentes trabalhos.",href:catalogTabHref("agents")},
  mcps:{title:"MCPs",description:"Ferramentas integradas pelo Model Context Protocol.",href:catalogTabHref("mcps")},
  apis:{title:"APIs",description:"Contratos e referências para integrações.",href:catalogTabHref("apis")},
  directives:{title:"Diretrizes",description:"Instruções gerais e de projetos.",href:catalogTabHref("directives")},
  vaults:{title:"Vaults",description:"Acervos de conhecimento e arquivos com procedência.",href:catalogTabHref("vaults")},
  assets:{title:"Assets",description:"Recursos 2D, 3D e mídia para experiências Roblox.",href:catalogTabHref("assets")},
  jailbreaks:{title:"Jailbreaks",description:"Pesquisa sobre ameaças, testes e defesas.",href:catalogTabHref("jailbreaks")}
};

function catalogItemPreview(x:CatalogItem){
  const detailPath="/catalogo/"+x.kind;
  return {
    href:detailPath+"/"+encodeURIComponent(x.slug),
    title:x.title,description:x.description,category:x.category,origin:x.origin,
    author:x.author,authorUrl:x.authorUrl,tags:x.tags,availability:x.availability??"available" as const,
    sourceUrl:x.sourceUrl,resourceKey:"catalog:"+x.kind+":"+x.slug,
    downloadUrl:(!x.availability||x.availability==="available")?x.downloadUrl:undefined
  };
}

export async function getCatalogCarousels(kind:GroupedShelfKind,options:Parameters<typeof catalogCarousels>[3]){
  return kind==="assets"
    ? catalogCarousels(kind,await getAssetIndex(),shelfAssetPreview,options)
    : catalogCarousels(kind,await getCatalogIndex("skill"),catalogItemPreview,options);
}

export async function getCatalogShelfPage(kind:CatalogShelfKind,offset:number) {
  switch(kind) {
    case "skills":
    case "agents":
    case "mcps":
    case "apis": {
      const type = {skills:"skill",agents:"agent",mcps:"mcp",apis:"api"} as const;
      const records = await getCatalogIndex(type[kind]);
      return sliceCatalogShelf(records,offset,catalogItemPreview);
    }
    case "directives":
      return sliceCatalogShelf(await getDirectiveIndex(),offset,x=>({href:"/catalogo/diretriz/"+encodeURIComponent(x.slug),title:x.title,description:x.description,category:x.scope,origin:x.origin,author:x.author,authorUrl:x.authorUrl,tags:x.tags,availability:"available",sourceUrl:x.sourceUrl,resourceKey:"catalog:diretriz:"+x.slug,downloadUrl:"/api/v3/catalog/diretriz/"+encodeURIComponent(x.slug)+"/file"}));
    case "vaults":
      return sliceCatalogShelf(await getVaultIndex(),offset,x=>({href:"/catalogo/vault/"+encodeURIComponent(x.slug),title:x.title,description:x.description,category:x.version,origin:x.origin,author:x.author,authorUrl:x.authorUrl,tags:x.tags,availability:x.availability??"available",sourceUrl:x.sourceUrl,resourceKey:"catalog:vault:"+x.slug,downloadUrl:x.availability==="available"&&x.redistribution==="permitted"&&(x.delivery==="local-markdown-v1"||["doom","vanta-v2-5"].includes(x.slug))?"/api/v3/vaults/"+encodeURIComponent(x.slug)+"/archive":undefined}));
    case "assets": {
      const {items,total}=await getAssetIndexPage(offset,CATALOG_SHELF_PAGE_SIZE);
      if(offset>total)throw new RangeError("Offset inválido");
      const page=sliceCatalogShelf(items,0,shelfAssetPreview);
      const end=offset+items.length;
      return {...page,total,nextOffset:end<total?end:null};
    }
    case "jailbreaks":
      return sliceCatalogShelf(getJailbreakIndex(),offset,x=>({href:"/catalogo/jailbreak/"+encodeURIComponent(x.slug),title:x.title,description:x.description,category:x.category,origin:x.origin,author:x.author,tags:x.tags,sourceUrl:x.sourceUrl,resourceKey:"catalog:jailbreak:"+x.slug,availability:"available"}));
  }
}
