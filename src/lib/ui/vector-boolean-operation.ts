import type { UiNode, UiDocument, VectorShape } from "./schema";
import { combineVectorShapes, type BooleanMode } from "./vector-boolean";
import { createNodeForClass } from "./editor-document";
import type { RobloxPropertyValue } from "./roblox-values";

type Rect = { left: number; top: number; width: number; height: number };
const dim = (v: RobloxPropertyValue | undefined, axis: "x" | "y", parentSize: number): number =>
  v && typeof v === "object" && v.type === "UDim2" ? v[axis].scale * parentSize + v[axis].offset : 0;
function rect(node: UiNode, parent: { width: number; height: number }): Rect {
  const w = Math.max(1, dim(node.properties.Size, "x", parent.width));
  const h = Math.max(1, dim(node.properties.Size, "y", parent.height));
  const anchor = node.properties.AnchorPoint;
  const ax = anchor && typeof anchor === "object" && anchor.type === "Vector2" ? anchor.x : 0;
  const ay = anchor && typeof anchor === "object" && anchor.type === "Vector2" ? anchor.y : 0;
  return {
    left: dim(node.properties.Position, "x", parent.width) - w * ax,
    top: dim(node.properties.Position, "y", parent.height) - h * ay,
    width: w, height: h
  };
}
function parentOf(roots: UiNode[], nodeId: string, dim0 = { width: 960, height: 540 }):
  { parent: UiNode; dimensions: { width: number; height: number } } | undefined {
  for (const node of roots) {
    const size = node.properties.Size;
    const dimensions = node.className === "ScreenGui" || node.className === "SurfaceGui" ? dim0
      : size && typeof size === "object" && size.type === "UDim2" ?
        { width: Math.max(1, size.x.scale * dim0.width + size.x.offset),
          height: Math.max(1, size.y.scale * dim0.height + size.y.offset) } : dim0;
    if (node.children.some(child => child.id === nodeId)) return { parent: node, dimensions };
    const nested = parentOf(node.children, nodeId, dimensions);
    if (nested) return nested;
  }
}
function mapShape(shape: VectorShape, from: Rect, to: Rect): VectorShape {
  const map = (p: { x: number; y: number }) => ({
    x: Math.max(0, Math.min(1, (from.left + from.width * p.x - to.left) / to.width)),
    y: Math.max(0, Math.min(1, (from.top + from.height * p.y - to.top) / to.height))
  });
  return { ...shape, points: shape.points.map(p => ({ ...map(p),
    ...(p.inHandle ? { inHandle: map(p.inHandle) } : {}),
    ...(p.outHandle ? { outHandle: map(p.outHandle) } : {}) })),
    ...(shape.contours ? { contours: shape.contours.map(loop => loop.map(p => ({ ...map(p),
      ...(p.inHandle ? { inHandle: map(p.inHandle) } : {}),
      ...(p.outHandle ? { outHandle: map(p.outHandle) } : {}) }))) } : {}) };
}
const sizeUdim2 = (x: number, y: number): RobloxPropertyValue => ({
  type: "UDim2", x: { scale: 0, offset: x }, y: { scale: 0, offset: y }
});
export function booleanVectorOperation(document: UiDocument, nodeId: string, sourceId: string,
  resultId: string, mode: BooleanMode, partId?: string): UiDocument {
  if (nodeId === sourceId || nodeId === resultId || sourceId === resultId) throw new Error("IDs devem ser distintos.");
  const roots = partId ? document.spatialParts?.find(part => part.id === partId)?.nodes : [document.root];
  if (!roots) throw new Error("Part não encontrada.");
  const first = parentOf(roots, nodeId), second = parentOf(roots, sourceId);
  if (!first || !second || first.parent.id !== second.parent.id) throw new Error("As duas formas precisam compartilhar o mesmo contêiner.");
  const p = first.parent, a = p.children.find(child => child.id === nodeId)!, b = p.children.find(child => child.id === sourceId)!;
  if (!a.editorData?.vectorShape || !b.editorData?.vectorShape) throw new Error("Booleanas exigem duas formas vetoriais.");
  const r1 = rect(a, first.dimensions), r2 = rect(b, first.dimensions);
  const bounds: Rect = { left: Math.min(r1.left, r2.left), top: Math.min(r1.top, r2.top),
    width: Math.max(r1.left + r1.width, r2.left + r2.width) - Math.min(r1.left, r2.left),
    height: Math.max(r1.top + r1.height, r2.top + r2.height) - Math.min(r1.top, r2.top) };
  const next = combineVectorShapes(mapShape(a.editorData.vectorShape, r1, bounds),
    mapShape(b.editorData.vectorShape, r2, bounds), mode);
  const result = createNodeForClass("ImageLabel", resultId);
  const rnode: UiNode = { ...result, name: mode + " · " + a.name,
    properties: { ...result.properties, Position: sizeUdim2(bounds.left, bounds.top),
      Size: sizeUdim2(bounds.width, bounds.height),
      AnchorPoint: { type: "Vector2", x: 0, y: 0 },
      BackgroundTransparency: 1, ImageTransparency: 0, BorderSizePixel: 0 },
    editorData: { vectorShape: next, booleanSources: { ids: [nodeId, sourceId], visibility: [a.properties.Visible !== false, b.properties.Visible !== false] } } };
  const all = new Set<string>();
  const visit = (n: UiNode) => { all.add(n.id); n.children.forEach(visit); };
  visit(document.root); document.spatialParts?.forEach(part => part.nodes.forEach(visit));
  if (all.has(resultId)) throw new Error("ID do resultado já existe.");
  const update = (root: UiNode): UiNode => root.id === p.id ? {
    ...root, children: root.children.map(n => n.id === nodeId || n.id === sourceId
      ? { ...n, properties: { ...n.properties, Visible: false } } : n).concat(rnode)
  } : { ...root, children: root.children.map(update) };
  if (partId) return { ...document, spatialParts: (document.spatialParts ?? []).map(part =>
    part.id === partId ? { ...part, nodes: part.nodes.map(update) } : part) };
  return { ...document, root: update(document.root) };
}

/** Restore the original siblings of a boolean result without losing their edits. */
export function releaseVectorOperation(document: UiDocument, resultId: string): UiDocument {
  const release = (nodes: UiNode[]): UiNode[] => {
    const result = nodes.find(node => node.id === resultId);
    const source = result?.editorData?.booleanSources;
    if (source) {
      if (!source.ids.every(id => nodes.some(node => node.id === id))) {
        throw new Error("As formas originais não estão mais neste contêiner.");
      }
      return nodes.filter(node => node.id !== resultId).map(node => {
        const index = source.ids.indexOf(node.id);
        return index < 0 ? node : { ...node, properties: { ...node.properties, Visible: source.visibility[index] } };
      });
    }
    return nodes.map(node => ({ ...node, children: release(node.children) }));
  };
  const roots = release([document.root]);
  return { ...document, root: roots[0], ...(document.spatialParts ? {
    spatialParts: document.spatialParts.map(part => ({ ...part, nodes: release(part.nodes) }))
  } : {}), motion: document.motion?.filter(action => action.nodeId !== resultId) };
}
