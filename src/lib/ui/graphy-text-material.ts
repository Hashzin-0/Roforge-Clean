import { createNodeForClass } from "./editor-document";
import { GraphyVariantOptionsSchema, type GraphyVariantOptions } from "./graphy-variant-options";
import type { UiNode } from "./schema";

import { GRAPHY_BASE_IDS, graphySlotsForBase, graphyVariantId, graphyHasLegacy, graphyIsLegacySlot, splitGraphyMaterial, type GraphyBaseMaterialId, type GraphyMaterialId } from "./graphy-text-types";
import { graphyVariantName } from "./graphy-variant-registry";
export type { GraphyMaterialId } from "./graphy-text-types";

type Material = {
  label:string; category:"Metal"|"Energia"|"Cristal"|"Cor"|"Natureza"; colors:readonly string[];
  edge:string; depth:string; texture:"metal"|"fire"|"ice"|"space"|"smooth"|"film"|"neon"|"earth"|"water"|"smoke"|"stellar"|"wood"|"stone"|"sand"|"electric"|"botanical"|"bubble"|"wax";
};
export const GRAPHY_BASE_MATERIALS: Record<GraphyBaseMaterialId,Material> = {
  candleWax:{label:"Cera de vela",category:"Natureza",colors:["#a46b32","#e3b66b","#fff1c5","#ffdea0"],edge:"#d19a51",depth:"#85542b",texture:"wax"},
  soapLetter:{label:"Letra-bolha",category:"Natureza",colors:["#c1faff","#ae8aff","#ff9acb"],edge:"#a3c8ff",depth:"#536ba0",texture:"bubble"},
  soapBubble:{label:"Bolha de sabão",category:"Natureza",colors:["#b6f8ff","#a38aff","#ff96cc","#91f5cc"],edge:"#9dcaff",depth:"#40659a",texture:"bubble"},
  soapFoam:{label:"Espuma de sabão",category:"Natureza",colors:["#e0ffff","#9fb9ff","#e3a4f2"],edge:"#a6caff",depth:"#547197",texture:"bubble"},
  plantVines:{label:"Trepadeiras",category:"Natureza",colors:["#254b21","#63a43d","#b0d866"],edge:"#578432",depth:"#253c1b",texture:"botanical"},
  plantBranches:{label:"Ramos vivos",category:"Natureza",colors:["#50351d","#7c9b40","#a5ce5c"],edge:"#69552b",depth:"#372617",texture:"botanical"},
  plantFlowers:{label:"Plantas floridas",category:"Natureza",colors:["#437b2d","#ef83ad","#ffe2bb"],edge:"#558336",depth:"#284a23",texture:"botanical"},
  plantHedge:{label:"Muro de arbustos",category:"Natureza",colors:["#204728","#418731","#90bd4a"],edge:"#39692b",depth:"#1a3822",texture:"botanical"},
  plantMoss:{label:"Musgo vivo",category:"Natureza",colors:["#344322","#66843b","#abc46b"],edge:"#5e7831",depth:"#2a351d",texture:"botanical"},
  plantRoots:{label:"Raízes",category:"Natureza",colors:["#392416","#73502e","#b28b57"],edge:"#79542f",depth:"#362212",texture:"botanical"},
  earth:{label:"Terra",category:"Natureza",colors:["#312015","#765035","#aa7848","#503421","#c4935e"],edge:"#53351f",depth:"#26170d",texture:"earth"},
  mud:{label:"Lama",category:"Natureza",colors:["#25160e","#4a3320","#76543a","#966c49","#d6b28a"],edge:"#57402d",depth:"#23170f",texture:"earth"},
  space:{label:"Espaço",category:"Energia",colors:["#070a1d","#172552","#39468d","#8148a9","#c5e9ff"],edge:"#565b9b",depth:"#0a0927",texture:"space"},
  spaceTime:{label:"Espaço-tempo",category:"Energia",colors:["#0b0922","#442379","#8b57db","#3d9ee5","#ffd694"],edge:"#6d58aa",depth:"#161234",texture:"space"},
  waterDrops:{label:"Gotas d’água",category:"Natureza",colors:["#03529a","#16a9dc","#b7f5ff"],edge:"#118fc5",depth:"#063568",texture:"water"},
  waterSplash:{label:"Respingos",category:"Natureza",colors:["#03529a","#16a9dc","#b7f5ff"],edge:"#118fc5",depth:"#063568",texture:"water"},
  waterWave:{label:"Ondas d’água",category:"Natureza",colors:["#03529a","#16a9dc","#b7f5ff"],edge:"#118fc5",depth:"#063568",texture:"water"},
  water:{label:"Água",category:"Natureza",colors:["#062953","#087ca8","#2bcce0","#9af5ff","#167aaf"],edge:"#158eb4",depth:"#07385e",texture:"water"},
  smoke:{label:"Fumaça",category:"Natureza",colors:["#30333b","#777f8c","#b3bbc5","#e0e4eb"],edge:"#858e99",depth:"#30343b",texture:"smoke"},
  stellar:{label:"Estelar",category:"Energia",colors:["#100c35","#343689","#773fa4","#f588ce","#bcefff"],edge:"#7063bb",depth:"#1c164a",texture:"stellar"},
  wood:{label:"Madeira",category:"Natureza",colors:["#311508","#693718","#a9632c","#de9853","#6e3818"],edge:"#82431b",depth:"#371909",texture:"wood"},
  stone:{label:"Pedra",category:"Natureza",colors:["#30323a","#60646d","#a0a2a5","#d0c9bb","#54565c"],edge:"#77777a",depth:"#292a30",texture:"stone"},
  sand:{label:"Areia",category:"Natureza",colors:["#6a4627","#ad7844","#e1b779","#f2d5a1"],edge:"#ba894f",depth:"#6e4624",texture:"sand"},
  electric:{label:"Eletricidade",category:"Energia",colors:["#162163","#3154dc","#81bcff","#f0fcff"],edge:"#527bff",depth:"#182c8b",texture:"electric"},
  gold:{label:"Gold",category:"Metal",colors:["#fff4aa","#e8a526","#fff6ba","#a65b0b","#ffdf67"],edge:"#8b490b",depth:"#63300b",texture:"metal"},
  chrome:{label:"Chrome",category:"Metal",colors:["#ffffff","#697988","#eefaff","#26323e","#ffffff","#8395a7"],edge:"#475260",depth:"#202936",texture:"metal"},
  silver:{label:"Silver",category:"Metal",colors:["#f9fcff","#a9b5c2","#ffffff","#778391","#dfe8f2"],edge:"#677585",depth:"#394450",texture:"metal"},
  fire:{label:"Fire",category:"Energia",colors:["#fff3a0","#ffad12","#f3440a","#9e1508","#ffd343"],edge:"#a72c08",depth:"#611509",texture:"fire"},
  fireIllustrated:{label:"Fogo ilustrado",category:"Energia",colors:["#fff23b","#ff8a00","#e5280a","#8c1209"],edge:"#ffcf30",depth:"#69140b",texture:"fire"},
  fireNeon:{label:"Fogo neon",category:"Energia",colors:["#fff3c5","#ff8b24","#ff2e08","#ad1200"],edge:"#ffad30",depth:"#9d1d0a",texture:"fire"},
  fireTorch:{label:"Fogueira",category:"Energia",colors:["#fffde1","#ffd64e","#ff7818","#bb2408"],edge:"#f36a10",depth:"#721a08",texture:"fire"},
  fireEmbers:{label:"Brasas",category:"Energia",colors:["#ffdb9e","#ff5716","#9d160b","#31120e"],edge:"#f34011",depth:"#4e130e",texture:"fire"},
  fireBlue:{label:"Fogo azul",category:"Energia",colors:["#e4ffff","#68eaff","#138bff","#3438b9"],edge:"#4bbcff",depth:"#163273",texture:"fire"},
  fireLava:{label:"Lava incandescente",category:"Energia",colors:["#fff4a3","#ff9a19","#e73709","#48120a"],edge:"#f05b15",depth:"#42150d",texture:"fire"},
  volcano:{label:"Vulcano",category:"Energia",colors:["#ffdc73","#ff5812","#6e180d","#261110","#e7430b"],edge:"#de521e",depth:"#39130e",texture:"fire"},
  ice:{label:"Frozen",category:"Cristal",colors:["#f5ffff","#a5edff","#329cd1","#e0fcff","#4fa5d8"],edge:"#5bc1e5",depth:"#175a89",texture:"ice"},
  holographic:{label:"Holographic",category:"Cristal",colors:["#ff8deb","#8aeaff","#b9a1ff","#f8a7e9","#a2ffe3"],edge:"#8568d2",depth:"#4c347d",texture:"film"},
  neon:{label:"Neon",category:"Energia",colors:["#e0ffff","#20f9f0","#02a6f0","#bdfcff"],edge:"#00a4c8",depth:"#006384",texture:"neon"},
  amethyst:{label:"Amethyst",category:"Cristal",colors:["#f0c6ff","#a453e5","#f8daff","#63249a","#bf7fff"],edge:"#7030ad",depth:"#3d175c",texture:"ice"},
  emerald:{label:"Emerald",category:"Cristal",colors:["#d5ffbf","#42d879","#08764a","#9fffc7"],edge:"#147b45",depth:"#10472e",texture:"ice"},
  copper:{label:"Copper",category:"Metal",colors:["#ffe0aa","#c56b38","#ffd1a0","#783511","#e38c50"],edge:"#8b451f",depth:"#532a18",texture:"metal"},
  obsidian:{label:"Obsidian",category:"Cristal",colors:["#b8a5df","#392d52","#100d1b","#77698e"],edge:"#4a3b63",depth:"#191321",texture:"ice"},
  candy:{label:"Candy",category:"Cor",colors:["#fff4ff","#ff84c6","#e83391","#ffc7ea"],edge:"#bd3f89",depth:"#80245b",texture:"smooth"},
  galaxy:{label:"Galaxy",category:"Energia",colors:["#a5c8ff","#6555c2","#240e50","#ef76d9","#98d8ff"],edge:"#6640ad",depth:"#26134f",texture:"space"},
  bronze:{label:"Bronze",category:"Metal",colors:["#ffe2a7","#ae7030","#e2a858","#68401a"],edge:"#724418",depth:"#47290e",texture:"metal"},
  prism:{label:"Prism",category:"Cor",colors:["#ff8a9c","#ffdd7e","#8af7b4","#74cfff","#c08bff"],edge:"#6e7ab5",depth:"#414577",texture:"film"}
};
// Variant IDs are stable and backwards compatible. Their visual geometry is
// produced by the family renderer; native Roblox receives a safe color fallback.
export const GRAPHY_MATERIALS:Record<GraphyMaterialId,Material>={...GRAPHY_BASE_MATERIALS} as Record<GraphyMaterialId,Material>;
for(const base of GRAPHY_BASE_IDS)for(const slot of graphySlotsForBase(base)){
  const m=GRAPHY_BASE_MATERIALS[base];
  GRAPHY_MATERIALS[graphyVariantId(base,slot)]={...m,label:m.label+" · "+graphyVariantName(base,slot)};
}
export const GRAPHY_FONTS = ["GothamBlack","GothamBold","Gotham","SourceSansBold","SourceSans","Bangers","Arcade","SciFi","Antique","Fantasy","Code","Cartoon","Bodoni","Garamond","PatrickHand","PermanentMarker"] as const;

const color=(hex:string)=>({type:"Color3" as const,r:parseInt(hex.slice(1,3),16)/255,g:parseInt(hex.slice(3,5),16)/255,b:parseInt(hex.slice(5,7),16)/255});
const prefix="__GraphyText";

/** A generated Graphy gradient belongs to the text, not the preview's GUI fill.
 * Ordinary user-created UIGradients still retain their native behavior.
 */
export function isGraphyTextGradient(node: UiNode, gradient: UiNode | undefined): boolean {
  return Boolean(node.editorData?.graphyText && gradient?.className === "UIGradient" &&
    gradient.name === prefix + "Gradient");
}

function materialChildId(kind:string, id:string) {
  let hash=2166136261;
  for (const char of id) hash=Math.imul(hash ^ char.charCodeAt(0),16777619);
  return prefix+"-"+kind+"-"+(hash>>>0).toString(36)+"-"+id.slice(0,60);
}

/** Native UIGradient and contextual UIStroke remain editable after Roblox export. */
export function applyGraphyMaterial(node:UiNode, id:GraphyMaterialId|null):UiNode {
  if (!["TextLabel","TextButton","TextBox"].includes(node.className)) throw new Error("Selecione um elemento de texto.");
  const children=node.children.filter(child=>!node.editorData?.graphyText ||
    !((child.className==="UIGradient" && child.name===prefix+"Gradient") ||
      (child.className==="UIStroke" && child.name===prefix+"Stroke")));
  if (!id) {
    const original=node.editorData?.graphyText?.originalColor;
    const editorData={...node.editorData};
    delete editorData.graphyText;
    return {...node,children,editorData,properties:{...node.properties,TextColor3:original ?? color("#ffffff")}};
  }
  if (children.some(child=>child.className==="UIGradient" && child.properties.Enabled!==false) ||
      children.some(child=>child.className==="UIStroke" && child.properties.Enabled!==false &&
        (child.properties.ApplyStrokeMode as {value?:string}|undefined)?.value!=="Border")) {
    throw new Error("Desative o gradiente ou contorno de texto existente antes de aplicar um material.");
  }
  const material=GRAPHY_MATERIALS[id];
  const gradient=createNodeForClass("UIGradient",materialChildId("gradient",node.id));
  const stroke=createNodeForClass("UIStroke",materialChildId("stroke",node.id));
  const original=node.editorData?.graphyText?.originalColor ??
    (node.properties.TextColor3 && typeof node.properties.TextColor3==="object" && node.properties.TextColor3.type==="Color3" ? node.properties.TextColor3 : color("#ffffff"));
  return {...node,properties:{...node.properties,TextColor3:color("#ffffff")},
    editorData:{...node.editorData,graphyText:{...node.editorData?.graphyText,material:id,originalColor:original}},
    children:[...children,
      {...gradient,name:prefix+"Gradient",properties:{...gradient.properties,Enabled:true,Rotation:90,
        Color:{type:"ColorSequence",keypoints:material.colors.map((hex,i)=>{
          const c=color(hex);return {time:i/(material.colors.length-1),color:{r:c.r,g:c.g,b:c.b}};
        })},Transparency:{type:"NumberSequence",keypoints:[{time:0,value:0,envelope:0},{time:1,value:0,envelope:0}]}}},
      {...stroke,name:prefix+"Stroke",properties:{...stroke.properties,Enabled:true,Color:color(material.edge),Thickness:1.5,
        ApplyStrokeMode:{type:"EnumItem",enumType:"ApplyStrokeMode",value:"Contextual"}}}
    ]};
}

/** Each material stores its settings independently. Reset removes only the
 * active preset override, leaving its siblings untouched. */
export function updateGraphyVariantOptions(node:UiNode,id:GraphyMaterialId,options:GraphyVariantOptions|null):UiNode {
  const graphy=node.editorData?.graphyText;
  if(!graphy || graphy.material!==id) return node;
  const variantOptions={...graphy.variantOptions};
  if(options===null)delete variantOptions[id];
  else {
    const parsed=GraphyVariantOptionsSchema.parse(options);
    if(parsed.form!==undefined&&!graphyHasLegacy(splitGraphyMaterial(id).base)&&graphyIsLegacySlot(parsed.form))throw new Error("Este material não possui construções anteriores.");
    variantOptions[id]=parsed;
  }
  return {...node,editorData:{...node.editorData,graphyText:{...graphy,variantOptions:Object.keys(variantOptions).length?variantOptions:undefined}}};
}

export function replaceGraphyNode(root:UiNode, updated:UiNode):UiNode {
  if (root.id===updated.id) return updated;
  return {...root,children:root.children.map(child=>replaceGraphyNode(child,updated))};
}

export function graphyFontCss(font:string) {
  const family = /Code|Mono|Arcade|Michroma/.test(font) ? "monospace" :
    /Bodoni|Garamond|Antique|Fantasy|Merriweather|Gotisch|Fondamento|Elite/.test(font) ? "Georgia, serif" :
    /Hand|Marker|Flower|Amatic|Kalam/.test(font) ? "cursive" : "system-ui, sans-serif";
  return {fontFamily:family,fontWeight:/Black|ExtraBold|Bangers|Creepster|LuckiestGuy|FredokaOne/.test(font)?900:/Bold|Oswald/.test(font)?700:/Medium|Semibold/.test(font)?500:400,
    fontStyle:(/Italic|Bangers|Creepster|Sarpanch/.test(font)?"italic":"normal") as "italic"|"normal"};
}
