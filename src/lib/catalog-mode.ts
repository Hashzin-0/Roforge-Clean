/** Display policy counts approved resources from every origin; drafts are excluded. */
export type CatalogDisplayMode="empty"|"single"|"drawer"|"pages";
export function catalogDisplayMode(approvedCount:number):CatalogDisplayMode{
 if(!Number.isSafeInteger(approvedCount)||approvedCount<0)throw new Error("INVALID_CATALOG_COUNT");
 return approvedCount===0?"empty":approvedCount===1?"single":approvedCount<=10?"drawer":"pages";
}
