/** Deterministic ASCII-only URL identifier derived by the server from the title. */
export function slugFromTitle(title:string,maxLength=100):string {
 const ascii=title.normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
  .replace(/[ßẞ]/g,"ss").replace(/[æÆ]/g,"ae").replace(/[œŒ]/g,"oe")
  .replace(/[øØ]/g,"o").replace(/[łŁ]/g,"l").replace(/[đĐðÐ]/g,"d")
  .replace(/[þÞ]/g,"th").replace(/[ıİ]/g,"i")
  .toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
 return ascii.slice(0,maxLength).replace(/-+$/g,"")||"recurso";
}
export function slugCandidate(base:string,index:number):string {
 if(!Number.isSafeInteger(index)||index<1)throw new Error("INVALID_SLUG_INDEX");
 const suffix=index===1?"":"-"+index;
 return base.slice(0,100-suffix.length).replace(/-+$/g,"")+suffix;
}
