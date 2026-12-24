import { defaultGraphicAppearance, GraphicAppearanceSchema, type GraphicAppearance, type GraphicFill } from "./graphic-appearance";

import { GRAPHIC_EFFECT_COLLECTIONS, type EffectPreset } from "./graphic-effect-collections";

type Stop = [number, string, number?];
const stops = (values: Stop[]) => values.map(([at, color, opacity = 1]) => ({ at, color, opacity }));
const linear = (angle: number, values: Stop[]): GraphicFill => ({ kind: "linear", angle, opacity: 1, stops: stops(values) });
const conic = (angle: number, values: Stop[]): GraphicFill => ({ kind: "conic", angle, opacity: 1, stops: stops(values) });

export const GRAPHIC_EFFECT_PRESETS: EffectPreset[] = [
  { id: "prism", label: "Prisma", family: "Holográfico", fills: [
    linear(120, [[0,"#613bff"],[0.23,"#23e9e1"],[0.43,"#f8ffad"],[0.62,"#ff70c8"],[0.8,"#627dff"],[1,"#613bff"]])
  ] },
  { id: "oil", label: "Óleo iridescente", family: "Holográfico", fills: [
    conic(35, [[0,"#154371"],[0.16,"#21e6c4"],[0.32,"#9c57f2"],[0.48,"#ff7c77"],[0.65,"#f7d966"],[0.83,"#27cde3"],[1,"#154371"]])
  ] },
  { id: "foil", label: "Folha metálica", family: "Holográfico", fills: [
    linear(145, [[0,"#263d6f"],[0.18,"#7ebcfc"],[0.32,"#f1faff"],[0.39,"#6287b1"],[0.52,"#a58bf2"],[0.63,"#ffe2fa"],[0.74,"#528b9a"],[1,"#263d6f"]])
  ] },
  { id: "aurora", label: "Aurora", family: "Holográfico", fills: [
    linear(25, [[0,"#14215b"],[0.28,"#6339b9"],[0.49,"#35e2d4"],[0.65,"#76ff9c"],[0.82,"#236ce0"],[1,"#14215b"]])
  ] },
  { id: "spectral", label: "Espectral", family: "Holográfico", fills: [
    linear(90, [[0,"#ff426c"],[0.17,"#ffad41"],[0.33,"#f6f971"],[0.5,"#4bf5a7"],[0.67,"#3cafff"],[0.83,"#9056ff"],[1,"#ff426c"]])
  ] },
  { id: "ice", label: "Cristal polar", family: "Holográfico", fills: [
    conic(60, [[0,"#153c78"],[0.2,"#73e8ff"],[0.34,"#f4ffff"],[0.48,"#5385db"],[0.65,"#c094ff"],[0.82,"#44dfd5"],[1,"#153c78"]])
  ] },
  { id: "glitch", label: "Glitch RGB", family: "Glitch", filters: [{ kind: "glitch", amount: 0.65, bands: 18, seed: 7 }], fills: [
    linear(90, [[0,"#102b42"],[0.22,"#29e8e0"],[0.46,"#db3be8"],[0.7,"#f3e1f7"],[1,"#102b42"]])
  ] },
  { id: "neon", label: "Neon", family: "Acabamentos", fills: [linear(90, [[0,"#101d42"],[1,"#235f9b"]])],
    filters: [{ kind: "glow", color: "#38d9ff", radius: 12, strength: 0.8 }] },
  { id: "metal", label: "Metal em relevo", family: "Acabamentos", fills: [linear(145, [[0,"#363d48"],[0.38,"#f2f5fa"],[0.55,"#727c8c"],[1,"#282e38"]])],
    filters: [{ kind: "bevel", depth: 5, highlight: "#ffffff", shadow: "#222936", angle: 45 }] },
  { id: "film", label: "Grão de filme", family: "Acabamentos", fills: [linear(90, [[0,"#433d37"],[1,"#9a8a74"]])],
    filters: [{ kind: "grain", amount: 0.65, scale: 2 }] },
  { id: "soft", label: "Desfoque suave", family: "Acabamentos", fills: [linear(90, [[0,"#4968bb"],[1,"#7bcbd9"]])],
    filters: [{ kind: "blur", radius: 4 }] },
  ...GRAPHIC_EFFECT_COLLECTIONS
];

export function applyGraphicEffectPreset(previous: GraphicAppearance | undefined, id: string): GraphicAppearance {
  const preset = GRAPHIC_EFFECT_PRESETS.find(item => item.id === id);
  if (!preset) throw new Error("Efeito desconhecido.");
  const base = previous ?? defaultGraphicAppearance();
  return GraphicAppearanceSchema.parse({
    ...base, fills: preset.fills,
    filters: preset.filters ?? []
  });
}
