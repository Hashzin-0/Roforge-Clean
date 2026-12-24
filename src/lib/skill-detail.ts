import type {CatalogItem} from "./catalog";

export type SkillPreview={href:string;title:string;category:string;author:string};

/** Keep recommendations genuinely in the same category; never invent items. */
export function relatedSkills(current:CatalogItem,index:CatalogItem[]):SkillPreview[]{
 return index.filter(item=>item.kind==="skill"&&item.slug!==current.slug&&item.category===current.category)
 .sort((a,b)=>Number(b.author===current.author)-Number(a.author===current.author)||a.title.localeCompare(b.title,"pt-BR"))
 .slice(0,12).map(item=>({href:"/catalogo/skill/"+encodeURIComponent(item.slug),title:item.title,category:item.category,author:item.author}));
}

/** Never execute a snippet or manufacture one for the visual preview. */
export function firstCodeExample(content?:string):{language:string;code:string}|undefined{
 if(!content)return undefined;
 const fence=String.fromCharCode(96).repeat(3);
 const lines=content.split(/\r?\n/);
 for(let i=0;i<lines.length;i++){
  const line=lines[i].trim();
  if(!line.startsWith(fence))continue;
  const language=line.slice(3).trim(),code:string[]=[];
  for(let j=i+1;j<lines.length;j++){
   if(lines[j].trim().startsWith(fence)){
    const value=code.join("\n").trim();
    if(value&&value.length<=1800&&code.length<=25)return {language,code:value};
    i=j;break;
   }
   code.push(lines[j]);
  }
 }
 return undefined;
}
