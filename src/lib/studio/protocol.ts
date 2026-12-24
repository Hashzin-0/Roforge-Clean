import { normalizeResponsiveDocument } from "@/lib/ui/responsive-engine";
import { z } from "zod";
import { UiDocumentSchema, UiNodeSchema, type UiNode } from "@/lib/ui/schema";
import { studioProperties } from "@/lib/ui/roblox-appearance";
import { components } from "@/lib/registry/components";
import { RobloxPropertyValueSchema } from "@/lib/ui/roblox-values";
import { containsUnscannedImage } from "@/lib/server/request-guard";

const nodeId = z.string().min(1).max(100);
const partId = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/);
const property = z.string().regex(/^[A-Za-z][A-Za-z0-9]{0,79}$/).refine(v => !["Parent","Source","Archivable"].includes(v));
const scope = { partId: partId.optional() };
export const StudioPatchOperationSchema = z.discriminatedUnion("op", [
  z.object({op:z.literal("addNode"),parentId:nodeId.optional(),node:UiNodeSchema,...scope}).strict(),
  z.object({op:z.literal("removeNode"),nodeId,...scope}).strict(),
  z.object({op:z.literal("renameNode"),nodeId,name:z.string().min(1).max(100),...scope}).strict(),
  z.object({op:z.literal("setProperty"),nodeId,property,value:RobloxPropertyValueSchema,...scope}).strict(),
  z.object({op:z.literal("removeProperty"),nodeId,property,...scope}).strict(),
  z.object({op:z.literal("moveNode"),nodeId,targetParentId:nodeId,...scope}).strict()
]);
export const StudioPatchSchema = z.object({
  documentId:z.string().uuid(), operations:z.array(StudioPatchOperationSchema).min(1).max(100),
  requestId:z.string().uuid().optional()
}).strict();
export const StudioBuildSchema = z.object({
  documentId:z.string().uuid(), document:UiDocumentSchema, requestId:z.string().uuid().optional()
}).strict();
export const StudioBindSchema = z.object({
  documentId:z.string().uuid(), nodeId, property:z.enum(["Image","SoundId","AnimationId","Video","Texture","ColorMap","NormalMap","RoughnessMap","MetalnessMap","MeshId","Asset"]),
  assetId:z.string().regex(/^[1-9]\d{0,19}$/), partId:partId.optional(), requestId:z.string().uuid().optional()
}).strict();
export type StudioPatch = z.infer<typeof StudioPatchSchema>;

// Only safe visual/physical properties may be edited on arbitrary, explicitly selected Studio objects.
export const StudioSelectedPropertySchema=z.enum([
  "Name","Transparency","Reflectance","Anchored","CanCollide","Color","Material",
  "Visible","Enabled","Active","Size","Position","Rotation","AnchorPoint",
  "BackgroundColor3","BackgroundTransparency","BorderSizePixel",
  "Text","TextColor3","TextTransparency","TextSize","Image","ImageColor3","ImageTransparency"
]);
export const StudioSelectionTargetSchema=z.object({
  documentId:z.string().uuid(),nodeId,partId:partId.optional()
}).strict();
export const StudioSelectSchema=z.object({
  targets:z.array(StudioSelectionTargetSchema).min(1).max(50),requestId:z.string().uuid().optional()
}).strict();
export const StudioSelectionValueSchema=z.union([
  RobloxPropertyValueSchema,
  z.object({type:z.literal("Vector3"),
    x:z.number().finite().min(-1_000_000).max(1_000_000),
    y:z.number().finite().min(-1_000_000).max(1_000_000),
    z:z.number().finite().min(-1_000_000).max(1_000_000)}).strict()
]);
export const StudioEditSelectionSchema=z.object({
  revision:z.string().uuid(),changes:z.array(z.object({
    property:StudioSelectedPropertySchema,value:StudioSelectionValueSchema
  }).strict()).min(1).max(20),requestId:z.string().uuid().optional()
}).strict();
export const StudioSelectionReportSchema=z.object({
  action:z.literal("selection"),revision:z.string().uuid(),
  objects:z.array(z.object({
    name:z.string().max(100),className:z.string().max(80),path:z.string().max(240),
    managed:z.boolean(),documentId:z.string().uuid().optional(),nodeId:z.string().max(100).optional(),
    partId:z.string().max(64).optional()
  }).strict()).max(50),
  truncated:z.boolean()
}).strict();
const allowedClasses = new Set(components.map(c=>c.className).filter(c=>!/(?:Script|Source)/i.test(c)));
export function sanitizeStudioNode(node:UiNode):UiNode {
  if (!allowedClasses.has(node.className)) throw new Error("Classe de UI não permitida no Studio: "+node.className);
  if (node.editorData?.uploadedImage || node.editorData?.vectorShape) throw new Error("Imagem não publicada. Resolva o asset antes do Direct Build.");
  const properties=studioProperties(node);
  if (Object.keys(properties).some(key=>["Source","Parent","Archivable"].includes(key))) throw new Error("Propriedade não autorizada.");
  const editorData = node.editorData && {
    ...(node.editorData.responsiveMode ? { responsiveMode: node.editorData.responsiveMode } : {}),
    ...(node.editorData.graphicStroke ? { graphicStroke: node.editorData.graphicStroke } : {})
  };
  return { id:node.id, className:node.className, name:node.name, properties,
    ...(editorData && Object.keys(editorData).length ? { editorData } : {}),
    children:node.children.map(sanitizeStudioNode) };
}
export function prepareStudioBuild(raw:unknown) {
  const parsed=StudioBuildSchema.parse(raw);
  parsed.document=normalizeResponsiveDocument(parsed.document);
  if(containsUnscannedImage(parsed.document)) throw new Error("Arquivo ainda não inspecionado.");
  if(parsed.document.root.className!=="ScreenGui") throw new Error("A raiz deve ser ScreenGui.");
  let count=0;
  function walk(node:UiNode) { if(++count>5000) throw new Error("Máximo de 5000 instâncias por documento.");node.children.forEach(walk); }
  walk(parsed.document.root);
  for(const part of parsed.document.spatialParts??[]) part.nodes.forEach(walk);
  return {documentId:parsed.documentId, document:{
    name:parsed.document.name,root:sanitizeStudioNode(parsed.document.root),
    ...(parsed.document.spatial3d?{spatial3d:parsed.document.spatial3d}:{}),
    ...(parsed.document.spatialMode?{spatialMode:parsed.document.spatialMode}:{}),
    ...(parsed.document.spatialTarget?{spatialTarget:parsed.document.spatialTarget}:{}),
    ...(parsed.document.hudDistance!==undefined?{hudDistance:parsed.document.hudDistance}:{}),
    ...(parsed.document.spatialParts?{spatialParts:parsed.document.spatialParts.map(part=>({...part,nodes:part.nodes.map(sanitizeStudioNode)}))}:{})
  }, requestId:parsed.requestId};
}
export function prepareStudioPatch(raw:unknown) {
  const parsed=StudioPatchSchema.parse(raw);
  return {...parsed,operations:parsed.operations.map(op=>{
    if(op.op==="addNode")return {...op,node:sanitizeStudioNode(op.node)};
    if(op.op==="setProperty" && op.property==="Source")throw new Error("Scripts não podem ser executados pela ponte.");
    return op;
  })};
}
export function prepareStudioBind(raw:unknown) {
  const parsed=StudioBindSchema.parse(raw);
  return {documentId:parsed.documentId,operations:[{op:"setProperty",nodeId:parsed.nodeId,property:parsed.property,
    value:"rbxassetid://"+parsed.assetId,...(parsed.partId?{partId:parsed.partId}:{})}],requestId:parsed.requestId};
}

export const StudioInsertAssetTypeSchema = z.enum(["Sound","Animation"]);
