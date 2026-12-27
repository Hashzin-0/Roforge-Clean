import receipts from "./data/catalog-audit-receipts.json";

export const CATALOG_VERIFICATION_LABEL="Verificado";
export const CATALOG_VERIFICATION_NOTE="Esta versão passou pela inspeção estática e pela varredura ClamAV/YARA do Roforge.";

const verified=new Set(Object.entries(receipts)
 .filter(([key,receipt])=>receipt.antivirus==="clean"&&receipt.engine==="clamav+yara"&&Object.keys(receipt.files).length>0&&
  (receipt.review==="no-static-indicators"||(key.startsWith("catalog:asset:")&&receipt.scope==="asset-file"&&receipt.review==="supported-format-clean")))
 .map(([key])=>key));

export function isVerifiedCatalogResource(record:{resourceKey?:string;submissionId?:string;origin?:string}) {
 return !record.submissionId && record.origin!=="community" && verified.has(record.resourceKey??"");
}

export const OFFICIAL_CATALOG_NOTE="Item de autoria do Roforge. Este selo indica a origem oficial, não uma auditoria de segurança.";
const officialLabels={api:"API oficial",mcp:"MCP oficial",plugin:"Plugin oficial",skill:"Skill oficial",agent:"Agente oficial"} as const;
export type OfficialCatalogLabel=typeof officialLabels[keyof typeof officialLabels];

export function officialCatalogLabel(record:{resourceKey?:string;submissionId?:string;origin?:string}):OfficialCatalogLabel|undefined {
 if(record.submissionId||record.origin!=="own")return;
 const match=/^catalog:(api|mcp|plugin|skill|agent):[a-z0-9-]+$/.exec(record.resourceKey??"");
 return match?officialLabels[match[1] as keyof typeof officialLabels]:undefined;
}
