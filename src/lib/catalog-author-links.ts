export const slugifyAuthor=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("en-US").trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const slugPattern=/^[a-z0-9][a-z0-9-]{0,79}$/;
export const defaultGitHub="https://github.com/";

export function safePublicHttps(value:unknown):string|undefined {
 if(typeof value!=="string"||value.length>2048||!/^https:\/\//i.test(value)||/[\s\\]/u.test(value))return undefined;
 try {const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password?url.href:undefined;}catch{return undefined;}
}

export function catalogAuthorSlug(author?:string,publicPath?:string) {
 const slug=publicPath?.match(/^\/perfil\/([a-z0-9][a-z0-9-]{0,79})$/)?.[1]??(author?slugifyAuthor(author):"");
 return slugPattern.test(slug)&&slug!=="me"?slug:undefined;
}

export function githubDestination(value:unknown) {
 const safe=safePublicHttps(value);
 return safe&&new URL(safe).origin==="https://github.com"?safe:undefined;
}

export function preferredCatalogSocial(links:unknown) {
 if(!Array.isArray(links))return undefined;
 for(const item of links.slice(0,8)){
  if(!item||typeof item!=="object"||!("url" in item))continue;
  const url=safePublicHttps(item.url);
  if(url)return url;
 }
 return undefined;
}

export function catalogAuthorLinks(author?:string,publicPath?:string,source?:string) {
 const slug=catalogAuthorSlug(author,publicPath);
 const github=githubDestination(source)??githubDestination(publicPath);
 return {
  profile:slug?"/perfil/"+slug:undefined,
  destination:slug?"/api/v1/community/profiles/"+slug+"?section=catalog-link"+(github?"&fallback="+encodeURIComponent(github):""):github
 };
}
