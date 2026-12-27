import {type RankedShelfPreview} from "@/lib/catalog-hype";
import type {CatalogTab} from "@/lib/catalog-tabs";
export {REFERENCE_HYPE_CHANGED,type ReferenceHypeChanged} from "@/lib/catalog-hype";

export async function getReferenceHype(tab:CatalogTab,signal:AbortSignal,term:string):Promise<RankedShelfPreview[]>{
 const params=new URLSearchParams({tab,q:term});
 const response=await fetch("/api/v3/community/catalog-hype?"+params,{cache:"no-store",signal});
 if(!response.ok)throw Error("Ranking indisponível");
 const {results}=await response.json() as {results:RankedShelfPreview[]};
 return results;
}
