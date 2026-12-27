export const BRUSH_PRESETS = [
  ["soft", "Suave", "Pintura"], ["round", "Redondo", "Pintura"],
  ["splatter", "Respingo", "Pintura"], ["ink", "Nanquin", "Pintura"],
  ["chalk", "Giz", "Pintura"], ["watercolor", "Aquarela", "Pintura"],
  ["oil", "Óleo", "Pintura"], ["marker", "Marcador", "Pintura"],
  ["pencil", "Lápis", "Pintura"], ["charcoal", "Carvão", "Pintura"],
  ["feather", "Pena 🪶", "Ornamentos"], ["chain", "Corrente", "Ornamentos"],
  ["rope", "Corda", "Ornamentos"], ["stitch", "Costura", "Ornamentos"],
  ["ribbon", "Fita", "Ornamentos"], ["lace", "Renda", "Ornamentos"],
  ["leaf", "Folha", "Natureza"], ["petal", "Pétala", "Natureza"],
  ["grass", "Grama", "Natureza"], ["fur", "Pelagem", "Natureza"],
  ["flame", "Chama", "Natureza"], ["frost", "Cristal de gelo", "Natureza"],
  ["cloud", "Nuvem", "Natureza"], ["smoke", "Fumaça", "Natureza"],
  ["spark", "Faísca", "Efeitos"], ["star", "Estrela", "Efeitos"],
  ["lightning", "Raio", "Efeitos"], ["bubble", "Bolha", "Efeitos"],
  ["confetti", "Confete", "Efeitos"], ["glow", "Halo", "Efeitos"],
  ["halftone", "Halftone", "Padrões"], ["grid", "Grade", "Padrões"],
  ["circuit", "Circuito", "Padrões"], ["crack", "Rachadura", "Padrões"],
  ["scale", "Escama", "Padrões"], ["dots", "Pontilhado", "Padrões"]
] as const;
export type BuiltinBrushId = typeof BRUSH_PRESETS[number][0];
export type BrushPresetId = BuiltinBrushId | "custom";
export const BRUSH_VARIANTS = [
  { id: 0, name: "Clássica" }, { id: 1, name: "Fina" }, { id: 2, name: "Larga" },
  { id: 3, name: "Curva" }, { id: 4, name: "Detalhada" }
] as const;
export function selectedBrushVariants(selected: number[], count: number): number[] {
  const valid = [...new Set(selected)].filter(n => Number.isInteger(n) && n >= 0 && n < count);
  return valid.length ? valid : count > 0 ? [0] : [];
}

export type BrushBehavior = "object" | "chain" | "trim" | "line" | "texture" | "fill" | "lightning";
export const BRUSH_BEHAVIOR: Record<BrushPresetId, BrushBehavior> = {
  feather: "object", leaf: "object", petal: "object", flame: "object", frost: "object",
  star: "object", spark: "object", bubble: "object", confetti: "object", custom: "object",
  chain: "chain", rope: "trim", stitch: "trim", ribbon: "trim", lace: "trim", circuit: "trim",
  round: "line", ink: "line", marker: "line", oil: "line", pencil: "line",
  soft: "texture", splatter: "texture", chalk: "texture", watercolor: "texture", charcoal: "texture",
  grass: "texture", fur: "texture", cloud: "texture", smoke: "texture", glow: "texture",
  halftone: "fill", grid: "fill", scale: "fill", dots: "fill", crack: "fill",
  lightning: "lightning",
};
export const BRUSH_BEHAVIOR_TIP: Record<BrushBehavior, string> = {
  object: "Um carimbo por toque. Arraste para orientar, solte para colocar.",
  chain: "Arraste o percurso. Os elos se encaixam e seguem a curva.",
  trim: "Arraste o percurso para construir o acabamento.",
  line: "Trace uma linha contínua; a pressão controla a largura.",
  texture: "Pinte a textura. Espaçamento e dispersão mudam a aplicação.",
  fill: "Arraste para preencher uma área com o padrão.",
  lightning: "Trace o caminho principal; os ramos saem do traço.",
};
export function brushVariantName(preset: BrushPresetId, index: number): string {
  const names = preset === "chain" ? ["Oval", "Alongada", "Grumet", "Náutica", "Losango"] :
    preset === "feather" ? ["Clássica", "Fina", "Larga", "Curva", "Detalhada"] : undefined;
  return names?.[index] ?? BRUSH_VARIANTS[index]?.name ?? String(index + 1);
}
