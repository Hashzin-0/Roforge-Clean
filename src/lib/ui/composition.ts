import type { UiDocument, UiNode } from "./schema";
import { findNode, findParentId, updateNodeProperty } from "./editor-document";

export type Alignment = "left" | "centerX" | "right" | "top" | "centerY" | "bottom";
export type Distribution = "horizontal" | "vertical";
type Rect = { left: number; top: number; right: number; bottom: number };

function udim2(value: UiNode["properties"][string] | undefined) {
  return typeof value === "object" && value.type === "UDim2" ? value : undefined;
}
function vector(value: UiNode["properties"][string] | undefined) {
  return typeof value === "object" && value.type === "Vector2" ? value : { x: 0.5, y: 0.5 };
}
function parentDimensions(document: UiDocument, nodeId: string): { width: number; height: number } {
  const parentId = findParentId(document.root, nodeId);
  const parent = parentId ? findNode(document.root, parentId) : undefined;
  if (!parent || parent.className === "ScreenGui") return { width: 960, height: 540 };
  const grandParent = parentDimensions(document, parent.id);
  const size = udim2(parent.properties.Size);
  return {
    width: size ? size.x.scale * grandParent.width + size.x.offset : 0,
    height: size ? size.y.scale * grandParent.height + size.y.offset : 0
  };
}
function rect(document: UiDocument, node: UiNode): Rect {
  const dim = parentDimensions(document, node.id);
  const size = udim2(node.properties.Size)!;
  const position = udim2(node.properties.Position)!;
  const anchor = vector(node.properties.AnchorPoint);
  const width = size.x.scale * dim.width + size.x.offset;
  const height = size.y.scale * dim.height + size.y.offset;
  const left = position.x.scale * dim.width + position.x.offset - width * anchor.x;
  const top = position.y.scale * dim.height + position.y.offset - height * anchor.y;
  return { left, top, right: left + width, bottom: top + height };
}
function siblings(document: UiDocument, ids: string[]) {
  const unique = [...new Set(ids)].filter((id) => id !== document.root.id);
  const nodes = unique.map((id) => findNode(document.root, id)).filter((node): node is UiNode =>
    Boolean(node && udim2(node.properties.Position) && udim2(node.properties.Size)));
  if (nodes.length < 2) return [];
  const parent = findParentId(document.root, nodes[0].id);
  return nodes.every((node) => findParentId(document.root, node.id) === parent) ? nodes : [];
}
function reposition(document: UiDocument, node: UiNode, left: number, top: number): UiDocument {
  const position = udim2(node.properties.Position)!;
  const size = udim2(node.properties.Size)!;
  const dim = parentDimensions(document, node.id);
  const anchor = vector(node.properties.AnchorPoint);
  const width = size.x.scale * dim.width + size.x.offset;
  const height = size.y.scale * dim.height + size.y.offset;
  const x = left + anchor.x * width;
  const y = top + anchor.y * height;
  return updateNodeProperty(document, node.id, "Position", {
    type: "UDim2",
    x: { scale: dim.width ? (x - position.x.offset) / dim.width : 0, offset: position.x.offset },
    y: { scale: dim.height ? (y - position.y.offset) / dim.height : 0, offset: position.y.offset }
  });
}

export function alignNodes(document: UiDocument, ids: string[], alignment: Alignment): UiDocument {
  const nodes = siblings(document, ids);
  if (nodes.length < 2) return document;
  const all = nodes.map((node) => rect(document, node));
  const left = Math.min(...all.map((entry) => entry.left));
  const right = Math.max(...all.map((entry) => entry.right));
  const top = Math.min(...all.map((entry) => entry.top));
  const bottom = Math.max(...all.map((entry) => entry.bottom));
  let next = document;
  nodes.forEach((node, index) => {
    const r = all[index];
    const width = r.right - r.left;
    const height = r.bottom - r.top;
    const x = alignment === "left" ? left : alignment === "right" ? right - width :
      alignment === "centerX" ? (left + right - width) / 2 : r.left;
    const y = alignment === "top" ? top : alignment === "bottom" ? bottom - height :
      alignment === "centerY" ? (top + bottom - height) / 2 : r.top;
    next = reposition(next, node, x, y);
  });
  return next;
}

export function distributeNodes(document: UiDocument, ids: string[], axis: Distribution, gap?: number): UiDocument {
  const nodes = siblings(document, ids);
  if (nodes.length < 3 && gap === undefined) return document;
  if (nodes.length < 2 || (gap !== undefined && (!Number.isFinite(gap) || gap < 0 || gap > 2000))) return document;
  const arranged = nodes.map((node) => ({ node, bounds: rect(document, node) }))
    .sort((a, b) => axis === "horizontal" ? a.bounds.left - b.bounds.left : a.bounds.top - b.bounds.top);
  const start = axis === "horizontal" ? arranged[0].bounds.left : arranged[0].bounds.top;
  const end = axis === "horizontal" ? arranged[arranged.length - 1].bounds.right : arranged[arranged.length - 1].bounds.bottom;
  const totalSizes = arranged.reduce((sum, entry) => sum + (axis === "horizontal" ?
    entry.bounds.right - entry.bounds.left : entry.bounds.bottom - entry.bounds.top), 0);
  const spacing = gap ?? (end - start - totalSizes) / (arranged.length - 1);
  let cursor = start;
  let next = document;
  for (const entry of arranged) {
    next = reposition(next, entry.node,
      axis === "horizontal" ? cursor : entry.bounds.left,
      axis === "vertical" ? cursor : entry.bounds.top);
    cursor += (axis === "horizontal" ? entry.bounds.right - entry.bounds.left :
      entry.bounds.bottom - entry.bounds.top) + spacing;
  }
  return next;
}
