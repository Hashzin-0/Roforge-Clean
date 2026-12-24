/** Accept local paths and HTTPS URLs for catalog artwork and author links. */
export function catalogPresentationUrl(value?:string):string|undefined {
 if(!value||Array.from(value).some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===92))return undefined;
 if(value.startsWith("/")&&!value.startsWith("//"))return value;
 try{const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password?value:undefined;}catch{return undefined;}
}
export function catalogPresentationTags(tags:readonly string[]=[]):string[]{
 return Array.from(new Set(tags.map(tag=>tag.trim()).filter(Boolean)));
}
