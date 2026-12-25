import {assetCategories} from "./asset-categories";
import type {ShelfPage,ShelfPreview} from "./catalog-shelf-pagination";

const catalogTitleCollator=new Intl.Collator("pt-BR");
export const CAROUSEL_PAGE_SIZE=6;
export type GroupedShelfKind="skills"|"assets";
export type CatalogCarousel={id:string;title:string;page:ShelfPage};

type Metadata={title:string;category?:string;categories?:readonly string[];tags?:readonly string[];description?:string;author?:string};
type GroupRule={id:string;title:string;matches:(item:Metadata)=>boolean};
export const normalizeCatalogTerm=(text:string)=>
 text.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("pt-BR").replace(/[^a-z0-9]+/g," ").trim();

const style=(id:string,title:string,re:RegExp):GroupRule=>({
 id,title,matches:x=>re.test(normalizeCatalogTerm([x.title,x.category,...x.tags??[]].join(" ")))
});
const bySlug=new Map(assetCategories.map(x=>[x.slug,{id:x.slug,title:x.title,matches:(item:Metadata)=>item.categories?.includes(x.slug)??false}]));
const assetRules:GroupRule[]=[
 bySlug.get("3d")!,bySlug.get("2d")!,
 style("voxel-pixel","Voxel e pixel art",/\b(?:voxels?|pixel\s?art|pixel|8 bit|16 bit|1 bit)\b/),
 style("low-poly","Low poly",/\blow\s?poly(?:gon)?\b/),
 ...assetCategories.filter(x=>x.slug!=="3d"&&x.slug!=="2d").map(x=>bySlug.get(x.slug)!),
];
const skillRules=[
 style("design","Design",/\b(?:design(?:er)?|figma|typograph\w*|tipografi\w*|adobe|illustrat\w*|ilustra\w*|identidade visual)\b/),
 style("ui-ux","UI e UX",/\b(?:ui|ux|hud|interfaces?|accessibil\w*|acessibil\w*|user experience)\b/),
 style("r6","R6",/\br\s?6\b/),
 style("r15","R15",/\br\s?15\b/),
 style("animation","Animação",/\b(?:animac\w*|animat\w*|rig(?:s|ging)?|keyframes?|motion|cutscenes?|cinematics?)\b/),
 style("3d","Modelagem 3D",/\b(?:3d|blender|modelagem|modeling|meshes|mesh|texturiz\w*)\b/),
 style("vfx","VFX e materiais",/\b(?:vfx|shaders?|materiais|materials|particulas|particles)\b/),
 style("audio","Áudio",/\b(?:audio|sound|music|sfx|foley)\b/),
 style("scripting","Luau e sistemas",/\b(?:luau|lua|scripting|datastores?|networking|multiplayer)\b/),
 style("performance","Performance e testes",/\b(?:performance|testes?|testing|debug\w*|otimiz\w*|optimiz\w*|profil\w*|qa)\b/),
];

export function validCarouselId(kind:GroupedShelfKind,id:string) {
 return id==="other"||(kind==="assets"?assetRules:skillRules).some(rule=>rule.id===id);
}

/** Group before taking windows, so even items beyond the landing page are discoverable.
 * Each matching row keeps its own count and only projects the requested window.
 */
export function catalogCarousels<T extends Metadata>(
 kind:GroupedShelfKind,source:readonly T[],project:(record:T)=>ShelfPreview,
 options:{query?:string;alphabetical?:boolean;descending?:boolean;id?:string;offset?:number}={}
):CatalogCarousel[] {
 const rules=kind==="assets"?assetRules:skillRules;
 const other={id:"other",title:kind==="assets"?"Outros assets":"Outras skills"};
 const requested=options.id,offset=options.offset??0,term=normalizeCatalogTerm(options.query??"");
 const rows=new Map([...rules,other].filter(rule=>!requested||rule.id===requested).map(rule=>[
  rule.id,{id:rule.id,title:rule.title,total:0,records:[] as T[]},
 ]));
 const order=options.alphabetical?[...source].sort((a,b)=>catalogTitleCollator.compare(a.title,b.title)*(options.descending?-1:1)):source;
 for(const item of order){
  if(term&&!normalizeCatalogTerm([item.title,item.description,item.author,item.category,...item.categories??[],...item.tags??[]].join(" ")).includes(term))continue;
  const matches=requested&&requested!==other.id
   ? rules.filter(rule=>rule.id===requested&&rule.matches(item))
   : rules.filter(rule=>rule.matches(item));
  for(const match of matches.length?matches:[other]){
   const row=rows.get(match.id);if(!row)continue;
   const position=row.total++;
   if(position>=offset&&row.records.length<CAROUSEL_PAGE_SIZE)row.records.push(item);
  }
 }
 return [...rows.values()].filter(row=>requested||row.total>0).map(row=>{
  const end=offset+row.records.length;
  return {id:row.id,title:row.title,page:{items:row.records.map(project),total:row.total,nextOffset:end<row.total?end:null}};
 });
}

export function highestCommunityHype<T extends {metrics?:ShelfPreview["metrics"]}>(items:readonly T[]) {
 return items.filter(item=>(item.metrics?.hypes??0)>0)
  .sort((a,b)=>(b.metrics?.hypes??0)-(a.metrics?.hypes??0));
}
