import { z } from "zod";
import { GraphyTextSchema, type GraphyMaterialId } from "./graphy-text-types";
import { GraphicAppearanceSchema, type GraphicAppearance } from "./graphic-appearance";
import { components, getComponentProperties } from "@/lib/registry/components";
import { matchesRobloxPropertyType, RobloxPropertyValueSchema, type RobloxPropertyValue } from "./roblox-values";

const VectorCoordinateSchema = z.object({
  x: z.number().finite().min(0).max(1),
  y: z.number().finite().min(0).max(1)
}).strict();

export const VectorPointSchema = VectorCoordinateSchema.extend({
  inHandle: VectorCoordinateSchema.optional(),
  outHandle: VectorCoordinateSchema.optional()
}).strict();

export const VectorShapeSchema = z.object({
  kind: z.enum(["polygon", "freeform", "path"]),
  points: z.array(VectorPointSchema).min(2).max(512),
  contours: z.array(z.array(VectorPointSchema).min(3).max(512)).max(32).optional(),
  fill: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  stroke: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  strokeWidth: z.number().finite().min(0).max(32),
  strokeStyle: z.enum(["solid", "dashed", "dotted"]).optional(),
  dashLength: z.number().finite().min(1).max(128).optional(),
  dashGap: z.number().finite().min(1).max(128).optional(),
  closed: z.boolean().optional()
}).strict().superRefine((shape, context) => {
  if (shape.contours?.length && shape.closed === false) context.addIssue({
    code: z.ZodIssueCode.custom, path: ["contours"], message: "Contours adicionais exigem um caminho fechado."
  });
  if (shape.closed !== false && shape.points.length < 3) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["points"], message: "Uma forma fechada precisa de pelo menos três vértices." });
  }
});

export type VectorShape = z.infer<typeof VectorShapeSchema>;

// Author-facing graphic properties stay independent of Roblox instances.
// Solid strokes compile to UIStroke; patterns use responsive Luau geometry.
export const GraphicStrokeSchema = z.object({
  style: z.enum(["solid", "dashed", "dotted"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  width: z.number().finite().min(0).max(32),
  dash: z.number().finite().min(1).max(128).default(12),
  gap: z.number().finite().min(1).max(128).default(6),
  // Width is authored in reference pixels. Missing sizing preserves legacy fixed widths.
  sizing: z.enum(["scaled", "fixed"]).optional(),
  referenceSize: z.number().finite().min(1).max(16384).optional(),
  gradient: z.object({
    angle: z.number().finite().min(-360).max(360),
    stops: z.array(z.object({
      at: z.number().finite().min(0).max(1),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      opacity: z.number().finite().min(0).max(1).default(1)
    }).strict()).min(2).max(12).refine(stops =>
      stops[0].at === 0 && stops[stops.length - 1].at === 1 &&
      stops.every((stop, index) => index === 0 || stop.at > stops[index - 1].at),
      "O gradiente deve ir de 0 a 1, em ordem crescente.")
  }).strict().optional()
}).strict().refine(stroke => stroke.sizing !== "scaled" || stroke.referenceSize !== undefined,
  "Contornos proporcionais exigem tamanho de referência.")
  .refine(stroke => !stroke.gradient || stroke.style === "solid",
    "Gradientes de contorno estão disponíveis no estilo sólido.");
export type GraphicStroke = z.infer<typeof GraphicStrokeSchema>;

const UploadedImageAssetSchema = z.object({
  fileName: z.string().min(1).max(255),
  mimeType: z.enum(["image/png", "image/jpeg"]),
  dataUrl: z.string().max(11_185_000).regex(/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]*={0,2}$/)
}).strict().superRefine((asset, context) => {
  if (!asset.dataUrl.startsWith(`data:${asset.mimeType};base64,`)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["dataUrl"], message: "O MIME type deve corresponder ao conteúdo da imagem." });
    return;
  }
  const extension = asset.fileName.toLowerCase().split(".").pop();
  if ((asset.mimeType === "image/png" && extension !== "png") || (asset.mimeType === "image/jpeg" && !["jpg", "jpeg"].includes(extension ?? ""))) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["fileName"], message: "A extensão do arquivo deve corresponder ao MIME type." });
  }
  const encoded = asset.dataUrl.slice(asset.dataUrl.indexOf(",") + 1);
  const signatureMatches = asset.mimeType === "image/png" ? encoded.startsWith("iVBORw0KGgo") : encoded.startsWith("/9j/");
  if (!signatureMatches) context.addIssue({ code: z.ZodIssueCode.custom, path: ["dataUrl"], message: "A assinatura binária não corresponde a um PNG/JPEG válido." });
});

export type UploadedImageAsset = z.infer<typeof UploadedImageAssetSchema>;

const ComponentReferenceSchema = z.object({
  definitionId: z.string().min(1).max(100),
  variantId: z.string().min(1).max(100)
}).strict();

const TokenBindingsSchema = z.record(z.string().min(1).max(100), z.string().min(1).max(100));

export type UiNode = {
  id: string;
  className: string;
  name: string;
  properties: Record<string, RobloxPropertyValue>;
  children: UiNode[];
  editorData?: { booleanSources?: { ids: [string, string]; visibility: [boolean, boolean] }; responsiveMode?: "auto" | "fixed"; graphyText?: {material:GraphyMaterialId; originalColor?:{type:"Color3";r:number;g:number;b:number}}; graphicAppearance?: GraphicAppearance; graphicStroke?: GraphicStroke; vectorShape?: VectorShape; uploadedImage?: UploadedImageAsset; componentRef?: z.infer<typeof ComponentReferenceSchema>; tokenBindings?: Record<string, string> };
};

type UiNodeInput = {
  id: string;
  className: string;
  name: string;
  properties?: Record<string, z.input<typeof RobloxPropertyValueSchema>>;
  children?: UiNodeInput[];
  editorData?: { booleanSources?: { ids: [string, string]; visibility: [boolean, boolean] }; responsiveMode?: "auto" | "fixed"; graphyText?: z.input<typeof GraphyTextSchema>; graphicAppearance?: z.input<typeof GraphicAppearanceSchema>; graphicStroke?: z.input<typeof GraphicStrokeSchema>; vectorShape?: z.input<typeof VectorShapeSchema>; uploadedImage?: z.input<typeof UploadedImageAssetSchema>; componentRef?: z.input<typeof ComponentReferenceSchema>; tokenBindings?: Record<string, string> };
};

export const UiNodeSchema: z.ZodType<UiNode, z.ZodTypeDef, UiNodeInput> = z.lazy(() => z.object({
  id: z.string().min(1).max(100),
  className: z.string().min(1).max(80),
  name: z.string().min(1).max(100),
  properties: z.record(z.string(), RobloxPropertyValueSchema).default({}),
  children: z.array(UiNodeSchema).max(250).default([]),
  editorData: z.object({ booleanSources: z.object({ ids: z.tuple([z.string(), z.string()]), visibility: z.tuple([z.boolean(), z.boolean()]) }).strict().optional(), responsiveMode: z.enum(["auto", "fixed"]).optional(), graphyText: GraphyTextSchema.optional(), graphicAppearance: GraphicAppearanceSchema.optional(), graphicStroke: GraphicStrokeSchema.optional(), vectorShape: VectorShapeSchema.optional(), uploadedImage: UploadedImageAssetSchema.optional(), componentRef: ComponentReferenceSchema.optional(), tokenBindings: TokenBindingsSchema.optional() }).strict().optional()
}).strict());

export const UiDesignTokenSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(80),
  value: RobloxPropertyValueSchema
}).strict();
export type UiDesignToken = z.infer<typeof UiDesignTokenSchema>;

export const UiComponentVariantSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(80),
  root: UiNodeSchema
}).strict();
export const UiComponentDefinitionSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(80),
  variants: z.array(UiComponentVariantSchema).min(1).max(12)
}).strict();
export type UiComponentDefinition = z.infer<typeof UiComponentDefinitionSchema>;

export const UiMotionKeyframeSchema = z.object({
  time: z.number().finite().min(0).max(1),
  value: z.number().finite().min(-360).max(360)
}).strict();

const MotionProperties = ["BackgroundTransparency", "ImageTransparency", "TextTransparency", "Rotation", "Scale", "PositionX", "PositionY", "StrokeThickness", "StrokeTransparency", "Opacity"] as const;
const MotionEasings = ["Linear", "Sine", "Quad", "Cubic", "Quart", "Quint", "Back", "Bounce", "Elastic"] as const;
const MotionDirections = ["In", "Out", "InOut"] as const;

export const UiMotionActionSchema = z.object({
  nodeId: z.string().min(1).max(100),
  trigger: z.enum(["Activated", "MouseEnter", "MouseLeave", "Auto", "PointerMove"]),
  preset: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/).optional(),
  mode: z.enum(["keyframes", "loop", "pointer", "orbit", "shine"]).optional(),
  repeat: z.boolean().optional(),
  settings: z.object({
    strength: z.number().finite().min(-2).max(2).optional(),
    radius: z.number().finite().min(1).max(2000).optional(),
    speed: z.number().finite().min(0.01).max(1).optional(),
    angle: z.number().finite().min(-360).max(360).optional(),
    width: z.number().finite().min(0.01).max(1).optional(),
    opacity: z.number().finite().min(0).max(1).optional(),
    wave: z.enum(["sine", "saw", "bounce", "heartbeat"]).optional()
  }).strict().optional(),
  property: z.enum(MotionProperties),
  keyframes: z.array(UiMotionKeyframeSchema).min(2).max(16).optional(),
  easing: z.enum(MotionEasings).optional(),
  direction: z.enum(MotionDirections).optional(),
  delay: z.number().finite().min(0).max(30).optional(),
  value: z.number().finite().min(-360).max(360),
  duration: z.number().finite().min(0).max(30),
  soundId: z.string().regex(/^\d{1,20}$/).optional(),
  volume: z.number().finite().min(0).max(1).optional()
}).strict().superRefine((action, ctx) => {
  if (action.keyframes) {
    if (action.keyframes[0]?.time !== 0 || action.keyframes[action.keyframes.length - 1]?.time !== 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["keyframes"], message: "Keyframes devem iniciar em 0 e terminar em 1." });
    }
    for (let index = 1; index < action.keyframes.length; index++) {
      if (action.keyframes[index].time <= action.keyframes[index - 1].time) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["keyframes", index], message: "Keyframes exigem tempos crescentes." });
      }
    }
    if (["BackgroundTransparency", "ImageTransparency", "TextTransparency", "StrokeTransparency", "Opacity"].includes(action.property) && action.keyframes.some((frame) => frame.value < 0 || frame.value > 1)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["keyframes"], message: "Keyframes de transparência devem ficar entre 0 e 1." });
    }
    if (action.keyframes[action.keyframes.length - 1]?.value !== action.value) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "Valor final deve coincidir com o último keyframe." });
    }
  }
  if (["BackgroundTransparency", "ImageTransparency", "TextTransparency", "StrokeTransparency"].includes(action.property) && (action.value < 0 || action.value > 1)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "Transparência deve estar entre 0 e 1." });
  }
  if (action.mode === "pointer" && action.trigger !== "PointerMove") {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["trigger"], message: "O efeito de cursor exige PointerMove." });
  }
  if (action.mode === "shine" && action.trigger !== "Auto") {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["trigger"], message: "Shine deve usar Auto." });
  }
  if (action.property === "Scale" && action.mode !== "loop" && action.mode !== "pointer" && (action.value < 0 || action.value > 10 || action.keyframes?.some((frame) => frame.value < 0 || frame.value > 10))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "Scale deve estar entre 0 e 10." });
  }
  if (action.property === "StrokeThickness" && (action.value < 0 || action.value > 32 || action.keyframes?.some((frame) => frame.value < 0 || frame.value > 32))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "Espessura de contorno deve ficar entre 0 e 32." });
  }
});
export type UiMotionAction = z.infer<typeof UiMotionActionSchema>;

export const UiResponsiveRuleSchema = z.object({
  nodeId: z.string().min(1).max(100),
  minWidth: z.number().int().min(0).max(8192),
  maxWidth: z.number().int().min(1).max(8192),
  orientation: z.enum(["any", "portrait", "landscape"]),
  properties: z.object({
    Position: z.object({
      type: z.literal("UDim2"),
      x: z.object({ scale: z.number().finite(), offset: z.number().finite() }).strict(),
      y: z.object({ scale: z.number().finite(), offset: z.number().finite() }).strict()
    }).strict().optional(),
    Size: z.object({
      type: z.literal("UDim2"),
      x: z.object({ scale: z.number().finite(), offset: z.number().finite() }).strict(),
      y: z.object({ scale: z.number().finite(), offset: z.number().finite() }).strict()
    }).strict().optional(),
    AnchorPoint: z.object({ type: z.literal("Vector2"), x: z.number().finite().min(0).max(1), y: z.number().finite().min(0).max(1) }).strict().optional(),
    Visible: z.boolean().optional()
  }).strict()
}).strict().refine((rule) => rule.minWidth <= rule.maxWidth, {
  path: ["maxWidth"], message: "A largura máxima precisa ser maior ou igual à mínima."
}).refine((rule) => Object.keys(rule.properties).length > 0, {
  path: ["properties"], message: "Uma regra responsiva precisa alterar uma propriedade."
});
export type UiResponsiveRule = z.infer<typeof UiResponsiveRuleSchema>;

// Local presentation-only bindings. Gameplay state, commerce and rewards remain server-authoritative.
export const UiInteractionActionSchema = z.object({
  nodeId: z.string().min(1).max(100),
  targetId: z.string().min(1).max(100),
  kind: z.enum(["show", "hide", "toggleVisible", "setText"]),
  text: z.string().max(120).optional()
}).strict().superRefine((action, ctx) => {
  if (action.kind === "setText" && action.text === undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["text"], message: "A ação setText exige conteúdo textual." });
  }
  if (action.kind !== "setText" && action.text !== undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["text"], message: "Apenas setText aceita texto." });
  }
});
export type UiInteractionAction = z.infer<typeof UiInteractionActionSchema>;


const SpatialVectorSchema = z.object({
  x: z.number().finite().min(-512).max(512),
  y: z.number().finite().min(-512).max(512),
  z: z.number().finite().min(-512).max(512)
}).strict();
const SpatialSizeSchema = z.object({
  x: z.number().finite().min(0.05).max(512),
  y: z.number().finite().min(0.05).max(512),
  z: z.number().finite().min(0.05).max(512)
}).strict();
export const UiSpatial3DSchema = z.object({
  partName: z.string().regex(/^[A-Za-z][A-Za-z0-9 _-]{0,79}$/),
  face: z.enum(["Front", "Back", "Left", "Right", "Top", "Bottom"]),
  position: SpatialVectorSchema,
  rotation: SpatialVectorSchema.refine((value) => [value.x, value.y, value.z].every((axis) => Math.abs(axis) <= 360), "Orientação fora do intervalo de -360 a 360."),
  size: SpatialSizeSchema,
  pixelsPerStud: z.number().int().min(8).max(256),
  anchored: z.boolean(),
  canCollide: z.boolean(),
  transparency: z.number().finite().min(0).max(1),
  alwaysOnTop: z.boolean(),
  lightInfluence: z.number().finite().min(0).max(1),
  orientation: z.enum(["front","perspective"]).optional()
}).strict().superRefine((config, ctx) => {
  const width = (config.face === "Left" || config.face === "Right" ? config.size.z : config.size.x) * config.pixelsPerStud;
  const height = (config.face === "Top" || config.face === "Bottom" ? config.size.z : config.size.y) * config.pixelsPerStud;
  if (width > 4096 || height > 4096) ctx.addIssue({
    code: z.ZodIssueCode.custom, path: ["size"],
    message: "A SurfaceGui deve ter no máximo 4096 pixels por eixo. Reduza Size ou PixelsPerStud."
  });
});
export type UiSpatial3D = z.infer<typeof UiSpatial3DSchema>;

export const UiSpatialPartSchema = z.object({
  id: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/),
  name: z.string().regex(/^[A-Za-z][A-Za-z0-9 _-]{0,79}$/),
  position: SpatialVectorSchema,
  rotation: SpatialVectorSchema,
  size: SpatialSizeSchema,
  face: z.enum(["Front", "Back", "Left", "Right", "Top", "Bottom"]),
  pixelsPerStud: z.number().int().min(8).max(256),
  anchored: z.boolean(),
  canCollide: z.boolean(),
  transparency: z.number().finite().min(0).max(1),
  alwaysOnTop: z.boolean(),
  lightInfluence: z.number().finite().min(0).max(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  label: z.string().max(120),
  orientation: z.enum(["front","perspective"]).optional(),
  sourceLayout: z.object({
    parentId: z.string().min(1).max(100),
    index: z.number().int().min(0).max(249),
    position: RobloxPropertyValueSchema.optional(),
    size: RobloxPropertyValueSchema.optional()
  }).strict().optional(),
  nodes: z.array(UiNodeSchema).max(100).default([])
}).strict().superRefine((config, ctx) => {
  const width = (config.face === "Left" || config.face === "Right" ? config.size.z : config.size.x) * config.pixelsPerStud;
  const height = (config.face === "Top" || config.face === "Bottom" ? config.size.z : config.size.y) * config.pixelsPerStud;
  if (width > 4096 || height > 4096) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["size"],
    message: "A SurfaceGui secundária deve ter no máximo 4096 pixels por eixo." });
});
export type UiSpatialPart = z.infer<typeof UiSpatialPartSchema>;

export const UiCameraEffectSchema = z.object({
  enabled: z.boolean(),
  intensity: z.number().finite().min(0).max(10),
  smoothing: z.number().finite().min(0.01).max(2),
  speed: z.number().finite().min(0).max(10)
}).strict();
export const UiGameplayCameraSchema = z.object({
  enabled: z.boolean(),
  offset: SpatialVectorSchema,
  rotation: SpatialVectorSchema,
  fieldOfView: z.number().finite().min(20).max(100),
  transition: z.number().finite().min(0).max(5),
  parallax: UiCameraEffectSchema,
  tilt: UiCameraEffectSchema,
  idleSway: UiCameraEffectSchema,
  clickImpulse: UiCameraEffectSchema,
  dynamicFov: UiCameraEffectSchema
}).strict();
export type UiGameplayCamera = z.infer<typeof UiGameplayCameraSchema>;


export const UiDocumentSchema = z.object({
  schemaVersion: z.literal("1.0"),
  name: z.string().min(1).max(100),
  root: UiNodeSchema,
  spatial3d: UiSpatial3DSchema.optional(),
  spatialMode: z.enum(["normal","advanced","hybrid"]).optional(),
  spatialTarget: z.enum(["hud","world"]).optional(),
  hudDistance: z.number().finite().min(2).max(60).optional(),
  spatialParts: z.array(UiSpatialPartSchema).max(32).optional(),
  gameplayCamera: UiGameplayCameraSchema.optional(),
  motion: z.array(UiMotionActionSchema).max(250).optional(),
  responsive: z.array(UiResponsiveRuleSchema).max(250).optional(),
  interactions: z.array(UiInteractionActionSchema).max(250).optional(),
  tokens: z.array(UiDesignTokenSchema).max(100).optional(),
  componentDefinitions: z.array(UiComponentDefinitionSchema).max(25).optional()
}).strict().superRefine((document, context) => {
  const seen = new Set<string>();
  let uploadedImageCharacters = 0;
  const componentByClass = new Map(components.map((component) => [component.className.toLowerCase(), component]));

  const visit = (node: UiNode, path: (string | number)[]) => {
    if (seen.has(node.id)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [...path, "id"],
        message: "Identificador duplicado: " + node.id
      });
    }
    seen.add(node.id);
    uploadedImageCharacters += node.editorData?.uploadedImage?.dataUrl.length ?? 0;
    if (node.editorData?.uploadedImage && !["ImageLabel", "ImageButton"].includes(node.className)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [...path, "editorData", "uploadedImage"],
        message: "Imagens enviadas só podem pertencer a ImageLabel ou ImageButton."
      });
    }

    const component = componentByClass.get(node.className.toLowerCase());
    if (component) {
      for (const [propertyName, value] of Object.entries(node.properties)) {
        const definition = getComponentProperties(component.className).find((property) => property.name === propertyName);
        if (definition && !matchesRobloxPropertyType(definition.type, value)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [...path, "properties", propertyName],
            message: "A propriedade " + propertyName + " da classe " + node.className + " exige o tipo " + definition.type + "."
          });
        }
      }
    }

    node.children.forEach((child, index) => visit(child, [...path, "children", index]));
  };

  visit(document.root, ["root"]);
  if (document.spatialTarget && !document.spatial3d && !document.spatialParts?.length) context.addIssue({
    code:z.ZodIssueCode.custom,path:["spatialTarget"],message:"Destino 3D exige Part ou painel espacial." });
  if (document.spatialParts?.length && !document.spatial3d && document.spatialMode!=="hybrid") context.addIssue({
    code: z.ZodIssueCode.custom,path:["spatialParts"],message:"Parts sem painel principal exigem spatialMode hybrid." });
  if (document.spatialMode==="hybrid" && (document.spatial3d || !document.spatialParts?.length)) context.addIssue({
    code:z.ZodIssueCode.custom,path:["spatialMode"],message:"O modo híbrido precisa de Parts e de uma ScreenGui sem painel principal." });
  if (document.spatialMode==="advanced" && !document.spatial3d) context.addIssue({
    code:z.ZodIssueCode.custom,path:["spatialMode"],message:"O modo avançado exige SurfaceGui principal." });
  if (document.spatialMode==="normal" && (!document.spatial3d || document.spatialParts?.length)) context.addIssue({
    code:z.ZodIssueCode.custom,path:["spatialMode"],message:"O modo normal deve ter uma única Part e SurfaceGui." });
  const partIds = new Set<string>();
  const partNames = new Set<string>(document.spatial3d ? [document.spatial3d.partName] : []);
  document.spatialParts?.forEach((part, index) => {
    if (partIds.has(part.id)) context.addIssue({ code: z.ZodIssueCode.custom,
      path: ["spatialParts", index, "id"], message: "ID de Part duplicado." });
    if (partNames.has(part.name)) context.addIssue({ code: z.ZodIssueCode.custom,
      path: ["spatialParts", index, "name"], message: "Nome de Part duplicado." });
    if (part.name + "UI" === document.root.name) context.addIssue({
      code: z.ZodIssueCode.custom, path: ["spatialParts",index,"name"],
      message: "Nome de ScreenGui secundária colide com o painel principal."
    });
    partIds.add(part.id);
    partNames.add(part.name);
    part.nodes.forEach((node, nodeIndex) => {
      if (!getComponentProperties(node.className).some(property => property.name === "Position")) context.addIssue({
        code: z.ZodIssueCode.custom, path: ["spatialParts", index, "nodes", nodeIndex],
        message: "Somente GuiObjects podem ser filhos diretos da SurfaceGui." });
      visit(node, ["spatialParts", index, "nodes", nodeIndex]);
    });
  });

  const tokenIds = new Set<string>();
  for (const [index, token] of (document.tokens ?? []).entries()) {
    if (tokenIds.has(token.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ["tokens", index, "id"], message: "Token duplicado." });
    tokenIds.add(token.id);
  }
  const definitionIds = new Set<string>();
  for (const [index, definition] of (document.componentDefinitions ?? []).entries()) {
    if (definitionIds.has(definition.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ["componentDefinitions", index, "id"], message: "Componente duplicado." });
    definitionIds.add(definition.id);
    const variants = new Set<string>();
    for (const [variantIndex, variant] of definition.variants.entries()) {
      if (variants.has(variant.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ["componentDefinitions", index, "variants", variantIndex, "id"], message: "Variante duplicada." });
      variants.add(variant.id);
      let count = 0;
      const traverse = (node: UiNode) => {
        count++;
        uploadedImageCharacters += node.editorData?.uploadedImage?.dataUrl.length ?? 0;
        if (!componentByClass.has(node.className.toLowerCase())) context.addIssue({
          code: z.ZodIssueCode.custom, path: ["componentDefinitions", index, "variants", variantIndex, "root"], message: "Classe não permitida no componente."
        });
        node.children.forEach(traverse);
      };
      traverse(variant.root);
      if (count > 250) context.addIssue({ code: z.ZodIssueCode.custom,
        path: ["componentDefinitions", index, "variants", variantIndex, "root"], message: "Máximo de 250 nós por variante." });
    }
  }
  const checkBindings = (node: UiNode, path: (string | number)[]) => {
    if (node.editorData?.componentRef) {
      const reference = node.editorData.componentRef;
      const definition = document.componentDefinitions?.find((item) => item.id === reference.definitionId);
      if (!definition?.variants.some((variant) => variant.id === reference.variantId)) context.addIssue({
        code: z.ZodIssueCode.custom, path: [...path, "editorData", "componentRef"], message: "Componente ou variante inexistente."
      });
    }
    for (const [name, tokenId] of Object.entries(node.editorData?.tokenBindings ?? {})) {
      const token = document.tokens?.find((item) => item.id === tokenId);
      const propertyDefinition = getComponentProperties(node.className).find((item) => item.name === name);
      if (!token || !propertyDefinition || !matchesRobloxPropertyType(propertyDefinition.type, token.value)) context.addIssue({
        code: z.ZodIssueCode.custom, path: [...path, "editorData", "tokenBindings", name], message: "Token inexistente ou incompatível com a propriedade."
      });
    }
    node.children.forEach((child, index) => checkBindings(child, [...path, "children", index]));
  };
  checkBindings(document.root, ["root"]);
  document.componentDefinitions?.forEach((definition, index) => {
    definition.variants.forEach((variant, variantIndex) =>
      checkBindings(variant.root, ["componentDefinitions", index, "variants", variantIndex, "root"]));
  });
  const nodesById = new Map<string, UiNode>();
  const collect = (node: UiNode) => { nodesById.set(node.id, node); node.children.forEach(collect); };
  collect(document.root);
  document.spatialParts?.forEach(part => part.nodes.forEach(collect));
  document.responsive?.forEach((rule, index) => {
    const node = nodesById.get(rule.nodeId);
    if (!node || node.className === "ScreenGui") {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["responsive", index, "nodeId"], message: "A regra referencia um elemento visual inexistente." });
      return;
    }
    for (const property of Object.keys(rule.properties)) {
      if (!getComponentProperties(node.className).some((definition) => definition.name === property)) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["responsive", index, "properties", property], message: "Propriedade responsiva incompatível." });
      }
    }
  });
  document.interactions?.forEach((action, index) => {
    const source = nodesById.get(action.nodeId);
    const target = nodesById.get(action.targetId);
    if (!source || !componentByClass.get(source.className.toLowerCase())?.inherits?.includes("GuiButton")) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["interactions", index, "nodeId"], message: "A interação deve partir de um GuiButton existente." });
    }
    if (!target || !componentByClass.get(target.className.toLowerCase())?.inherits?.includes(action.kind === "setText" ? "GuiText" : "GuiObject")) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["interactions", index, "targetId"], message: "Destino da interação incompatível com a ação." });
    }
  });
  document.motion?.forEach((action, index) => {
    const node = nodesById.get(action.nodeId);
    if (!node) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["motion", index, "nodeId"], message: "A ação referencia um elemento inexistente." });
      return;
    }
    const component = componentByClass.get(node.className.toLowerCase());
    const inherited = component?.inherits ?? [];
    const isGui = inherited.includes("GuiObject");
    if (!isGui) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["motion", index, "trigger"], message: "Evento incompatível com a classe de destino." });
    }
    if (action.property === "TextTransparency" && !inherited.includes("GuiText") ||
        action.property === "ImageTransparency" && !inherited.includes("GuiImage")) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["motion", index, "property"], message: "Propriedade animada incompatível com o elemento." });
    }
  });
  if (uploadedImageCharacters > 32 * 1024 * 1024) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["root"],
      message: "O total de imagens enviadas no documento não pode ultrapassar 32 MB."
    });
  }
});

export type UiDocument = z.infer<typeof UiDocumentSchema>;
