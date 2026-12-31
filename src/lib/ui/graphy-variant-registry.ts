import { graphyHasLegacy, graphyIsLegacySlot, graphyStudySlot, type GraphyBaseMaterialId, type GraphyVariantSlot } from "./graphy-text-types";
import { graphyVariantName as legacyVariantName } from "./graphy-legacy-registry";
export type GraphyFamily="fire"|"wax"|"water"|"bubble"|"smoke"|"metal"|"gem"|"nature"|"botany"|"optics"|"mud"|"ice"|"cosmic";
const families:Record<GraphyBaseMaterialId,GraphyFamily>={
  fire:"fire",volcano:"fire",fireIllustrated:"fire",fireNeon:"fire",fireTorch:"fire",fireEmbers:"fire",fireBlue:"fire",fireLava:"fire",
  candleWax:"wax",water:"water",waterDrops:"water",waterSplash:"water",waterWave:"water",
  soapBubble:"bubble",soapFoam:"bubble",soapLetter:"bubble",smoke:"smoke",
  gold:"metal",chrome:"metal",silver:"metal",copper:"metal",bronze:"metal",
  ice:"ice",mud:"mud",space:"cosmic",spaceTime:"cosmic",amethyst:"gem",emerald:"gem",obsidian:"gem",
  earth:"nature",wood:"nature",stone:"nature",sand:"nature",
  plantVines:"botany",plantBranches:"botany",plantFlowers:"botany",plantHedge:"botany",plantMoss:"botany",plantRoots:"botany",
  holographic:"optics",neon:"optics",candy:"optics",galaxy:"cosmic",prism:"optics",stellar:"optics",electric:"optics"
};
export const graphyFamily=(base:GraphyBaseMaterialId)=>families[base];
type Names=readonly [string,string,string,string,string,string];
const familyNames:Record<GraphyFamily,Names>={
 mud:["Argila amassada","Barro em torrões","Lama revolvida","Lodo escorrente","Lama ressecada","Lama sedimentar"],
 ice:["Gelo vítreo","Gelo facetado","Geada dendrítica","Gelo glacial","Gelo trincado","Estalactites de gelo"],
 cosmic:["Espiral","Anel gravitacional","Nuvem estelar","Lente cósmica","Órbita","Rastro temporal"],
 fire:["Chama de vela","Fogueira turbulenta","Fita ao vento","Contorno de chama","Jato de maçarico","Chama em gancho"],
 wax:["Parafina firme","Cera derretida","Cera de abelha","Cera talhada","Lacre em baixo-relevo","Cera perolada dobrada"],
 water:["Filete contínuo","Onda com cristas","Jato rompido","Lâmina perfurada","Redemoinho","Meniscos pendentes"],
 bubble:["Película fina","Película inflada","Filme iridescente curvo","Membrana tensionada","Filme drenado","Lente lateral"],
 smoke:["Pluma laminar","Vórtice recirculante","Nuvens densas","Névoa horizontal","Espirais ascendentes","Filamentos dissipados"],
 metal:["Polido","Escovado","Martelado","Gravado","Fundido bruto","Lapidado"],
 gem:["Corte em degraus","Lapidação brilhante","Mineral bruto","Cabochão","Fissuras foscas","Drusa"],
 nature:["Veios largos","Estratos","Fraturas","Grão fino","Relevo erodido","Camadas curvas"],
 botany:["Crescimento aberto","Ramificação densa","Caule sinuoso","Folhagem compacta","Crescimento lateral","Relevo orgânico"],
 optics:["Reflexo amplo","Fluxo angular","Brilho recortado","Camadas internas","Dispersão","Pulso luminoso"]
};
const special:Partial<Record<GraphyBaseMaterialId,Names>>={
  volcano:["Brecha incandescente","Magma em rolagem","Basalto vesicular","Estratos de lava","Rios de lava","Escória angular"],
  fireLava:["Brecha incandescente","Magma em rolagem","Basalto vesicular","Estratos de lava","Rios de lava","Escória angular"],
  fireEmbers:["Fragmentos em brasa","Brasa rolante","Carvão poroso","Camadas de brasa","Fissuras quentes","Escória angular"],
  holographic:["Folha amarrotada","Rede de difração","Filme ondulado","Opala","Lenticular","Película tensionada"],
  neon:["Tubo de gás","Duplo tubo","Filamento","Letreiro flexível","Néon torcido","Néon de vidro"],
  candy:["Fita de açúcar","Cristais de açúcar","Bala vítrea","Espiral","Bala puxada","Caramelo"],
  galaxy:["Espiral de braços finos","Espiral barrada","Elíptica de halo","Anel de formação estelar","Interação de marés","Galáxia irregular"],
  space:["Campo profundo","Nebulosa volumétrica","Campo de asteroides","Anel orbital","Cortina auroral","Constelação"],
  spaceTime:["Lente gravitacional","Túnel de espaço-tempo","Malha espaço-temporal","Ecos temporais","Ondas gravitacionais","Cone de luz"],
  prism:["Cristal lapidado","Pirâmides","Lâminas","Facetas curvas","Prisma estriado","Cristal dispersivo"],
  stellar:["Fotosfera","Gigante vermelha","Estrela azul","Proeminências","Filamentos","Superfície convectiva"],
  electric:["Ramo","Descarga","Arco","Relâmpago","Faíscas canalizadas","Plasma"],
  mud:["Argila amassada","Barro em torrões","Lama revolvida","Lodo escorrente","Lama ressecada","Lama sedimentar"],
  ice:["Gelo vítreo","Gelo facetado","Geada dendrítica","Gelo glacial","Gelo trincado","Estalactites de gelo"],
  earth:["Solo úmido","Torrões","Terra seca","Sedimento","Argila","Solo fraturado"],
  wood:["Veios ondulados","Nó profundo","Corte radial","Corte tangencial","Madeira rugosa","Madeira polida"],
  stone:["Placa estratificada","Granito","Basalto","Fenda conchoidal","Rocha erodida","Pedra lascada"],
  sand:["Duna suave","Ondas de vento","Areia compacta","Grão grosso","Cristais finos","Sedimento úmido"]
};
export const graphyVariantName=(base:GraphyBaseMaterialId,slot:GraphyVariantSlot)=>{
  if(graphyHasLegacy(base)&&graphyIsLegacySlot(slot))return legacyVariantName(base,slot);
  const name=(special[base]??familyNames[families[base]])[graphyStudySlot(slot)-1];
  // Some studied materials share a conventional name (e.g. "Polido") with
  // a previous preset, but their actual construction and stored ID differ.
  // Keep the old label byte-identical and distinguish the new recipe.
  if(graphyHasLegacy(base)&&([1,2,3,4,5,6] as const).some(n=>legacyVariantName(base,n)===name))return name+" — nova construção";
  return name;
};
