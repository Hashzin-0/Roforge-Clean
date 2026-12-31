import type { GraphyLegacyBaseMaterialId, GraphyStudySlot } from "./graphy-text-types";
export type GraphyFamily="fire"|"wax"|"water"|"bubble"|"smoke"|"metal"|"gem"|"nature"|"botany"|"optics";
const families:Record<GraphyLegacyBaseMaterialId,GraphyFamily>={
  fire:"fire",volcano:"fire",fireIllustrated:"fire",fireNeon:"fire",fireTorch:"fire",fireEmbers:"fire",fireBlue:"fire",fireLava:"fire",
  candleWax:"wax",water:"water",waterDrops:"water",waterSplash:"water",waterWave:"water",
  soapBubble:"bubble",soapFoam:"bubble",soapLetter:"bubble",smoke:"smoke",
  gold:"metal",chrome:"metal",silver:"metal",copper:"metal",bronze:"metal",
  ice:"gem",amethyst:"gem",emerald:"gem",obsidian:"gem",
  earth:"nature",wood:"nature",stone:"nature",sand:"nature",
  plantVines:"botany",plantBranches:"botany",plantFlowers:"botany",plantHedge:"botany",plantMoss:"botany",plantRoots:"botany",
  holographic:"optics",neon:"optics",candy:"optics",galaxy:"optics",prism:"optics",stellar:"optics",electric:"optics"
};
export const graphyFamily=(base:GraphyLegacyBaseMaterialId)=>families[base];
type Names=readonly [string,string,string,string,string,string];
const familyNames:Record<GraphyFamily,Names>={
 fire:["Pluma concentrada","Vórtice","Vento lateral","Chama bifurcada","Combustão curta","Clarão"],
 wax:["Parafina firme","Cera derretida","Cera de abelha","Escorrimento cristalizado","Lacre moldado","Cera perolada"],
 water:["Filete contínuo","Onda longa","Jato rompido","Lâmina fluida","Redemoinho","Gota alongada"],
 bubble:["Película fina","Película espessa","Iridescência curva","Bolha tensionada","Drenagem","Reflexo lateral"],
 smoke:["Pluma lenta","Vórtice","Fumaça densa","Névoa fina","Espiral ascendente","Dissipação"],
 metal:["Polido","Escovado","Martelado","Gravado","Fundido bruto","Lapidado"],
 gem:["Corte em degraus","Lapidação brilhante","Mineral bruto","Cabochão","Fissuras foscas","Drusa"],
 nature:["Veios largos","Estratos","Fraturas","Grão fino","Relevo erodido","Camadas curvas"],
 botany:["Crescimento aberto","Ramificação densa","Caule sinuoso","Folhagem compacta","Crescimento lateral","Relevo orgânico"],
 optics:["Reflexo amplo","Fluxo angular","Brilho recortado","Camadas internas","Dispersão","Pulso luminoso"]
};
const special:Partial<Record<GraphyLegacyBaseMaterialId,Names>>={
  holographic:["Folha amarrotada","Rede de difração","Filme ondulado","Opala","Lenticular","Película tensionada"],
  neon:["Tubo de gás","Duplo tubo","Filamento","Letreiro flexível","Néon torcido","Néon de vidro"],
  candy:["Fita de açúcar","Cristais de açúcar","Bala vítrea","Espiral","Bala puxada","Caramelo"],
  galaxy:["Espiral","Barrada","Faixa de poeira","Nebulosa","Elíptica","Galáxia oblíqua"],
  prism:["Cristal lapidado","Pirâmides","Lâminas","Facetas curvas","Prisma estriado","Cristal dispersivo"],
  stellar:["Fotosfera","Gigante vermelha","Estrela azul","Proeminências","Filamentos","Superfície convectiva"],
  electric:["Ramo","Descarga","Arco","Relâmpago","Faíscas canalizadas","Plasma"],
  earth:["Solo úmido","Torrões","Terra seca","Sedimento","Argila","Solo fraturado"],
  wood:["Veios ondulados","Nó profundo","Corte radial","Corte tangencial","Madeira rugosa","Madeira polida"],
  stone:["Placa estratificada","Granito","Basalto","Fenda conchoidal","Rocha erodida","Pedra lascada"],
  sand:["Duna suave","Ondas de vento","Areia compacta","Grão grosso","Cristais finos","Sedimento úmido"]
};
export const graphyVariantName=(base:GraphyLegacyBaseMaterialId,slot:GraphyStudySlot)=>
  (special[base]??familyNames[families[base]])[slot-1];
