import type { UiNode } from "./schema";
import type { RobloxPropertyValue } from "./roblox-values";
import { canBakeGraphicAppearance, bakedGraphicTextOverlay } from "./graphic-appearance-compiler";

/**
 * Browser geometry for documented Roblox UIStroke / UICorner properties.
 * Sources:
 * https://create.roblox.com/docs/ui/appearance-modifiers
 * https://devforum.roblox.com/t/full-release-uistroke-improvements-scaling-offsets-and-more/3958036
 * The preview is a browser approximation; native Studio rendering remains authoritative.
 */
export type CornerRadii = { topLeft: number; topRight: number; bottomRight: number; bottomLeft: number };
export type StrokeGeometry = {
  thickness: number;
  outward: number;
  join: "round" | "bevel" | "miter";
  path: string;
};

function enumValue(value: RobloxPropertyValue | undefined, fallback: string): string {
  return typeof value === "object" && value.type === "EnumItem" ? value.value : fallback;
}

function udimPixels(value: RobloxPropertyValue | undefined, minSide: number, fallback = 0): number {
  return typeof value === "object" && value.type === "UDim"
    ? value.scale * minSide + value.offset : fallback;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function cornerRadii(corner: UiNode | undefined, width: number, height: number): CornerRadii {
  const minSide = Math.max(0, Math.min(width, height));
  // Roblox UICorner defaults to UDim.new(0, 8).
  const radius = (name: string) => clamp(udimPixels(corner?.properties[name] ?? corner?.properties.CornerRadius, minSide, 8), 0, minSide / 2);
  return {
    topLeft: radius("TopLeftRadius"),
    topRight: radius("TopRightRadius"),
    bottomRight: radius("BottomRightRadius"),
    bottomLeft: radius("BottomLeftRadius")
  };
}

export function roundedRectPath(width: number, height: number, radii: CornerRadii, outward = 0): string {
  const x = -outward;
  const y = -outward;
  const w = Math.max(0, width + 2 * outward);
  const h = Math.max(0, height + 2 * outward);
  const maxRadius = Math.min(w, h) / 2;
  // A square parent must remain square when its stroke moves outward.
  // Only a pre-existing UICorner arc gains radius from the offset.
  const adjustedRadius = (radius: number) => radius > 0 ? clamp(radius + outward, 0, maxRadius) : 0;
  const tl = adjustedRadius(radii.topLeft);
  const tr = adjustedRadius(radii.topRight);
  const br = adjustedRadius(radii.bottomRight);
  const bl = adjustedRadius(radii.bottomLeft);
  // Zero-radius corners need direct path segment junctions, otherwise SVG's
  // degenerate A 0 0 arcs can suppress the Miter/Bevel join.
  return [
    "M", x + tl, y,
    "H", x + w - tr,
    ...(tr > 0 ? ["A", tr, tr, 0, 0, 1, x + w, y + tr] : []),
    "V", y + h - br,
    ...(br > 0 ? ["A", br, br, 0, 0, 1, x + w - br, y + h] : []),
    "H", x + bl,
    ...(bl > 0 ? ["A", bl, bl, 0, 0, 1, x, y + h - bl] : []),
    "V", y + tl,
    ...(tl > 0 ? ["A", tl, tl, 0, 0, 1, x + tl, y] : []),
    "Z"
  ].join(" ");
}

export function strokeGeometry(stroke: UiNode, corner: UiNode | undefined, width: number, height: number): StrokeGeometry {
  const minSide = Math.max(0, Math.min(width, height));
  const rawThickness = typeof stroke.properties.Thickness === "number" ? stroke.properties.Thickness : 1;
  const sizing = enumValue(stroke.properties.StrokeSizingMode, "FixedSize");
  const thickness = Math.max(0, sizing === "ScaledSize" ? rawThickness * minSide : rawThickness);
  const position = enumValue(stroke.properties.BorderStrokePosition, "Outer");
  const placement = position === "Inner" ? -thickness / 2 : position === "Center" ? 0 : thickness / 2;
  const offset = udimPixels(stroke.properties.BorderOffset, minSide);
  const outward = placement + offset;
  const join = corner ? "round" : enumValue(stroke.properties.LineJoinMode, "Round").toLowerCase();
  return {
    thickness,
    outward,
    join: join === "miter" || join === "bevel" ? join : "round",
    path: roundedRectPath(width, height, corner ? cornerRadii(corner, width, height) :
      { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 }, outward)
  };
}

export function isBorderStroke(stroke: UiNode, isText: boolean): boolean {
  if (stroke.properties.Enabled === false) return false;
  return !isText || enumValue(stroke.properties.ApplyStrokeMode, "Contextual") === "Border";
}

export function legacyBorderOutward(mode: string, thickness: number): number {
  return mode === "Inset" ? -thickness / 2 : mode === "Middle" ? 0 : thickness / 2;
}

/** CornerRadius is a non-replicated convenience setter, not a saved RBXMX field. */
export function studioProperties(node: UiNode): Record<string, RobloxPropertyValue> {
  const properties = { ...node.properties };
  if (node.editorData?.graphicStroke?.width && !node.editorData.vectorShape &&
      !node.children.some(child => child.className === "UIStroke" && child.name !== "__RoforgeGlowStroke" && child.properties.Enabled !== false)) {
    properties.BorderSizePixel = 0; // Avoid a duplicate legacy Roblox border.
  }
  const appearance = node.editorData?.graphicAppearance;
  if (appearance && !node.editorData?.vectorShape) {
    if (appearance.clipChildren) properties.ClipsDescendants = true;
    if (canBakeGraphicAppearance(node)) {
      // Only the effect is rasterized; keep the input/button as a real GuiObject.
      properties.BackgroundTransparency = 1;
      if (bakedGraphicTextOverlay(node)) { properties.TextTransparency = 1; properties.TextStrokeTransparency = 1; }
    } else if (appearance.fills.length === 1) {
      const fill = appearance.fills[0];
      if (fill.kind === "solid") {
        const rgb = (i: number) => parseInt(fill.color.slice(i, i + 2), 16) / 255;
        properties.BackgroundColor3 = { type: "Color3", r: rgb(1), g: rgb(3), b: rgb(5) };
        properties.BackgroundTransparency = 1 - fill.opacity * appearance.opacity;
      } else if (fill.kind === "linear") {
        properties.BackgroundColor3 = { type: "Color3", r: 1, g: 1, b: 1 };
        properties.BackgroundTransparency = 0;
      }
    }
  }
  if (node.className !== "UICorner") return properties;
  const shorthand = properties.CornerRadius;
  if (shorthand && typeof shorthand === "object" && shorthand.type === "UDim") {
    for (const name of ["TopLeftRadius", "TopRightRadius", "BottomRightRadius", "BottomLeftRadius"]) {
      if (properties[name] === undefined) properties[name] = shorthand;
    }
  }
  delete properties.CornerRadius;
  return properties;
}
