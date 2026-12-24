import type { GraphicAppearance, GraphicFill } from "./graphic-appearance";
import type { CSSProperties } from "react";
import type { UiNode } from "./schema";
import { maskPreviewImage } from "./graphic-mask-path";

function rgba(hex: string, alpha = 1): string {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${rgb.join(",")},${alpha})`;
}
function stops(fill: Extract<GraphicFill, { kind: "linear" | "radial" | "conic" }>): string {
  return fill.stops.map(stop => `${rgba(stop.color, stop.opacity)} ${Math.round(stop.at * 10000) / 100}%`).join(", ");
}
export function fillCss(fill: GraphicFill): string {
  if (fill.kind === "solid") return `linear-gradient(${rgba(fill.color, fill.opacity)},${rgba(fill.color, fill.opacity)})`;
  if (fill.kind === "linear") return `linear-gradient(${fill.angle}deg,${stops(fill)})`;
  if (fill.kind === "radial") return `radial-gradient(circle at ${fill.centerX * 100}% ${fill.centerY * 100}%,${stops(fill)})`;
  if (fill.kind === "conic") return `conic-gradient(from ${fill.angle}deg,${stops(fill)})`;
  const gap = Math.max(2, fill.spacing);
  const top = rgba(fill.color, fill.opacity);
  if (fill.pattern === "dots") return `radial-gradient(circle,${top} 1px,transparent 1.5px) 0 0/${gap}px ${gap}px,${fill.background}`;
  if (fill.pattern === "lines") return `repeating-linear-gradient(90deg,${top} 0 1px,${fill.background} 1px ${gap}px)`;
  if (fill.pattern === "grid") return `linear-gradient(to right,${top} 1px,transparent 1px) 0 0/${gap}px ${gap}px,linear-gradient(to bottom,${top} 1px,${fill.background} 1px) 0 0/${gap}px ${gap}px`;
  if (fill.pattern === "checker") return `conic-gradient(${top} 25%,${fill.background} 0 50%,${top} 0 75%,${fill.background} 0) 0 0/${gap * 2}px ${gap * 2}px`;
  // A stable, tileable visual approximation of grain, without a procedural image.
  return `radial-gradient(circle,${top} .5px,transparent 1px) 0 0/${Math.max(2, gap / 2)}px ${Math.max(2, gap / 2)}px,${fill.background}`;
}
export function previewGraphicAppearance(appearance: GraphicAppearance | undefined, alphaSource?: string, nativeBackground?: string): CSSProperties {
  if (!appearance) return {};
  const layers = appearance.fills.map(fillCss);
  const filter = appearance.filters.map(effect => {
    if (effect.kind === "blur") return `blur(${effect.radius}px)`;
    if (effect.kind === "glow") return `drop-shadow(0 0 ${effect.radius}px ${rgba(effect.color, effect.strength)})`;
    if (effect.kind === "glitch") return `contrast(${1 + effect.amount * 0.35}) saturate(${1 + effect.amount})`;
    if (effect.kind === "bevel") return `drop-shadow(1px 1px ${Math.max(1, effect.depth / 2)}px ${effect.shadow})`;
    return "";
  }).filter(Boolean).join(" ");
  return {
    ...(layers.length ? { background: layers.join(",") } : {}),
    ...(layers.length === 0 && appearance.filters.length && nativeBackground ? { backgroundColor: nativeBackground } : {}),
    opacity: appearance.opacity,
    ...(filter ? { filter } : {}),
    ...(appearance.blendMode !== "normal" ? { mixBlendMode: appearance.blendMode } : {}),
    ...(appearance.mask === "shape" && appearance.maskPath ? { maskImage: maskPreviewImage(appearance.maskPath), maskSize: "100% 100%", maskPosition: "center", maskRepeat: "no-repeat" } : {}),
    ...(appearance.mask === "alpha" && alphaSource?.startsWith("data:image/png;base64,") ? { maskImage: `url("${alphaSource}")`, maskSize: "100% 100%", maskPosition: "center", maskRepeat: "no-repeat" } : {}),
    ...(appearance.clipChildren ? { overflow: "hidden" as const } : {})
  };
}

export function requiresBakedAppearance(appearance: GraphicAppearance | undefined): boolean {
  return Boolean(appearance && (appearance.fills.some(fill => fill.kind !== "solid" && fill.kind !== "linear")
    || appearance.fills.length > 1 || appearance.filters.length > 0 || appearance.blendMode !== "normal"
    || appearance.mask !== "none"));
}
export function appearanceBakingReasons(appearance: GraphicAppearance | undefined): string[] {
  if (!appearance) return [];
  const reasons: string[] = [];
  if (appearance.fills.some(fill => fill.kind === "radial" || fill.kind === "conic" || fill.kind === "pattern")) reasons.push("preenchimento avançado");
  if (appearance.fills.length > 1) reasons.push("múltiplos preenchimentos");
  if (appearance.filters.length) reasons.push("filtros");
  if (appearance.blendMode !== "normal") reasons.push("modo de composição");
  if (appearance.mask !== "none") reasons.push("máscara");
  return reasons;
}

export function graphicAppearanceFor(node: UiNode): GraphicAppearance | undefined {
  return node.editorData?.graphicAppearance;
}

/** The preview must apply filter-only effects to the original native background. */
export function nativeGraphicBackground(node: UiNode): string | undefined {
  const color = node.properties.BackgroundColor3;
  if (!color || typeof color !== "object" || color.type !== "Color3") return undefined;
  const alpha = typeof node.properties.BackgroundTransparency === "number"
    ? Math.max(0, 1 - node.properties.BackgroundTransparency) : 1;
  return `rgba(${Math.round(color.r*255)},${Math.round(color.g*255)},${Math.round(color.b*255)},${alpha})`;
}
