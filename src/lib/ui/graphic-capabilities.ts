import type { UiNode } from "./schema";
import { appearanceBakingReasons, requiresBakedAppearance } from "./graphic-appearance-preview";
import { canBakeGraphicAppearance } from "./graphic-appearance-compiler";

export type GraphicCompilationStrategy = "native" | "procedural" | "rasterized";
export type GraphicFeature = "stroke" | "vector" | "shadow" | "backdrop-blur" | "fill" | "compositing" | "mask" | "filter";

export interface GraphicCompilationDecision {
  feature: GraphicFeature;
  strategy: GraphicCompilationStrategy;
  target: string;
  caveat?: string;
}

/**
 * Single capability map for authoring diagnostics and export decisions.
 * Only capabilities confirmed by Roblox API reference are described as native.
 * Patterned strokes remain script-generated because UIStroke has no dash pattern.
 */
export function planGraphicCompilation(node: UiNode): GraphicCompilationDecision[] {
  const decisions: GraphicCompilationDecision[] = [];
  const appearance = node.editorData?.graphicAppearance;
  if (appearance) {
    if (requiresBakedAppearance(appearance)) {
      if (canBakeGraphicAppearance(node)) {
        decisions.push({ feature: "compositing", strategy: "rasterized", target: "PNG do efeito com elemento Roblox preservado",
          caveat: appearanceBakingReasons(appearance).join(", ") });
      } else {
        decisions.push({ feature: "compositing", strategy: "native", target: "TextBox nativo sem camada extra",
          caveat: "Efeitos rasterizados indisponíveis para caixas de texto editáveis, preservando cursor e seleção." });
      }
    } else if (appearance.fills.length) {
      decisions.push({ feature: "fill", strategy: "native", target: appearance.fills[0].kind === "linear" ? "UIGradient" : "BackgroundColor3" });
    }
    if (appearance.clipChildren) decisions.push({ feature: "mask", strategy: "native", target: "ClipsDescendants" });
  }
  if (node.editorData?.vectorShape) {
    decisions.push({ feature: "vector", strategy: "rasterized", target: "PNG transparente em ImageLabel",
      caveat: "Traçado e geometria vetorial continuam editáveis no Roforge." });
  } else {
    const stroke = node.editorData?.graphicStroke;
    const hasManualStroke = node.children.some(child =>
      child.className === "UIStroke" && child.name !== "__RoforgeGlowStroke" && child.properties.Enabled !== false);
    if (stroke && stroke.width > 0 && !hasManualStroke && node.properties.Position && node.properties.Size) {
      if (stroke.style === "solid") {
        decisions.push({ feature: "stroke", strategy: "native", target: "UIStroke" });
      } else {
        decisions.push({ feature: "stroke", strategy: "procedural", target: "Frame + Luau responsivo",
          ...(node.children.some(child => child.className === "UICorner") ?
            { caveat: "Cantos arredondados são aproximados por arestas retas." } : {}) });
      }
    }
  }
  if (node.children.some(child => child.className === "UIShadow" && child.properties.Enabled !== false)) {
    decisions.push({ feature: "shadow", strategy: "native", target: "UIShadow" });
  }
  if (node.children.some(child => child.className === "UIBlur" && child.properties.Enabled !== false)) {
    decisions.push({ feature: "backdrop-blur", strategy: "native", target: "UIBlur",
      caveat: "Recurso beta do Roblox Studio em dezembro de 2026; compatibilidade em jogos publicados não garantida." });
  }
  return decisions;
}
