import receipts from "./data/catalog-audit-receipts.json";

export const CATALOG_VERIFICATION_LABEL="Verificado";
export const CATALOG_VERIFICATION_NOTE="Esta versão passou pela inspeção estática e pela varredura ClamAV/YARA do Roforge.";

const verified=new Set(Object.entries(receipts)
 .filter(([,receipt])=>receipt.review==="no-static-indicators"&&receipt.antivirus==="clean"&&Object.keys(receipt.files).length>0)
 .map(([key])=>key));

export function isVerifiedCatalogResource(record:{resourceKey?:string;submissionId?:string;origin?:string}) {
 return !record.submissionId && record.origin!=="community" && verified.has(record.resourceKey??"");
}
