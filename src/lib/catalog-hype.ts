import type {ShelfPreview} from "./catalog-shelf-pagination";
import type {CatalogTab} from "./catalog-tabs";

export const hypeTabByKind={
 skill:"skills",agent:"agents",mcp:"mcps",api:"apis",diretriz:"directives",
 vault:"vaults",asset:"assets",jailbreak:"jailbreaks",plugin:"plugins",
} as const satisfies Record<string,Exclude<CatalogTab,"all">>;
export type HypeKind=keyof typeof hypeTabByKind;
export const HYPE_KINDS=Object.keys(hypeTabByKind) as HypeKind[];
export const HYPE_LIMIT=12;
export const HYPE_SAMPLE_WINDOWS=6;
export const HYPE_SAMPLE_LIMIT=HYPE_LIMIT*HYPE_SAMPLE_WINDOWS;
export const REFERENCE_HYPE_CHANGED="rf-reference-hype-changed";
export type ReferenceHypeChanged={resourceKey:string;hypes?:number;active:boolean};
export type RankedShelfPreview=ShelfPreview&{referenceKind:Exclude<CatalogTab,"all">};
export type ReferenceHypeSnapshot=Partial<Record<CatalogTab,RankedShelfPreview[]>>;
export const isHypeKind=(kind:string):kind is HypeKind=>Object.hasOwn(hypeTabByKind,kind);

export function comparePublicHype(a:RankedShelfPreview,b:RankedShelfPreview){
 return (b.metrics?.hypes??0)-(a.metrics?.hypes??0)
  || (a.resourceKey??a.href).localeCompare(b.resourceKey??b.href,"en");
}

