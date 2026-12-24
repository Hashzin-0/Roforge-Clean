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
