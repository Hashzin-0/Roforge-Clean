export const CATALOG_SHELF_PAGE_SIZE = 12;
export const catalogShelfKinds = ["skills","agents","mcps","apis","directives","vaults","assets","jailbreaks"] as const;
export type CatalogShelfKind = typeof catalogShelfKinds[number];
export type ShelfPreview = {auditStatus?:string;href:string;title:string;description?:string;category?:string;origin?:string;author?:string;authorUrl?:string;avatarUrl?:string;tags?:string[];displayTags?:string[];previewUrl?:string;sourceUrl?:string;downloadUrl?:string;resourceKey?:string;submissionId?:string;metrics?:{positive_reviews?:number;negative_reviews?:number;hypes?:number;review_count?:number;efficacy?:number};availability?:"available"|"development"|"soon"};
export type ShelfPage = {items:ShelfPreview[];total:number;nextOffset:number|null};

/** Project only the requested page so the RSC payload stays bounded. */
export function sliceCatalogShelf<T>(records:readonly T[],offset:number,project:(record:T)=>ShelfPreview):ShelfPage {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > records.length) throw new RangeError("Offset inválido");
  const end = Math.min(offset + CATALOG_SHELF_PAGE_SIZE, records.length);
  return {items:records.slice(offset,end).map(record=>{
    const item=project(record);
    if(record && typeof record==="object"){
      if("audit_status" in record && typeof record.audit_status==="string")return {...item,auditStatus:record.audit_status};
      if("auditStatus" in record && typeof record.auditStatus==="string")return {...item,auditStatus:record.auditStatus};
    }
    return item;
  }),total:records.length,nextOffset:end < records.length ? end : null};
}
