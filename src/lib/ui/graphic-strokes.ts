import type { GraphicStroke, UiNode } from "./schema";
import { planGraphicCompilation } from "./graphic-capabilities";

export type StrokeStyle = GraphicStroke["style"];

export function strokeDashArray(style: StrokeStyle | undefined, width: number, dash = 12, gap = 6): string | undefined {
  if (!style || style === "solid" || width <= 0) return undefined;
  // Dot centres are separated by the supplied gap; round caps render the dots.
  return style === "dotted" ? `0.01 ${Math.max(width, gap)}` : `${dash} ${gap}`;
}

export function compiledGraphicStrokes(root: UiNode): Array<{ nodeId: string; stroke: GraphicStroke }> {
  const strokes: Array<{ nodeId: string; stroke: GraphicStroke }> = [];
  const visit = (node: UiNode) => {
    const stroke = node.editorData?.graphicStroke;
    if (stroke && planGraphicCompilation(node).some(decision =>
      decision.feature === "stroke" && decision.strategy === "procedural")) {
      strokes.push({ nodeId: node.id, stroke });
    }
    node.children.forEach(visit);
  };
  visit(root);
  return strokes;
}

export function strokeColor3(hex: string): { type: "Color3"; r: number; g: number; b: number } {
  return { type: "Color3", r: parseInt(hex.slice(1, 3), 16) / 255,
    g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 };
}

/** Native border decorations shared by the XML and Luau exporters. */
export function nativeGraphicStroke(node: UiNode) {
  const stroke = node.editorData?.graphicStroke;
  if (!stroke || stroke.width <= 0 || stroke.style !== "solid" || !node.properties.Position || !node.properties.Size || node.editorData?.vectorShape ||
      node.children.some(child => child.className === "UIStroke" && child.name !== "__RoforgeGlowStroke" && child.properties.Enabled !== false)) return undefined;
  const scaled = stroke.sizing === "scaled" && !!stroke.referenceSize;
  const properties = {
    Color: strokeColor3(stroke.gradient ? "#ffffff" : stroke.color),
    Thickness: scaled ? stroke.width / stroke.referenceSize! : stroke.width,
    Enabled: true,
    ApplyStrokeMode: { type: "EnumItem" as const, enumType: "ApplyStrokeMode", value: "Border" },
    BorderStrokePosition: { type: "EnumItem" as const, enumType: "BorderStrokePosition", value: "Inner" },
    ...(scaled ? { StrokeSizingMode: { type: "EnumItem" as const, enumType: "StrokeSizingMode", value: "ScaledSize" } } : {})
  };
  const gradient = stroke.gradient;
  const children = gradient ? [{
    className: "UIGradient", name: "__RoforgeStrokeGradient",
    properties: {
      Rotation: gradient.angle,
      Color: { type: "ColorSequence" as const, keypoints: gradient.stops.map(stop => {
        const { r, g, b } = strokeColor3(stop.color);
        return { time: stop.at, color: { r, g, b } };
      }) },
      Transparency: { type: "NumberSequence" as const, keypoints: gradient.stops.map(stop =>
        ({ time: stop.at, value: 1 - stop.opacity, envelope: 0 })) }
    }
  }] : [];
  return { className: "UIStroke", name: "__RoforgeGraphicStroke", properties, children };
}

export function graphicStrokeWidth(stroke: GraphicStroke, width: number, height: number): number {
  return stroke.sizing === "scaled" && stroke.referenceSize
    ? stroke.width * Math.min(width, height) / stroke.referenceSize : stroke.width;
}
