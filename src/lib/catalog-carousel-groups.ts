import {assetCategories} from "./asset-categories";
import type {ShelfPage,ShelfPreview} from "./catalog-shelf-pagination";

const catalogTitleCollator=new Intl.Collator("pt-BR");
export const CAROUSEL_PAGE_SIZE=6;
export type GroupedShelfKind="skills"|"assets";
export type CatalogCarousel={id:string;title:string;page:ShelfPage};

type Metadata={title:string;category?:string;categories?:readonly string[];tags?:readonly string[];description?:string;author?:string};
type GroupRule={id:string;title:string;matches:(item:Metadata,styleText:string)=>boolean};
export const normalizeCatalogTerm=(text:string)=>
 text.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("pt-BR").replace(/[^a-z0-9]+/g," ").trim();

const style=(id:string,title:string,re:RegExp):GroupRule=>({
 id,title,matches:(_item,text)=>re.test(text)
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

type IndexedCarousel<T>={id:string;title:string;records:T[];ascending?:T[];descending?:T[]};
export type CarouselOptions={query?:string;alphabetical?:boolean;descending?:boolean;id?:string;offset?:number};

export function indexCatalogCarousels<T extends Metadata>(
 kind:GroupedShelfKind,source:Iterable<T>,
):IndexedCarousel<T>[] {
 const rules=kind==="assets"?assetRules:skillRules;
 const rows:IndexedCarousel<T>[]=rules.map(({id,title})=>({id,title,records:[]}));
 const other={id:"other",title:kind==="assets"?"Outros assets":"Outras skills",records:[] as T[]};
 for(const item of source){
  const styleText=normalizeCatalogTerm([item.title,item.category,...item.tags??[]].join(" "));
  let matched=false;
  for(let i=0;i<rules.length;i++){
   if(rules[i].matches(item,styleText)){
    rows[i].records.push(item);
    matched=true;
   }
  }
  if(!matched)other.records.push(item);
 }
 return [...rows,other];
}

export const CATALOG_CAROUSEL_SNAPSHOT_VERSION=2;
type SnapshotRow={id:string;title:string;positions:number[]};
type Snapshot={slugs:string[];rows:SnapshotRow[]};

export function materializeCatalogCarousels<T extends Metadata&{slug:string}>(
 kind:GroupedShelfKind,source:Iterable<T>,
):Snapshot{
 const records=Array.from(source);
 const slugs=records.map(item=>item.slug);
 const positions=new Map(slugs.map((slug,i)=>[slug,i]));
 const rows=indexCatalogCarousels(kind,records).map(({id,title,records})=>({
  id,title,positions:records.map(item=>positions.get(item.slug)!),
 }));
 return {slugs,rows};
}

/** Read the built groups without classifying any record. A stale/corrupt snapshot
 * must never partially hide rows or records: callers can fall back to the source.
 */
export function hydrateCatalogCarousels<T extends Metadata>(
 kind:GroupedShelfKind,prepared:unknown,bySlug:ReadonlyMap<string,T>,
):IndexedCarousel<T>[]|undefined{
 const rules=kind==="assets"?assetRules:skillRules;
 const canonical=[...rules,{id:"other",title:kind==="assets"?"Outros assets":"Outras skills"}];
 if(!prepared||typeof prepared!=="object")return;
 const {slugs,rows:input}=prepared as Partial<Snapshot>;
 if(!Array.isArray(input)||input.length!==canonical.length||!Array.isArray(slugs)||slugs.length!==bySlug.size)return;
 const available:T[]=[];
 // Resolve each slug exactly once even if it appears in several thematic rows.
 const remaining=new Set(bySlug.keys());
 for(const slug of slugs){
  if(typeof slug!=="string"||!remaining.delete(slug))return;
  available.push(bySlug.get(slug)!);
 }
 const seen=new Uint8Array(available.length);
 let covered=0;
 const rows:IndexedCarousel<T>[]=[];
 for(const [i,{id,title}] of canonical.entries()){
  const row=input[i] as Partial<SnapshotRow>|null;
  if(!row||row.id!==id||row.title!==title||!Array.isArray(row.positions))return;
  const records:T[]=[];
  const stamp=i+1;
  for(const position of row.positions){
   if(!Number.isSafeInteger(position)||position<0||position>=available.length||seen[position]===stamp)return;
   if(!seen[position])covered++;
   seen[position]=stamp;
   records.push(available[position]);
  }
  rows.push({id,title,records});
 }
 if(covered!==bySlug.size)return;
 return rows;
}

export function readIndexedCarousels<T extends Metadata>(
 rows:readonly IndexedCarousel<T>[],project:(record:T)=>ShelfPreview,options:CarouselOptions={},
):CatalogCarousel[] {
 const {id,offset=0}=options;
 const term=normalizeCatalogTerm(options.query??"");
 return rows.filter(row=>!id||row.id===id).flatMap(row=>{
  let records=row.records;
  if(options.alphabetical){
   const sorted=options.descending?"descending":"ascending";
   records=row[sorted]??=(Array.from(records).sort((a,b)=>
    catalogTitleCollator.compare(a.title,b.title)*(options.descending?-1:1)
   ));
  }
  if(term)records=records.filter(item=>
   normalizeCatalogTerm([item.title,item.description,item.author,item.category,...item.categories??[],...item.tags??[]].join(" ")).includes(term)
  );
  const total=records.length;
  if(!id&&total===0)return [];
  const items=records.slice(offset,offset+CAROUSEL_PAGE_SIZE).map(project);
  const end=offset+items.length;
  return [{id:row.id,title:row.title,page:{items,total,nextOffset:end<total?end:null}}];
 });
}

/** Group before slicing so entries beyond the landing page are discoverable. */
export function catalogCarousels<T extends Metadata>(
 kind:GroupedShelfKind,source:readonly T[],project:(record:T)=>ShelfPreview,options:CarouselOptions={},
):CatalogCarousel[] {
 return readIndexedCarousels(indexCatalogCarousels(kind,source),project,options);
}

export function highestCommunityHype<T extends {metrics?:ShelfPreview["metrics"]}>(items:readonly T[]) {
 return items.filter(item=>(item.metrics?.hypes??0)>0)
  .sort((a,b)=>(b.metrics?.hypes??0)-(a.metrics?.hypes??0));
}
