import type { GraphicFill, GraphicFilter } from "./graphic-appearance";

export type EffectPreset = {
  id: string; label: string; family: string; fills: GraphicFill[]; filters?: GraphicFilter[];
};

type Stop = [number, string, number?];
const stops = (colors: Stop[]) => colors.map(([at, color, opacity = 1]) => ({ at, color, opacity }));
const linear = (angle: number, colors: Stop[]): GraphicFill => ({ kind: "linear", angle, opacity: 1, stops: stops(colors) });
const conic = (angle: number, colors: Stop[]): GraphicFill => ({ kind: "conic", angle, opacity: 1, stops: stops(colors) });
const radial = (colors: Stop[], centerX = 0.5, centerY = 0.5): GraphicFill =>
  ({ kind: "radial", centerX, centerY, opacity: 1, stops: stops(colors) });
const pattern = (pattern: Extract<GraphicFill, { kind: "pattern" }>["pattern"], color: string, background: string, spacing: number): GraphicFill =>
  ({ kind: "pattern", pattern, color, background, spacing, opacity: 1 });
const glow = (color: string, radius: number, strength = 0.8): GraphicFilter => ({ kind: "glow", color, radius, strength });
const grain = (amount: number, scale = 2): GraphicFilter => ({ kind: "grain", amount, scale });
const bevel = (highlight: string, shadow: string, depth: number, angle = 45): GraphicFilter =>
  ({ kind: "bevel", highlight, shadow, depth, angle });
const glitch = (amount: number, bands: number, seed: number): GraphicFilter => ({ kind: "glitch", amount, bands, seed });
const blur = (radius: number): GraphicFilter => ({ kind: "blur", radius });
const ramp = (dark: string, mid: string, light: string): Stop[] => [[0,dark],[0.48,mid],[0.72,light],[1,dark]];
const bands = (dark: string, mid: string, light: string): Stop[] =>
  [[0,dark],[0.18,mid],[0.28,light],[0.34,dark],[0.55,mid],[0.68,light],[0.76,mid],[1,dark]];

/** Each recipe uses editable fills and filters supported by the PNG compiler. */
const recipes: EffectPreset[] = [];
function add(id: string, label: string, family: string, fills: GraphicFill[], filters: GraphicFilter[] = []) {
  recipes.push({ id, label, family, fills, filters });
}

const iridescence: [string,string,string,string,string][] = [
  ["pearl","Madrepérola","#453d78","#8be1e5","#ffe0f4"],
  ["opal","Opala","#23445b","#66e6bd","#f9c4ff"],
  ["bismuth","Bismuto","#34246f","#24c6ff","#ffab58"],
  ["sunset","Pôr do sol","#512475","#ff6a91","#ffe586"],
  ["ultraviolet","Ultravioleta","#190847","#7a36ff","#fca0ff"],
  ["lagoon","Lagoa","#073e62","#00cdb6","#b8ffe7"],
  ["copper-rainbow","Cobre espectral","#653c50","#f79a62","#8df7dc"],
  ["moonstone","Pedra lunar","#1c3967","#76a9ff","#f4f0ff"]
];
for (const [id,label,dark,mid,light] of iridescence) {
  add("holo-"+id,label,"Holográfico",[conic(35, bands(dark,mid,light))]);
}

const glitches: [string,string,string,string,string,number,number][] = [
  ["vhs","Fita VHS","#22223d","#df56ac","#91eaff",0.45,32],
  ["crt","Monitor CRT","#10291c","#1daa68","#adffb9",0.35,48],
  ["signal","Sinal perdido","#121a30","#426cff","#fafaff",0.9,12],
  ["acid","Glitch ácido","#1c2530","#bbff00","#ecff7d",0.75,24],
  ["red","Interferência vermelha","#380e1c","#f83553","#ffc5a4",0.8,16],
  ["ice","Falha polar","#102c50","#23c3f1","#e4fbff",0.55,36],
  ["magenta","Canal magenta","#290c3c","#e348c8","#f9d2ff",0.7,21],
  ["amber","Terminal âmbar","#2d1907","#eb8f1e","#ffe5a3",0.6,40],
  ["mono","Ruído monocromático","#171717","#787878","#f1f1f1",0.95,10]
];
glitches.forEach(([id,label,dark,mid,light,amount,count], i) =>
  add("glitch-"+id,label,"Glitch",[linear(90,bands(dark,mid,light))],[glitch(amount,count,11+i*29)]));

const metals: [string,string,string,string,string][] = [
  ["gold","Ouro polido","#50300c","#c38b28","#fff0a0"],
  ["silver","Prata","#353f50","#a6b7ca","#f7fbff"],
  ["copper","Cobre","#552615","#bd7249","#ffcf9d"],
  ["titanium","Titânio","#282e3b","#707d91","#dce8f5"],
  ["bronze","Bronze","#42291a","#9e6331","#ebbc70"],
  ["chrome","Cromo","#1b2537","#7390aa","#ffffff"],
  ["obsidian","Obsidiana","#100f19","#34314b","#9c9bbd"],
  ["rose","Ouro rosé","#59303b","#c07d80","#ffe1d2"],
  ["steel","Aço escovado","#222c35","#657583","#c7d7e5"],
  ["gunmetal","Metal escuro","#10161c","#45525c","#9ba9b4"]
];
for (const [id,label,dark,mid,light] of metals) {
  add("metal-"+id,label,"Metais",[linear(145,bands(dark,mid,light))],[bevel(light,dark,3)]);
}

const lights: [string,string,string,string][] = [
  ["cyan","Neon ciano","#20dfff","#08304c"],["pink","Neon rosa","#ff4db8","#42113b"],
  ["lime","Neon lima","#a8ff32","#213b09"],["orange","Neon laranja","#ff8a21","#46200b"],
  ["violet","Neon violeta","#9d62ff","#28124c"],["red","Alarme vermelho","#ff324d","#420c18"],
  ["blue","Plasma azul","#4585ff","#102458"],["white","Luz fria","#e4f5ff","#354659"],
  ["gold","Luz dourada","#ffe15c","#50340c"],["mint","Luz menta","#4fffc0","#103e30"]
];
for (const [id,label,light,dark] of lights) {
  add("light-"+id,label,"Luz",[radial([[0,"#ffffff"],[0.2,light],[0.65,dark],[1,dark]],0.35,0.35)],[glow(light,14)]);
}

const glass: [string,string,string,string][] = [
  ["frost","Vidro fosco","#a4cbd8","#e8f7ff"],["smoke","Vidro fumê","#27303d","#9ca8b5"],
  ["emerald","Vidro esmeralda","#0c6949","#8effcf"],["sapphire","Vidro safira","#1447a0","#9dcfff"],
  ["rose","Vidro rosado","#973c69","#ffcae0"],["amber","Vidro âmbar","#a9510f","#ffda84"],
  ["lavender","Vidro lavanda","#6041a1","#d9c4ff"],["clear","Vidro cristalino","#5293a9","#e8ffff"]
];
for (const [id,label,dark,light] of glass) {
  add("glass-"+id,label,"Vidro",[linear(125,[[0,dark,0.6],[0.35,light,0.85],[0.43,"#ffffff",0.95],[0.5,dark,0.45],[1,light,0.65]])],
    id === "frost" ? [grain(0.28,2),blur(1)] : []);
}

const energy: [string,string,string,string,string][] = [
  ["fire","Fogo solar","#6a1009","#ff690d","#fff69a"],["lava","Lava","#320b15","#dd3810","#ffbb26"],
  ["electric","Eletricidade","#10205b","#367dff","#b7fbff"],["toxic","Ácido","#143707","#62d21b","#e1ff63"],
  ["void","Vazio","#0b061a","#531ba0","#c578ff"],["blood","Rubra","#310814","#ac1236","#ff6b65"],
  ["plasma","Plasma","#2d0750","#d128af","#ff9de5"],["nature","Vitalidade","#0b3925","#1aab68","#baff8c"],
  ["ice","Gelo","#174674","#3bbcec","#efffff"],["sand","Tempestade de areia","#62351d","#d7933c","#fff0bb"]
];
for (const [id,label,dark,mid,light] of energy) {
  add("energy-"+id,label,"Energia",[radial([[0,light],[0.32,mid],[0.7,dark],[1,"#10121b"]],0.5,0.3)],[glow(mid,8,0.55)]);
}

const patterns: [string,string,Extract<GraphicFill,{kind:"pattern"}>["pattern"],string,string,number][] = [
  ["grid","Grade técnica","grid","#4a9cbe","#142837",16],
  ["dots","Retícula fina","dots","#c8d6e2","#26323d",6],
  ["comic","Retícula de quadrinhos","dots","#ffdd59","#622432",12],
  ["checker","Xadrez","checker","#d9e2ee","#253348",12],
  ["lines","Linhas de terminal","lines","#66ff9a","#10251a",5],
  ["blueprint","Blueprint","grid","#7bcbff","#123c72",24],
  ["hazard","Faixas de alerta","lines","#ffbd27","#27211a",10],
  ["pixel","Pixel escuro","checker","#705590","#241c36",5],
  ["noise","Ruído digital","noise","#d1e0e8","#25323b",14],
  ["scan","Varredura","lines","#3ea2b8","#0a1c28",3],
  ["matrix","Matriz","grid","#23d874","#082315",8],
  ["paper","Papel pontilhado","dots","#a28c6b","#f2e9d4",9]
];
for (const [id,label,kind,color,bg,spacing] of patterns) {
  add("pattern-"+id,label,"Padrões",[pattern(kind,color,bg,spacing)]);
}

const surfaces: [string,string,string,string,number,number][] = [
  ["sandpaper","Lixa","#595248","#a99e86",0.9,1],["concrete","Concreto","#474d56","#9fa4ac",0.65,3],
  ["paper","Papel antigo","#ac8b54","#f7dfaa",0.4,2],["film","Película","#24222b","#797181",0.8,1],
  ["chalk","Giz","#425b52","#c2d4c9",0.7,4],["stone","Pedra","#41434a","#84858b",0.75,5],
  ["carbon","Carbono","#161a20","#404a59",0.5,2],["velvet","Veludo","#2d142e","#7f385f",0.3,4],
  ["parchment","Pergaminho","#987147","#e7c890",0.55,3],["dust","Poeira","#3e3331","#b9a49a",0.85,6]
];
for (const [id,label,dark,light,amount,scale] of surfaces) {
  add("surface-"+id,label,"Texturas",[linear(110,ramp(dark,light,light))],[grain(amount,scale)]);
}

const gradients: [string,string,string,string,string,number][] = [
  ["dawn","Amanhecer","#59346b","#f56e70","#ffd78a",20],
  ["ocean","Oceano","#06284d","#007ca8","#53eadb",90],
  ["forest","Floresta","#103d2c","#248552","#a8dc71",125],
  ["ember","Brasas","#491419","#e04821","#ffc45e",35],
  ["cosmic","Cósmico","#100f39","#6434ad","#e689f5",145],
  ["pastel","Pastel","#c7b8f2","#f4bad1","#b4f1e5",70],
  ["night","Noite","#071326","#1a3458","#6079b5",160],
  ["desert","Deserto","#7d452b","#d49550","#f5deb2",115],
  ["mint","Menta","#14604c","#55d8ae","#d3ffe9",45],
  ["berry","Frutas vermelhas","#481742","#c13f77","#ffa4ae",100]
];
for (const [id,label,dark,mid,light,angle] of gradients) {
  add("gradient-"+id,label,"Degradês",[linear(angle,[[0,dark],[0.52,mid],[1,light]])]);
}

const cinematic: [string,string,string,string,string][] = [
  ["horizon","Horizonte de fogo","#ff7624","#7d1609","#1c1029"],
  ["portal","Portal arcano","#9b5cff","#391178","#0a071d"],
  ["reactor","Reator","#38f5d1","#096572","#081c32"],
  ["flare","Fulgor solar","#fff0a4","#d75a13","#482016"],
  ["ice","Geada","#d5faff","#468bc5","#18294e"],
  ["alarm","Alarme industrial","#ffe84e","#b82c0b","#281b12"],
  ["ghost","Espectral sombrio","#a8ffdc","#277d70","#122c37"],
  ["space","Nebulosa","#f7a4ff","#6f37bb","#181035"]
];
for (const [id,label,light,mid,dark] of cinematic) {
  add("cinema-"+id,label,"Cinematográficos",[
    linear(120,[[0,light,0],[0.38,light,0.12],[0.5,light,0.7],[0.62,light,0.1],[1,light,0]]),
    radial([[0,light],[0.3,mid],[1,dark]],0.3,0.3)
  ],[glow(light,6,0.45)]);
}

export const GRAPHIC_EFFECT_COLLECTIONS: EffectPreset[] = recipes;
