/** Keys accepted by the community usage API. URLs are never usage keys. */
const canonical=/^(?:community:[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}|catalog:(?:skill|agent|mcp|api|asset|vault|plugin|diretriz|jailbreak|engine):[a-z0-9]+(?:-[a-z0-9]+)*)$/;
export function isUsageKey(value:unknown):value is string {
 return typeof value==="string"&&value.length>=12&&value.length<=180&&canonical.test(value);
}
export function usageEndpoint(key:string):string|null {
 if(!isUsageKey(key))return null;
 return "/api/"+(key.startsWith("catalog:asset:")?"v3.5":"v3")+"/community/usage/"+encodeURIComponent(key);
}
