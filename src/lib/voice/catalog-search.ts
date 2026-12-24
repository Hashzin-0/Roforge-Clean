const resourceKinds:Record<string,string>={skill:"skill",skills:"skill",agent:"agent",agents:"agent",mcp:"mcp",mcps:"mcp",api:"api",apis:"api",vault:"vault",vaults:"vault",asset:"assets",assets:"assets",diretriz:"diretriz",diretrizes:"diretriz",directive:"diretriz",directives:"diretriz"};
export function normalizeVoiceCatalogKind(kind:string):string|undefined {
 return resourceKinds[kind.trim().toLowerCase()];
}
