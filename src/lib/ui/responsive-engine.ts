import type { UiDocument, UiNode, UiResponsiveRule } from "./schema";
import type { RobloxPropertyValue } from "./roblox-values";
import { getComponentProperties } from "@/lib/registry/components";

export const DEVICE_PRESETS = [
  { id: "desktop", label: "Desktop · 960 × 540", width: 960, height: 540 },
  { id: "phone", label: "Telefone · 390 × 844", width: 390, height: 844 },
  { id: "tablet", label: "Tablet · 768 × 1024", width: 768, height: 1024 },
  { id: "wide", label: "Ultrawide · 1280 × 540", width: 1280, height: 540 }
] as const;

export const RESPONSIVE_PROPERTIES = ["Position", "Size", "AnchorPoint", "Visible"] as const;

export function matchingRules(rules: UiResponsiveRule[], width: number, height: number): UiResponsiveRule[] {
  return rules.filter((rule) => width >= rule.minWidth && width <= rule.maxWidth &&
    (rule.orientation === "any" || (rule.orientation === "portrait" ? height > width : width >= height)));
}

export function responsiveOverrides(
  doc: UiDocument, width: number, height: number
): Map<string, Partial<Record<(typeof RESPONSIVE_PROPERTIES)[number], RobloxPropertyValue>>> {
  const result = new Map<string, Partial<Record<(typeof RESPONSIVE_PROPERTIES)[number], RobloxPropertyValue>>>();
  for (const rule of matchingRules(activeResponsiveRules(doc), width, height)) {
    const current = result.get(rule.nodeId) ?? {};
    result.set(rule.nodeId, { ...current, ...rule.properties });
  }
  return result;
}

export function previewNode(node: UiNode, changes: Map<string, Partial<Record<(typeof RESPONSIVE_PROPERTIES)[number], RobloxPropertyValue>>>): UiNode {
  const overlay = changes.get(node.id);
  return {
    ...node,
    properties: overlay ? { ...node.properties, ...overlay } : node.properties,
    children: node.children.map((child) => previewNode(child, changes))
  };
}

export function supportedResponsiveProperty(className: string, property: string): boolean {
  return getComponentProperties(className).some((entry) => entry.name === property);
}

/** Convert authored offsets to proportional coordinates at the current parent size.
 * The visual rectangle and anchor are preserved at the reference viewport.
 */
export function makeNodeResponsive(node: UiNode, parent: { width: number; height: number }, constraintId: string): UiNode {
  const position = node.properties.Position;
  const size = node.properties.Size;
  if (!position || typeof position !== "object" || position.type !== "UDim2" ||
      !size || typeof size !== "object" || size.type !== "UDim2" ||
      !Number.isFinite(parent.width) || !Number.isFinite(parent.height) ||
      parent.width <= 0 || parent.height <= 0) return node;
  const proportional = (value: typeof position, width: number, height: number): RobloxPropertyValue => ({
    type: "UDim2",
    x: { scale: value.x.scale + value.x.offset / width, offset: 0 },
    y: { scale: value.y.scale + value.y.offset / height, offset: 0 }
  });
  const text = ["TextLabel", "TextButton", "TextBox"].includes(node.className);
  const properties = { ...node.properties, Position: proportional(position, parent.width, parent.height),
    Size: proportional(size, parent.width, parent.height),
    ...(text ? { TextScaled: true, TextWrapped: true } : {}) };
  const hasConstraint = node.children.some(child => child.className === "UITextSizeConstraint");
  const maxText = typeof node.properties.TextSize === "number" ? Math.max(10, Math.round(node.properties.TextSize)) : 32;
  return { ...node, properties, children: text && !hasConstraint ? [...node.children, {
    id: constraintId, className: "UITextSizeConstraint", name: "TextSizeConstraint",
    properties: { MinTextSize: 10, MaxTextSize: maxText }, children: []
  }] : node.children };
}

/** Each GuiObject opts out independently. Missing mode means automatic. */
export function setNodeResponsiveMode(node: UiNode, parent: { width: number; height: number }, mode: "auto" | "fixed"): UiNode {
  const position = node.properties.Position;
  const size = node.properties.Size;
  if (!position || typeof position !== "object" || position.type !== "UDim2" ||
      !size || typeof size !== "object" || size.type !== "UDim2" ||
      !Number.isFinite(parent.width) || !Number.isFinite(parent.height) || parent.width <= 0 || parent.height <= 0) return node;
  const convert = (value: typeof position): RobloxPropertyValue => mode === "auto" ? {
    type: "UDim2",
    x: { scale: value.x.scale + value.x.offset / parent.width, offset: 0 },
    y: { scale: value.y.scale + value.y.offset / parent.height, offset: 0 }
  } : {
    type: "UDim2",
    x: { scale: 0, offset: Math.round(value.x.scale * parent.width + value.x.offset) },
    y: { scale: 0, offset: Math.round(value.y.scale * parent.height + value.y.offset) }
  };
  const text = ["TextLabel", "TextButton", "TextBox"].includes(node.className);
  return { ...node, properties: { ...node.properties, Position: convert(position), Size: convert(size),
    ...(text ? { TextScaled: mode === "auto", ...(mode === "auto" ? { TextWrapped: true } : {}) } : {}) },
    editorData: { ...node.editorData, responsiveMode: mode } };
}

/** Resolve automatic coordinates using the same reference canvas as the editor.
 * Children opt out independently, including when their parent is fixed.
 */
export function normalizeResponsiveDocument(document: UiDocument): UiDocument {
  const visit = (node: UiNode, parent: { width: number; height: number }): UiNode => {
    const resolved = setNodeResponsiveMode(node, parent, node.editorData?.responsiveMode === "fixed" ? "fixed" : "auto");
    const size = resolved.properties.Size;
    const dimensions = size && typeof size === "object" && size.type === "UDim2"
      ? { width: Math.max(1, size.x.scale * parent.width + size.x.offset),
          height: Math.max(1, size.y.scale * parent.height + size.y.offset) } : parent;
    // Do not persist an auto marker for every node when the default suffices.
    if (resolved.editorData?.responsiveMode === "auto" && !node.editorData?.responsiveMode) {
      const { responsiveMode: ignored, ...rest } = resolved.editorData;
      void ignored;
      resolved.editorData = Object.keys(rest).length ? rest : undefined;
    }
    return { ...resolved, children: resolved.children.map(child => visit(child, dimensions)) };
  };
  const viewport = { width: 960, height: 540 };
  return { ...document, root: visit(document.root, viewport),
    ...(document.spatialParts ? { spatialParts: document.spatialParts.map(part => ({
      ...part, nodes: part.nodes.map(node => visit(node, viewport))
    })) } : {}) };
}

/** Keep authored breakpoint rules for later, while honoring per-node opt-outs. */
export function activeResponsiveRules(document: UiDocument): UiResponsiveRule[] {
  const fixed = new Set<string>();
  const visit = (node: UiNode) => {
    if (node.editorData?.responsiveMode === "fixed") fixed.add(node.id);
    node.children.forEach(visit);
  };
  visit(document.root);
  document.spatialParts?.forEach(part => part.nodes.forEach(visit));
  return (document.responsive ?? []).filter(rule => !fixed.has(rule.nodeId));
}
