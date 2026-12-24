import { z } from "zod";
import { GraphicAppearanceSchema } from "./graphic-appearance";
import { booleanVectorOperation } from "./vector-boolean-operation";
import { createDefaultDocument, createNodeForClass } from "./editor-document";
import { DEFAULT_GAMEPLAY_CAMERA, DEFAULT_SPATIAL3D } from "./editor3d";
import { RobloxPropertyValueSchema } from "./roblox-values";
import { createPresetAction } from "./motion-presets";
import {
  UiDocumentSchema, UiNodeSchema, UiMotionActionSchema, VectorShapeSchema, VectorPointSchema, GraphicStrokeSchema, UiResponsiveRuleSchema,
  UiInteractionActionSchema, UiSpatial3DSchema, UiSpatialPartSchema, UiGameplayCameraSchema,
  UiDesignTokenSchema, UiComponentDefinitionSchema,
  type UiDocument, type UiNode
} from "./schema";

const id = z.string().min(1).max(100);
const name = z.string().min(1).max(100);
const partId = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/);
const scope = { partId: partId.optional() };
const index = z.number().int().min(0).max(250).optional();

export const UiApiOperationSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("addNode"), parentId: id.optional(), index, node: UiNodeSchema.optional(),
    id: id.optional(), className: z.string().min(1).max(80).optional(), name: name.optional(),
    properties: z.record(RobloxPropertyValueSchema).optional(), ...scope }).strict(),
  z.object({ op: z.literal("removeNode"), nodeId: id, ...scope }).strict(),
  z.object({ op: z.literal("replaceNode"), nodeId: id, node: UiNodeSchema, ...scope }).strict(),
  z.object({ op: z.literal("renameNode"), nodeId: id, name, ...scope }).strict(),
  z.object({ op: z.literal("setProperty"), nodeId: id, property: z.string().regex(/^[A-Za-z][A-Za-z0-9]*$/),
    value: RobloxPropertyValueSchema, ...scope }).strict(),
  z.object({ op: z.literal("removeProperty"), nodeId: id, property: z.string().regex(/^[A-Za-z][A-Za-z0-9]*$/), ...scope }).strict(),
  z.object({ op: z.literal("setVectorShape"), nodeId: id, vectorShape: VectorShapeSchema, ...scope }).strict(),
  z.object({ op: z.literal("setVectorPoint"), nodeId: id, index: z.number().int().min(0).max(511), point: VectorPointSchema, ...scope }).strict(),
  z.object({ op: z.literal("removeVectorShape"), nodeId: id, ...scope }).strict(),
  z.object({ op: z.literal("setGraphicStroke"), nodeId: id, stroke: GraphicStrokeSchema, ...scope }).strict(),
  z.object({ op: z.literal("removeGraphicStroke"), nodeId: id, ...scope }).strict(),
  z.object({ op: z.literal("setGraphicAppearance"), nodeId: id, appearance: GraphicAppearanceSchema, ...scope }).strict(),
  z.object({ op: z.literal("removeGraphicAppearance"), nodeId: id, ...scope }).strict(),
  z.object({ op: z.literal("booleanVector"), nodeId: id, sourceId: id, resultId: id,
    mode: z.enum(["union", "intersection", "subtract", "exclude"]), ...scope }).strict(),
  z.object({ op: z.literal("addMotionPreset"), nodeId: id, presetId: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/) }).strict(),
  z.object({ op: z.literal("moveNode"), nodeId: id, targetParentId: id.optional(),
    sourcePartId: partId.optional(), targetPartId: partId.optional(), index }).strict(),
  z.object({ op: z.literal("setName"), name }).strict(),
  z.object({ op: z.literal("setMotion"), actions: z.array(UiMotionActionSchema).max(250) }).strict(),
  z.object({ op: z.literal("setResponsive"), rules: z.array(UiResponsiveRuleSchema).max(250) }).strict(),
  z.object({ op: z.literal("setInteractions"), actions: z.array(UiInteractionActionSchema).max(250) }).strict(),
  z.object({ op: z.literal("setTokens"), tokens: z.array(UiDesignTokenSchema).max(100) }).strict(),
  z.object({ op: z.literal("setComponents"), definitions: z.array(UiComponentDefinitionSchema).max(25) }).strict(),
  z.object({ op: z.literal("setSpatial3d"), config: UiSpatial3DSchema }).strict(),
  z.object({ op: z.literal("addPart"), part: UiSpatialPartSchema }).strict(),
  z.object({ op: z.literal("replacePart"), partId, part: UiSpatialPartSchema }).strict(),
  z.object({ op: z.literal("removePart"), partId }).strict(),
  z.object({ op: z.literal("setCamera"), camera: UiGameplayCameraSchema }).strict()
]);
export type UiApiOperation = z.infer<typeof UiApiOperationSchema>;
export const UiApiBatchSchema = z.object({
  document: UiDocumentSchema,
  operations: z.array(UiApiOperationSchema).min(1).max(100),
  dryRun: z.boolean().default(false)
}).strict();
export const UiApiCreateSchema = z.object({
  name: name.optional(),
  document: UiDocumentSchema.optional(),
  root: UiNodeSchema.optional(),
  spatial3d: UiSpatial3DSchema.optional(),
  spatialParts: z.array(UiSpatialPartSchema).max(32).optional(),
  gameplayCamera: UiGameplayCameraSchema.optional(),
  motion: z.array(UiMotionActionSchema).max(250).optional(),
  responsive: z.array(UiResponsiveRuleSchema).max(250).optional(),
  interactions: z.array(UiInteractionActionSchema).max(250).optional(),
  tokens: z.array(UiDesignTokenSchema).max(100).optional(),
  componentDefinitions: z.array(UiComponentDefinitionSchema).max(25).optional()
}).strict();

export class UiApiOperationError extends Error {
  constructor(public readonly operationIndex: number, message: string) { super(message); }
}
export type EngineDimension = "2d" | "3d";
export function createApiDocument(input: z.infer<typeof UiApiCreateSchema>, dimension: EngineDimension): UiDocument {
  const initial = input.document ?? {
    ...createDefaultDocument(),
    ...(input.name ? { name: input.name } : {}),
    ...(input.root ? { root: input.root } : {}),
    ...(input.spatial3d ? { spatial3d: input.spatial3d } : {}),
    ...(input.spatialParts ? { spatialParts: input.spatialParts } : {}),
    ...(input.gameplayCamera ? { gameplayCamera: input.gameplayCamera } : {}),
    ...(input.motion ? { motion: input.motion } : {}),
    ...(input.responsive ? { responsive: input.responsive } : {}),
    ...(input.interactions ? { interactions: input.interactions } : {}),
    ...(input.tokens ? { tokens: input.tokens } : {}),
    ...(input.componentDefinitions ? { componentDefinitions: input.componentDefinitions } : {})
  };
  if (dimension === "2d" && (initial.spatial3d || initial.spatialParts?.length || initial.gameplayCamera)) {
    throw new Error("Use /api/v2.5 para documentos espaciais.");
  }
  const document = dimension === "3d" && !initial.spatial3d
    ? { ...initial, spatial3d: DEFAULT_SPATIAL3D, gameplayCamera: initial.gameplayCamera ?? DEFAULT_GAMEPLAY_CAMERA }
    : initial;
  return UiDocumentSchema.parse(document);
}
export function assertEngineDimension(document: UiDocument, dimension: EngineDimension) {
  if (dimension === "3d" && !document.spatial3d) throw new Error("A Engine 3D exige spatial3d.");
  if (dimension === "2d" && (document.spatial3d || document.spatialParts?.length || document.gameplayCamera)) {
    throw new Error("Documento 3D deve ser enviado para /api/v2.5.");
  }
}
function nodesIn(document: UiDocument, targetPartId?: string): UiNode[] {
  if (!targetPartId) return [document.root];
  const part = document.spatialParts?.find(item => item.id === targetPartId);
  if (!part) throw new Error("Part não encontrada: " + targetPartId);
  return part.nodes;
}
function withNodes(document: UiDocument, targetPartId: string | undefined, roots: UiNode[]): UiDocument {
  if (!targetPartId) {
    if (roots.length !== 1) throw new Error("ScreenGui raiz não pode ser removida.");
    return { ...document, root: roots[0] };
  }
  return { ...document, spatialParts: (document.spatialParts ?? []).map(part =>
    part.id === targetPartId ? { ...part, nodes: roots } : part) };
}
function find(roots: UiNode[], target: string): UiNode | undefined {
  for (const node of roots) {
    if (node.id === target) return node;
    const child = find(node.children, target);
    if (child) return child;
  }
}
function mapNodes(roots: UiNode[], target: string, change: (node: UiNode) => UiNode): UiNode[] {
  return roots.map(node => node.id === target ? change(node) : {
    ...node, children: mapNodes(node.children, target, change)
  });
}
function remove(roots: UiNode[], target: string): UiNode[] {
  return roots.filter(node => node.id !== target).map(node => ({ ...node, children: remove(node.children, target) }));
}
function insert(roots: UiNode[], parentId: string | undefined, item: UiNode, at?: number): UiNode[] {
  const place = (items: UiNode[]) => {
    const location = Math.min(at ?? items.length, items.length);
    return [...items.slice(0, location), item, ...items.slice(location)];
  };
  if (!parentId) return place(roots);
  return mapNodes(roots, parentId, node => ({ ...node, children: place(node.children) }));
}
function allIds(document: UiDocument): Set<string> {
  const ids = new Set<string>();
  const collect = (node: UiNode) => { ids.add(node.id); node.children.forEach(collect); };
  collect(document.root);
  document.spatialParts?.forEach(part => part.nodes.forEach(collect));
  return ids;
}

function applyOne(document: UiDocument, operation: UiApiOperation, dimension: EngineDimension): UiDocument {
  switch (operation.op) {
    case "setName": return { ...document, name: operation.name };
    case "setMotion": return { ...document, motion: operation.actions };
    case "addMotionPreset": {
      const known = find([document.root, ...(document.spatialParts ?? []).flatMap(part => part.nodes)], operation.nodeId);
      if (!known) throw new Error("Elemento não encontrado para Motion.");
      return { ...document, motion: [...document.motion ?? [], createPresetAction(operation.nodeId, operation.presetId)] };
    }
    case "setResponsive": return { ...document, responsive: operation.rules };
    case "setInteractions": return { ...document, interactions: operation.actions };
    case "setTokens": return { ...document, tokens: operation.tokens };
    case "setComponents": return { ...document, componentDefinitions: operation.definitions };
    case "booleanVector":
      if (dimension === "2d" && operation.partId) throw new Error("Parts exigem Engine 3D.");
      return booleanVectorOperation(document, operation.nodeId, operation.sourceId, operation.resultId, operation.mode, operation.partId);
    case "setSpatial3d":
      if (dimension !== "3d") throw new Error("Operação exclusiva da Engine 3D.");
      return { ...document, spatial3d: operation.config };
    case "setCamera":
      if (dimension !== "3d") throw new Error("Operação exclusiva da Engine 3D.");
      return { ...document, gameplayCamera: operation.camera };
    case "addPart":
      if (dimension !== "3d") throw new Error("Operação exclusiva da Engine 3D.");
      if ((document.spatialParts ?? []).some(part => part.id === operation.part.id)) throw new Error("Part duplicada.");
      return { ...document, spatialParts: [...document.spatialParts ?? [], operation.part] };
    case "replacePart":
      if (dimension !== "3d") throw new Error("Operação exclusiva da Engine 3D.");
      if (!document.spatialParts?.some(part => part.id === operation.partId)) throw new Error("Part não encontrada.");
      if (operation.part.id !== operation.partId && document.spatialParts.some(part => part.id === operation.part.id)) throw new Error("Part duplicada.");
      return { ...document, spatialParts: document.spatialParts.map(part => part.id === operation.partId ? operation.part : part) };
    case "removePart":
      if (dimension !== "3d") throw new Error("Operação exclusiva da Engine 3D.");
      if (!document.spatialParts?.some(part => part.id === operation.partId)) throw new Error("Part não encontrada.");
      return { ...document, spatialParts: document.spatialParts.filter(part => part.id !== operation.partId) };
    case "moveNode": {
      if (dimension === "2d" && (operation.sourcePartId || operation.targetPartId)) throw new Error("Parts exigem Engine 3D.");
      const source = nodesIn(document, operation.sourcePartId);
      const targetNode = find(source, operation.nodeId);
      if (!targetNode || (!operation.sourcePartId && targetNode.id === document.root.id)) throw new Error("Elemento inexistente ou raiz imutável.");
      const destination = nodesIn(document, operation.targetPartId);
      if (operation.targetParentId && !find(destination, operation.targetParentId)) throw new Error("Pai de destino inexistente.");
      if (!operation.targetPartId && !operation.targetParentId) throw new Error("Destino precisa de pai na ScreenGui.");
      const pruned = withNodes(document, operation.sourcePartId, remove(source, operation.nodeId));
      const destAfterRemoval = nodesIn(pruned, operation.targetPartId);
      if (operation.targetParentId && !find(destAfterRemoval, operation.targetParentId)) throw new Error("Movimento circular ou destino inexistente.");
      return withNodes(pruned, operation.targetPartId, insert(destAfterRemoval, operation.targetParentId, targetNode, operation.index));
    }
    case "addNode": {
      if (dimension === "2d" && operation.partId) throw new Error("Parts exigem Engine 3D.");
      const roots = nodesIn(document, operation.partId);
      if (!operation.partId && !operation.parentId) throw new Error("Defina parentId para adicionar à ScreenGui.");
      if (operation.parentId && !find(roots, operation.parentId)) throw new Error("Pai inexistente.");
      if (!operation.node && (!operation.id || !operation.className)) throw new Error("Informe node ou id + className.");
      const child = operation.node ?? {
        ...createNodeForClass(operation.className!, operation.id!),
        ...(operation.name ? { name: operation.name } : {}),
        ...(operation.properties ? { properties: { ...createNodeForClass(operation.className!, operation.id!).properties, ...operation.properties } } : {})
      };
      const used = allIds(document);
      const ensureUnique = (node: UiNode) => { if (used.has(node.id)) throw new Error("ID de elemento duplicado: " + node.id); used.add(node.id); node.children.forEach(ensureUnique); };
      ensureUnique(child);
      return withNodes(document, operation.partId, insert(roots, operation.parentId, child, operation.index));
    }
    case "removeNode":
    case "replaceNode":
    case "renameNode":
    case "setProperty":
    case "removeProperty":
    case "setVectorShape":
    case "setVectorPoint":
    case "removeVectorShape":
    case "setGraphicStroke":
    case "removeGraphicStroke":
    case "setGraphicAppearance":
    case "removeGraphicAppearance": {
      if (dimension === "2d" && operation.partId) throw new Error("Parts exigem Engine 3D.");
      const roots = nodesIn(document, operation.partId);
      const target = find(roots, operation.nodeId);
      if (!target) throw new Error("Elemento não encontrado: " + operation.nodeId);
      if (operation.op === "removeNode") {
        if (!operation.partId && target.id === document.root.id) throw new Error("A ScreenGui raiz não pode ser removida.");
        return withNodes(document, operation.partId, remove(roots, operation.nodeId));
      }
      if (operation.op === "replaceNode" && !operation.partId && target.id === document.root.id && operation.node.className !== "ScreenGui") {
        throw new Error("A raiz precisa permanecer ScreenGui.");
      }
      return withNodes(document, operation.partId, mapNodes(roots, operation.nodeId, current => {
        if (operation.op === "setGraphicAppearance") {
          if (!current.properties.Position || !current.properties.Size || current.editorData?.vectorShape) throw new Error("Composição exige um GuiObject não vetorial.");
          return { ...current, editorData: { ...current.editorData, graphicAppearance: operation.appearance } };
        }
        if (operation.op === "removeGraphicAppearance") {
          const data = { ...current.editorData }; delete data.graphicAppearance;
          return { ...current, editorData: Object.keys(data).length ? data : undefined };
        }
        if (operation.op === "setGraphicStroke") {
          if (!current.properties.Position || !current.properties.Size) throw new Error("Estilo gráfico exige um GuiObject.");
          if (current.editorData?.vectorShape) throw new Error("Vetores utilizam vectorShape.strokeStyle e não graphicStroke.");
          return { ...current, editorData: { ...current.editorData, graphicStroke: operation.stroke } };
        }
        if (operation.op === "removeGraphicStroke") {
          const data = { ...current.editorData };
          delete data.graphicStroke;
          return { ...current, editorData: Object.keys(data).length ? data : undefined };
        }
        if (operation.op === "setVectorShape") {
          if (!["ImageLabel", "ImageButton"].includes(current.className)) throw new Error("Vetores exigem ImageLabel ou ImageButton.");
          return { ...current, editorData: { ...current.editorData, vectorShape: operation.vectorShape } };
        }
        if (operation.op === "setVectorPoint") {
          const shape = current.editorData?.vectorShape;
          if (!shape || operation.index >= shape.points.length) throw new Error("Vértice inexistente.");
          return { ...current, editorData: { ...current.editorData, vectorShape: { ...shape, points: shape.points.map((point, index) => index === operation.index ? operation.point : point) } } };
        }
        if (operation.op === "removeVectorShape") {
          const data = { ...current.editorData };
          delete data.vectorShape;
          return { ...current, editorData: Object.keys(data).length ? data : undefined };
        }
        if (operation.op === "replaceNode") return operation.node;
        if (operation.op === "renameNode") return { ...current, name: operation.name };
        if (operation.op === "removeProperty") {
          const properties = { ...current.properties };
          delete properties[operation.property];
          return { ...current, properties };
        }
        if (operation.op === "setProperty") return { ...current, properties: {
          ...current.properties, [operation.property]: operation.value,
          ...(current.className === "UICorner" && operation.property === "CornerRadius"
            ? { TopLeftRadius: operation.value, TopRightRadius: operation.value, BottomLeftRadius: operation.value, BottomRightRadius: operation.value } : {})
        } };
        return current;
      }));
    }
  }
}
export function applyApiOperations(document: UiDocument, operations: UiApiOperation[], dimension: EngineDimension): UiDocument {
  assertEngineDimension(document, dimension);
  let working = document;
  operations.forEach((operation, index) => {
    try {
      working = applyOne(working, operation, dimension);
      // Validate only after the atomic batch: references may be added in later operations.
    } catch (error) {
      throw new UiApiOperationError(index, error instanceof Error ? error.message : "Operação inválida.");
    }
  });
  const checked = UiDocumentSchema.safeParse(working);
  if (!checked.success) {
    const issue = checked.error.issues[0];
    throw new UiApiOperationError(operations.length - 1,
      "Documento resultante inválido em " + issue.path.join(".") + ": " + issue.message);
  }
  assertEngineDimension(checked.data, dimension);
  return checked.data;
}
