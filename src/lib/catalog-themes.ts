/**
 * Stable theme IDs for carousel grouping. Publishers never create themes:
 * their category is an optional tie-breaker between corroborated themes.
 * The legacy category remains independent (including for asset formats).
 */
type ThemeRule = {id:string;title:string;match:RegExp;aliases?:readonly string[]};
const skillRules:readonly ThemeRule[] = [
 {id:"design",title:"Design",match:/\b(?:design(?:er)?|figma|typograph\w*|tipografi\w*|illustrat\w*|ilustra\w*|identidade visual)\b/},
 {id:"ui-ux",title:"UI e UX",match:/\b(?:ui|ux|hud|interfaces?|acessibil\w*|accessibil\w*|user experience)\b/,aliases:["ui/ux","ui e ux","interface","interface design","ux/ui","user interface","user experience"]},
 {id:"r6",title:"R6",match:/\br\s?6\b/},
 {id:"r15",title:"R15",match:/\br\s?15\b/},
 {id:"animation",title:"Animação",match:/\b(?:animac\w*|animat\w*|rig(?:s|ging)?|motions?|keyframes?|cutscenes?|cinematics?)\b/,aliases:["animation","animations"]},
 {id:"3d",title:"Modelagem 3D",match:/\b(?:3d|blender|modelagem|modeling|meshes|mesh|texturiz\w*)\b/,aliases:["3d modeling","modelagem"]},
 {id:"vfx",title:"VFX e materiais",match:/\b(?:vfx|shaders?|materiais|materials|particulas|particles|visual effects)\b/,aliases:["efeitos visuais","visual effects","shaders"]},
 {id:"audio",title:"Áudio",match:/\b(?:audios?|sounds?|music\w*|sfx|foley|sonoros?)\b/,aliases:["som","sound","sfx","music"]},
 {id:"scripting",title:"Luau e sistemas",match:/\b(?:luau|lua|scripting|datastores?|networking|multiplayer|scripts?)\b/,aliases:["luau","programação","scripts"]},
 {id:"performance",title:"Performance e testes",match:/\b(?:performance|testes?|testing|debug\w*|otimiz\w*|optimiz\w*|profil\w*|qa)\b/,aliases:["otimização","optimization","testes","qa"]},
];
const assetRules:readonly ThemeRule[] = [
 {id:"voxel-pixel",title:"Voxel e pixel art",match:/\b(?:voxels?|pixel\s?art|8 bit|16 bit|1 bit)\b/,aliases:["pixel art","pixelart","voxel"]},
 {id:"low-poly",title:"Low poly",match:/\blow\s?poly(?:gon)?\b/,aliases:["lowpoly","low polygon"]},
 {id:"r6",title:"Rigs R6",match:/\br\s?6\b/},
 {id:"r15",title:"R15 — Rigs e animações",match:/\br\s?15\b/},
 {id:"vfx",title:"VFX",match:/\b(?:vfx|particulas|particles|visual effects|efeitos visuais|flipbooks?)\b/},
 {id:"icons",title:"Ícones",match:/\b(?:icons?|icones?)\b/},
 {id:"banners",title:"Banners",match:/\bbanners?\b/},
 {id:"ui",title:"UI",match:/\b(?:ui|hud|interfaces?|ui e ux)\b/,aliases:["ui/ux","interface","hud"]},
 {id:"ux",title:"UX",match:/\b(?:ux|user experience|experiencia do usuario)\b/},
 {id:"sfx",title:"SFX",match:/\b(?:sfx|foley|sound effects?|efeitos? sonoros?)\b/,aliases:["efeitos sonoros","sound effects"]},
 {id:"music",title:"Músicas",match:/\b(?:music\w*|trilhas? sonoras?|soundtracks?)\b/,aliases:["música","soundtrack","trilha sonora"]},
 {id:"animations",title:"Animações",match:/\b(?:animac\w*|animat\w*|motions?|keyframes?)\b/,aliases:["animation","animação"]},
 {id:"materials",title:"Materiais e texturas",match:/\b(?:materiais|material[s]?|texturas?|textures?|pbr|decals?)\b/,aliases:["texturas","textures"]},
 {id:"maps",title:"Mapas e ambientes",match:/\b(?:mapas?|maps?|ambientes?|biomas?|biomes?|levels?|cenarios?)\b/,aliases:["mapas","ambientes","cenários"]},
 {id:"shaders",title:"Shaders",match:/\bshaders?\b/},
 {id:"3d",title:"Modelos 3D",match:/\b(?:3d|blender|gltf|glb|meshes|mesh|modelagem|modeling)\b/,aliases:["modelagem 3d","3d models"]},
 {id:"2d",title:"Assets 2D",match:/\b(?:2d|sprites?|illustrations?|ilustrac\w*)\b/,aliases:["sprites","2d assets"]},
 {id:"roblox",title:"Roblox",match:/\b(?:rbxmx|rbxm|creator store)\b/},
];
const other={id:"other",title:"Outros"};
const normalize=(text:string)=>text.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const rulesFor=(kind:string)=>kind==="asset"||kind==="assets"?assetRules:skillRules;
function byAlias(rules:readonly ThemeRule[],value:string) {
 const token=normalize(value);
 return token?rules.find(rule=>[rule.id,rule.title,...rule.aliases??[]].some(alias=>normalize(alias)===token)):undefined;
}
export function catalogThemeForId(kind:string,id?:string|null):{id:string;title:string}|null {
 if(id==="other")return other;
 const rule=rulesFor(kind).find(candidate=>candidate.id===id);
 return rule?{id:rule.id,title:rule.title}:null;
}

type ThemeInput={
 kind:string;title:string;description?:string|null;
 tags?:readonly string[]|null;category?:string|null;
 /** Curated metadata from the bundled catalog only. Never pass unreviewed form input here. */
 categories?:readonly string[]|null;
};
export function resolveCatalogTheme(input:ThemeInput):{id:string;title:string} {
 const rules=rulesFor(input.kind),title=normalize(input.title),description=normalize(input.description??"");
 const tags=(input.tags??[]).slice(0,12).map(normalize);
 const suggestion=byAlias(rules,input.category??"")?.id;
 const curated=new Set((input.categories??[]).map(category=>byAlias(rules,category)?.id));
 const candidates=rules.map(rule=>{
  const titleMatches=rule.match.test(title);
  const descriptionMatches=rule.match.test(description);
  const tagMatches=tags.some(tag=>rule.match.test(tag));
  // A tag alone cannot create or assign a theme. Repetitions never add weight.
  const score=(titleMatches?5:0)+(descriptionMatches?1:0)+(tagMatches?2:0)+(curated.has(rule.id)?4:0);
  return {rule,score};
 }).filter(({score})=>score>=3);
 if(!candidates.length)return other;
 const highest=Math.max(...candidates.map(({score})=>score));
 const best=candidates.filter(({score})=>score===highest);
 const rule=(best.find(({rule})=>rule.id===suggestion)??best[0]).rule;
 return {id:rule.id,title:rule.title};
}

