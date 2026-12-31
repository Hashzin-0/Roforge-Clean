"use client";
import {FloatingField} from "@/components/ui/floating-field";

import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import {
  AlignLeft, ChevronDown, ClipboardPaste, Code2, Copy, Scissors,
  Frame, GripVertical, Hand, Image as ImageIcon, Layers3,
  PanelLeft, PanelRight, Plus, Redo2, Search, Settings2, Shapes, Trash2, Type, Undo2, ZoomIn, ZoomOut, Monitor, Smartphone, Tablet
} from "lucide-react";
import { components, getComponentProperties } from "@/lib/registry/components";
import type { RobloxPropertyValue } from "@/lib/ui/roblox-values";
import { formatUdim2Scale, normalizeUdim2Number, parseUdim2ScaleInput } from "@/lib/ui/udim2-input";
import {
  addChild, addSibling, cloneNodeWithFreshIds, createDefaultDocument, createNodeForClass, findNode, findParentId,
  getRobloxPropertyDefault, removeNode, removeNodeProperty, renameNode, reorderNode, updateNodeProperty,
  updateNodeUploadedImage, updateNodeVectorShape
} from "@/lib/ui/editor-document";
import { ExportDialog } from "./export-dialog";
import { GraphyTextStudio } from "./graphy-text-studio";
import { GraphyMaterialText } from "./graphy-material-text";
import type { GraphyVariantOptions } from "@/lib/ui/graphy-variant-options";
import { CommunityUiEngine } from "./community-ui-engine";
import { IconStudio } from "./icon-studio";
import { importCommunityUiDocument } from "@/lib/ui/community-ui";
import { applyGraphyMaterial, graphyFontCss, replaceGraphyNode, updateGraphyVariantOptions, isGraphyTextGradient, type GraphyMaterialId } from "@/lib/ui/graphy-text-material";
import { remapMotionActions } from "@/lib/ui/motion-clipboard";
import { motionPreviewOverrides, motionSourceValue, type MotionPreviewValue, type MotionPointer } from "@/lib/ui/motion-engine";
import { advanceMotionTest, dispatchMotionTestEvent, motionTestSummary, newMotionTest, type TestMotionResult, type TestMotionState } from "@/lib/ui/motion-test-runtime";
import { MOTION_PRESETS, createPresetAction } from "@/lib/ui/motion-presets";
import { DEVICE_PRESETS, responsiveOverrides, previewNode, setNodeResponsiveMode, normalizeResponsiveDocument } from "@/lib/ui/responsive-engine";
import { MotionTimeline } from "./motion-timeline";
import { ResponsiveStudio } from "./responsive-studio";
import { GameUiStudio } from "./game-ui-studio";
import { Editor3DStudio, Editor3DViewport, type SpatialView } from "./editor3d-studio";
import { DEFAULT_SPATIAL3D, DEFAULT_GAMEPLAY_CAMERA } from "@/lib/ui/editor3d";
import type { UiSpatialPart, UiSpatial3D } from "@/lib/ui/schema";
import { insertGameUiPreset, type GameUiPresetId } from "@/lib/ui/game-ui-presets";
import { applyUiInteractions, overlayUiInteractions, remapUiInteractions, type UiPreviewPatch } from "@/lib/ui/game-ui-interactions";
import { ScaledText } from "./scaled-text";
import { RobloxPreviewImage } from "./roblox-preview-image";
import { robloxRichTextRuns } from "@/lib/ui/roblox-rich-text";
import { gradientCss as previewGradientCss } from "@/lib/ui/roblox-gradient-preview";
import { previewCanvasDimensions, previewScrollAxes } from "@/lib/ui/roblox-scrolling-preview";
import { previewGridCells } from "@/lib/ui/roblox-grid-preview";
import { previewFlexDistribution, previewFlexItem } from "@/lib/ui/roblox-flex-preview";
import { CompositionStudio } from "./composition-studio";
import { GraphicEffectsStudio } from "./graphic-effects-studio";
import { unbindDesignToken } from "@/lib/ui/design-tokens";
import { SequencePropertyEditor } from "./sequence-editor";
import { buildRoundedVectorPath } from "@/lib/ui/vector-geometry";
import { cornerRadii, isBorderStroke, legacyBorderOutward, roundedRectPath, strokeGeometry } from "@/lib/ui/roblox-appearance";
import { graphicStrokeWidth, strokeDashArray, type StrokeStyle } from "@/lib/ui/graphic-strokes";
import { previewGraphicAppearance, nativeGraphicBackground } from "@/lib/ui/graphic-appearance-preview";
import { browserPreviewSupports } from "@/lib/ui/property-preview-coverage";
import { BrushSurface, BrushQuickControls, SmartBrushPanel, loadBrushes, saveBrushes, type BrushBounds, type BrushVariant } from "./smart-brush";
import { DEFAULT_BRUSH, stepBrushVariant, type BrushSettings } from "@/lib/brush/engine";
import { VectorShapeOverlay, VectorShapeToolbar, type VectorShapeBounds, type VectorShapeTool } from "./vector-shape-tools";
import { UiDocumentSchema } from "@/lib/ui/schema";
import { canConvertFrameToVector, frameToVector } from "@/lib/ui/graphy-conversion";
import { applyApiOperations } from "@/lib/ui/api-operations";
import { useCloudProjects } from "@/lib/cloud/use-cloud-projects";
import { useMcpEditorBridge } from "@/lib/cloud/use-mcp-editor-bridge";
import type { UploadedImageAsset, UiDocument, UiNode, UiMotionAction, UiInteractionAction, VectorShape, GraphicStroke } from "@/lib/ui/schema";

type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "center";

type TreePointerDragState = { nodeId: string; pointerId: number; startX: number; startY: number; active: boolean };

type DragState = {
  nodeIds: string[];
  mode: "move" | "resize";
  resizeHandle: ResizeHandle;
  startX: number;
  startY: number;
  zoom: number;
  startDocument: UiDocument;
  startNodes: Record<string, UiNode>;
  bounds: { left: number; top: number; right: number; bottom: number };
  surfaceStart?: { x: number; y: number };
  surfacePointFromClient?: (clientX: number, clientY: number) => { x: number; y: number } | null;
};

function canContainNodeClass(parent: UiNode, childClassName: string): boolean {
  if (parent.className === "ViewportFrame") return false;
  if (parent.className === "ScreenGui") {
    const childProperties = getComponentProperties(childClassName);
    return ["Position", "Size", "AnchorPoint"].every((name) => childProperties.some((property) => property.name === name));
  }
  const child = components.find((item) => item.className === childClassName);
  const parentComponent = components.find((item) => item.className === parent.className);
  return Boolean(child?.parentClasses?.some((parentClass) =>
    parentClass === parent.className || parentComponent?.inherits?.includes(parentClass)
  ));
}

function findInsertionParentId(document: UiDocument, selectedId: string, childClasses: string[]): string | undefined {
  let candidateId: string | undefined = selectedId;
  while (candidateId) {
    const candidate = findNode(document.root, candidateId);
    if (candidate && childClasses.every((className) => canContainNodeClass(candidate, className))) return candidate.id;
    candidateId = findParentId(document.root, candidateId) ?? undefined;
  }
  return undefined;
}

function readImageDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Não foi possível ler o arquivo."));
    reader.onerror = () => reject(new Error("Falha ao ler a imagem selecionada."));
    reader.readAsDataURL(file);
  });
}


/** Inspect magic bytes instead of trusting file extensions or browser-supplied MIME types.
 * Animated/modern browser formats are decoded into a safe, static PNG for Studio. */
async function prepareUploadedImage(file: File): Promise<UploadedImageAsset> {
  if (!file.size || file.size > 8 * 1024 * 1024) throw new Error("A imagem deve ter entre 1 byte e 8 MB.");
  const bytes = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const text = String.fromCharCode(...bytes);
  const isPng = bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((item, index) => bytes[index] === item);
  const isJpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const isWebp = text.startsWith("RIFF") && text.slice(8, 12) === "WEBP";
  const isGif = text.startsWith("GIF87a") || text.startsWith("GIF89a");
  const isAvif = text.slice(4, 8) === "ftyp" && ["avif", "avis"].includes(text.slice(8, 12));
  if (!isPng && !isJpeg && !isWebp && !isGif && !isAvif) {
    throw new Error("Formato não reconhecido. Selecione PNG, JPEG, WebP, GIF ou AVIF.");
  }
  const prefix = file.name.replace(/\.[^.]+$/, "").replace(/[\\/\x00-\x1f]/g, "_").slice(0, 235) || "Image";
  if (isPng || isJpeg) {
    const encoded = await readImageDataUrl(file);
    const base64 = encoded.slice(encoded.indexOf(",") + 1);
    const mimeType = isPng ? "image/png" : "image/jpeg";
    return { fileName: prefix + (isPng ? ".png" : ".jpg"), mimeType, dataUrl: "data:" + mimeType + ";base64," + base64 };
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("O navegador não conseguiu decodificar a imagem. Converta-a para PNG e tente novamente.");
  }
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width > 16384 || bitmap.height > 16384) throw new Error("Dimensões de imagem inválidas.");
    const scale = Math.min(1, 4096 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível criar a prévia da imagem.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/png");
    if (dataUrl.length > 11_185_000) throw new Error("O PNG convertido ultrapassou 8 MB. Reduza a resolução.");
    return { fileName: prefix + ".png", mimeType: "image/png", dataUrl };
  } finally {
    bitmap.close();
  }
}

const resizeHandles: ResizeHandle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w", "center"];

type TypedRobloxValue = Exclude<RobloxPropertyValue, string | number | boolean>;

function isTyped<T extends TypedRobloxValue["type"]>(value: RobloxPropertyValue | undefined, type: T): value is Extract<TypedRobloxValue, { type: T }> {
  return typeof value === "object" && value !== null && "type" in value && value.type === type;
}

function colorToHex(value: RobloxPropertyValue | undefined): string {
  if (!isTyped(value, "Color3")) return "#334033";
  const channel = (number: number) => Math.round(number * 255).toString(16).padStart(2, "0");
  return `#${channel(value.r)}${channel(value.g)}${channel(value.b)}`;
}

function hexToColor(hex: string): RobloxPropertyValue {
  const normalized = hex.replace("#", "");
  return {
    type: "Color3",
    r: parseInt(normalized.slice(0, 2), 16) / 255,
    g: parseInt(normalized.slice(2, 4), 16) / 255,
    b: parseInt(normalized.slice(4, 6), 16) / 255
  };
}

function dimension(value: RobloxPropertyValue | undefined, axis: "x" | "y"): string | undefined {
  if (!isTyped(value, "UDim2")) return undefined;
  const part = value[axis];
  return `calc(${part.scale * 100}% + ${part.offset}px)`;
}

function colorCss(value: RobloxPropertyValue | undefined, transparency: number): string {
  if (!isTyped(value, "Color3")) return `rgba(51, 64, 51, ${1 - transparency})`;
  return `rgba(${Math.round(value.r * 255)}, ${Math.round(value.g * 255)}, ${Math.round(value.b * 255)}, ${1 - transparency})`;
}

function getNumber(value: RobloxPropertyValue | undefined, fallback = 0): number {
  return typeof value === "number" ? value : fallback;
}

function getBoolean(value: RobloxPropertyValue | undefined, fallback = true): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function getText(value: RobloxPropertyValue | undefined, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function getUdim2(value: RobloxPropertyValue | undefined, fallback: "position" | "size" | "zero" = "size") {
  if (isTyped(value, "UDim2")) return value;
  const scale = fallback === "position" ? 0.5 : fallback === "size" ? 0.25 : 0;
  return {
    type: "UDim2" as const,
    x: { scale, offset: 0 },
    y: { scale, offset: 0 }
  };
}

function getParentDimensions(document: UiDocument, nodeId: string, viewport = { width: 960, height: 540 }): { width: number; height: number } {
  const parentId = findParentId(document.root, nodeId);
  if (!parentId) return viewport;
  const parent = findNode(document.root, parentId);
  if (!parent || parent.className === "ScreenGui") return viewport;
  const parentDimensions = getParentDimensions(document, parent.id, viewport);
  const size = getUdim2(parent.properties.Size, "size");
  return {
    width: size.x.scale * parentDimensions.width + size.x.offset,
    height: size.y.scale * parentDimensions.height + size.y.offset
  };
}

function getNodeRect(document: UiDocument, node: UiNode, viewport = { width: 960, height: 540 }) {
  const parentDimensions = getParentDimensions(document, node.id, viewport);
  const position = getUdim2(node.properties.Position, "position");
  const size = getUdim2(node.properties.Size, "size");
  const width = size.x.scale * parentDimensions.width + size.x.offset;
  const height = size.y.scale * parentDimensions.height + size.y.offset;
  const anchor = isTyped(node.properties.AnchorPoint, "Vector2") ? node.properties.AnchorPoint : { type: "Vector2" as const, x: 0.5, y: 0.5 };
  const positionX = position.x.scale * parentDimensions.width + position.x.offset;
  const positionY = position.y.scale * parentDimensions.height + position.y.offset;
  const left = positionX - anchor.x * width;
  const top = positionY - anchor.y * height;
  return { left, top, right: left + width, bottom: top + height, parentDimensions };
}

function getCanvasParentOrigin(document: UiDocument, nodeId: string, viewport = { width: 960, height: 540 }): { left: number; top: number } {
  let parentId = findParentId(document.root, nodeId);
  let left = 0;
  let top = 0;
  while (parentId && parentId !== document.root.id) {
    const parent = findNode(document.root, parentId);
    if (!parent) break;
    const parentRect = getNodeRect(document, parent, viewport);
    left += parentRect.left;
    top += parentRect.top;
    parentId = findParentId(document.root, parentId);
  }
  return { left, top };
}

function getNodeCanvasRect(document: UiDocument, node: UiNode, viewport = { width: 960, height: 540 }) {
  const rect = getNodeRect(document, node, viewport);
  const origin = getCanvasParentOrigin(document, node.id, viewport);
  return {
    left: rect.left + origin.left,
    top: rect.top + origin.top,
    right: rect.right + origin.left,
    bottom: rect.bottom + origin.top
  };
}

function flattenNodes(node: UiNode, depth = 0): Array<{ node: UiNode; depth: number }> {
  return [{ node, depth }, ...node.children.flatMap((child) => flattenNodes(child, depth + 1))];
}

function alignment(value: string): "flex-start" | "center" | "flex-end" | "stretch" {
  if (value === "Left" || value === "Top" || value === "Start") return "flex-start";
  if (value === "Right" || value === "Bottom" || value === "End") return "flex-end";
  if (value === "Fill") return "stretch";
  return "center";
}

function RotationHandle({ node, onRotate }: {node:UiNode; onRotate:(id:string, phase:"start"|"change"|"end", angle:number)=>void}) {
  const drag = useRef<{pointerId:number; x:number; y:number; angle:number; rotation:number} | null>(null);
  return <button type="button" className="studio-rotation-handle" aria-label="Girar elemento" title="Arraste para girar"
    onPointerDown={event => {
      event.preventDefault(); event.stopPropagation();
      const rect = event.currentTarget.closest(".roforge-canvas-node")?.getBoundingClientRect();
      if (!rect) return;
      const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
      drag.current={pointerId:event.pointerId,x,y,angle:Math.atan2(event.clientY-y,event.clientX-x),
        rotation:typeof node.properties.Rotation === "number" ? node.properties.Rotation : 0};
      onRotate(node.id,"start",drag.current.rotation); event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      const current=drag.current; if (!current || current.pointerId !== event.pointerId) return;
      event.stopPropagation();
      let angle=current.rotation+(Math.atan2(event.clientY-current.y,event.clientX-current.x)-current.angle)*180/Math.PI;
      if (event.shiftKey) angle=Math.round(angle/15)*15;
      onRotate(node.id,"change",Math.round(angle*10)/10);
    }}
    onPointerUp={event => { if (drag.current?.pointerId === event.pointerId) {drag.current=null;onRotate(node.id,"end",0);} }}
    onPointerCancel={() => {if(drag.current){drag.current=null;onRotate(node.id,"end",0);}}}
    onKeyDown={event => {
      if(event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault(); const rotation=typeof node.properties.Rotation === "number" ? node.properties.Rotation : 0;
      onRotate(node.id,"start",rotation);onRotate(node.id,"change",rotation+(event.key === "ArrowRight" ? 1 : -1)*(event.shiftKey?15:1));onRotate(node.id,"end",0);
    }}>↻</button>;
}

function RenderNode({
  node, selectedId, selectedIds, onSelect, onPointerStart, managedByLayout = false, showResizeHandle = true, motionOverrides, onMotionPointer, onTestMotion, gamePreviewEnabled = false, onActivate, layoutStyle, onRotate
}: {
  node: UiNode;
  selectedId: string;
  selectedIds: string[];
  onSelect: (id: string) => void;
  onPointerStart: (event: PointerEvent<HTMLElement>, node: UiNode, mode: "move" | "resize", handle?: ResizeHandle) => void;
  onRotate?: (id:string, phase:"start"|"change"|"end", angle:number)=>void;
  managedByLayout?: boolean;
  layoutStyle?: CSSProperties;
  showResizeHandle?: boolean;
  motionOverrides?: Map<string, MotionPreviewValue>;
  onMotionPointer?: (x: number, y: number) => void;
  onTestMotion?: (nodeId: string, trigger: UiMotionAction["trigger"], pointer?: MotionPointer) => void;
  gamePreviewEnabled?: boolean;
  onActivate?: (nodeId: string) => void;
}) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const [measuredSize, setMeasuredSize] = useState({ width: 0, height: 0 });
  const [pageIndex, setPageIndex] = useState(0);
  const isRenderableGui = !["UIListLayout", "UIGridLayout", "UIPageLayout", "UITableLayout", "UIFlexItem", "UICorner", "UIStroke", "UIShadow", "UIBlur", "UIGradient", "UIPadding", "UIAspectRatioConstraint", "UISizeConstraint", "UITextSizeConstraint", "UIScale"].includes(node.className);
  useEffect(() => {
    if (!isRenderableGui || !nodeRef.current) return;
    const target = nodeRef.current;
    const resize = () => {
      const next = { width: target.clientWidth, height: target.clientHeight };
      setMeasuredSize((current) => current.width === next.width && current.height === next.height ? current : next);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(target);
    return () => observer.disconnect();
  }, [isRenderableGui]);
  useEffect(() => {
    if (!isRenderableGui || node.className !== "ScrollingFrame" || !nodeRef.current) return;
    const value = node.properties.CanvasPosition;
    if (!value || typeof value !== "object" || value.type !== "Vector2") return;
    nodeRef.current.scrollLeft = value.x;
    nodeRef.current.scrollTop = value.y;
  }, [isRenderableGui, node.className, node.properties.CanvasPosition]);
  if (!isRenderableGui) return null;
  const isSelected = selectedIds.includes(node.id);
  const isGuiButton = node.className === "TextButton" || node.className === "ImageButton";
  const position = node.properties.Position;
  const size = node.properties.Size;
  const anchor = node.properties.AnchorPoint;
  const motionOverride = motionOverrides?.get(node.id);
  const renderedProperties = motionOverride ? { ...node.properties, ...motionOverride } : node.properties;
  const transparency = Math.min(1, Math.max(0, getNumber(renderedProperties.BackgroundTransparency)));
  const corner = node.className === "ScrollingFrame" ? undefined : node.children.find((child) => child.className === "UICorner");
  const strokeNodes = node.children.filter((child) => child.className === "UIStroke" && child.properties.Enabled !== false)
    .sort((a, b) => getNumber(a.properties.ZIndex, 1) - getNumber(b.properties.ZIndex, 1));
  const stroke = strokeNodes[0];
  const graphicStroke = strokeNodes.some(child => child.name !== "__RoforgeGlowStroke") ? undefined : node.editorData?.graphicStroke;
  const shadow = node.children.filter((child) => child.className === "UIShadow" && getBoolean(child.properties.Enabled));
  const blur = node.children.find((child) => child.className === "UIBlur" && getBoolean(child.properties.Enabled));
  const gradient = node.children.find((child) => child.className === "UIGradient" && getBoolean(child.properties.Enabled));
  const padding = node.children.find((child) => child.className === "UIPadding");
  const aspect = node.children.find((child) => child.className === "UIAspectRatioConstraint");
  const scaleModifier = node.children.find((child) => child.className === "UIScale");
  const listLayout = node.children.find((child) => child.className === "UIListLayout");
  const gridLayout = node.children.find((child) => child.className === "UIGridLayout");
  const pageLayout = node.children.find((child) => child.className === "UIPageLayout");
  const tableLayout = node.children.find((child) => child.className === "UITableLayout");
  const sizeConstraint = node.children.find((child) => child.className === "UISizeConstraint");
  const realSize = { width: measuredSize.width || 240, height: measuredSize.height || 140 };
  const radii = corner ? cornerRadii(corner, realSize.width, realSize.height) : undefined;
  const cornerRadius = radii ? [radii.topLeft, radii.topRight, radii.bottomRight, radii.bottomLeft].map((value) => value + "px").join(" ") : undefined;
  const radiusInVectorUnits = (name: string) => {
    const value = corner?.properties[name] ?? corner?.properties.CornerRadius;
    return isTyped(value, "UDim") ? value.scale * 1000 + value.offset * (1000 / 1024) : 0;
  };
  const vectorCornerRadii = {
    topLeft: radiusInVectorUnits("TopLeftRadius"), topRight: radiusInVectorUnits("TopRightRadius"),
    bottomRight: radiusInVectorUnits("BottomRightRadius"), bottomLeft: radiusInVectorUnits("BottomLeftRadius")
  };
  const strokeWidth = stroke ? getNumber(stroke.properties.Thickness, 1) : 0;
  const strokeColor = stroke ? colorToHex(stroke.properties.Color) : "#8ebc70";
  const shadowCss = shadow.map((item) => {
    const offset = getUdim2(item.properties.Offset, "zero");
    const spread = getUdim2(item.properties.Spread, "zero");
    const blur = isTyped(item.properties.BlurRadius, "UDim") ? item.properties.BlurRadius.offset : 0;
    const color = colorToHex(item.properties.Color);
    const alpha = 1 - getNumber(item.properties.Transparency);
    const inset = getBoolean(item.properties.Inset) ? " inset" : "";
    return `${offset.x.offset}px ${offset.y.offset}px ${Math.max(0, blur)}px ${Math.min(spread.x.offset, spread.y.offset)}px ${color}${inset}`.replace(color, `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`);
  }).join(", ");
  const gradientOpacityAt = (time: number) => {
    if (!gradient || !isTyped(gradient.properties.Transparency, "NumberSequence")) return 1;
    const stops = gradient.properties.Transparency.keypoints;
    const nextIndex = stops.findIndex((stop) => stop.time >= time);
    if (nextIndex <= 0) return 1 - stops[0].value;
    const previous = stops[nextIndex - 1];
    const next = stops[nextIndex];
    const amount = (time - previous.time) / (next.time - previous.time);
    return 1 - (previous.value + (next.value - previous.value) * amount);
  };
  const vectorShadowCss = shadow.filter((item) => !getBoolean(item.properties.Inset)).map((item) => {
    const offset = getUdim2(item.properties.Offset, "zero");
    const blur = isTyped(item.properties.BlurRadius, "UDim") ? item.properties.BlurRadius.offset : 0;
    const color = colorToHex(item.properties.Color);
    const alpha = 1 - getNumber(item.properties.Transparency);
    return `drop-shadow(${offset.x.offset}px ${offset.y.offset}px ${Math.max(0, blur)}px color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent))`;
  }).join(" ");
  // Graphy owns a text material. Its generated native gradient must not fill the GUI rectangle.
  const graphyGradient = isGraphyTextGradient(node, gradient);
  const gradientFillCss = gradient && !graphyGradient ? previewGradientCss(gradient, 1 - transparency) : undefined;
  const vectorGradientId = "roforge-vector-gradient-" + node.id.replace(/[^a-zA-Z0-9_-]/g, "");
  const vectorClipId = "roforge-vector-clip-" + node.id.replace(/[^a-zA-Z0-9_-]/g, "");
  const insetVectorShadows = shadow.filter((item) => getBoolean(item.properties.Inset));
  const udimCss = (value: RobloxPropertyValue | undefined, axis: "x" | "y") => isTyped(value, "UDim")
    ? (value.scale * (axis === "x" ? realSize.width : realSize.height) + value.offset) + "px" : "0px";
  const anchorX = isTyped(anchor, "Vector2") ? anchor.x : 0.5;
  const anchorY = isTyped(anchor, "Vector2") ? anchor.y : 0.5;
  const activeFlowLayout = listLayout ?? pageLayout;
  const layoutDirection = activeFlowLayout && isTyped(activeFlowLayout.properties.FillDirection, "EnumItem") && activeFlowLayout.properties.FillDirection.value === "Horizontal" ? "row" : "column";
  const horizontalAlignment = listLayout && isTyped(listLayout.properties.HorizontalAlignment, "EnumItem") ? listLayout.properties.HorizontalAlignment.value : "Center";
  const verticalAlignment = listLayout && isTyped(listLayout.properties.VerticalAlignment, "EnumItem") ? listLayout.properties.VerticalAlignment.value : "Center";
  const layoutPadding = listLayout && isTyped(listLayout.properties.Padding, "UDim")
    ? listLayout.properties.Padding.offset + listLayout.properties.Padding.scale *
      (layoutDirection === "row" ? realSize.width : realSize.height) : 8;
  const isText = node.className === "TextLabel" || node.className === "TextButton" || node.className === "TextBox";
  const borderStrokes = strokeNodes.filter((item) => isBorderStroke(item, isText));
  const contextualStroke = isText ? strokeNodes.find((item) => !isBorderStroke(item, true)) : undefined;
  const legacyThickness = Math.max(0, getNumber(node.properties.BorderSizePixel, 1));
  const legacyBorderMode = isTyped(node.properties.BorderMode, "EnumItem") ? node.properties.BorderMode.value : "Outline";
  const isImage = node.className === "ImageLabel" || node.className === "ImageButton";
  const imageScaleMode = isTyped(node.properties.ScaleType, "EnumItem") ? node.properties.ScaleType.value : "Stretch";
  const textXAlignment = isTyped(node.properties.TextXAlignment, "EnumItem") ? node.properties.TextXAlignment.value : "Center";
  const textYAlignment = isTyped(node.properties.TextYAlignment, "EnumItem") ? node.properties.TextYAlignment.value : "Center";
  const textFont = isTyped(node.properties.Font, "EnumItem") ? node.properties.Font.value : "Legacy";
  const vectorShape = node.editorData?.vectorShape;
  const graphicAppearance = !vectorShape ? node.editorData?.graphicAppearance : undefined;
  const appearancePreview = previewGraphicAppearance(graphicAppearance, node.editorData?.uploadedImage?.dataUrl, nativeGraphicBackground(node));
  // GuiObject.BorderSizePixel and child UIStroke are separate native outlines.
  const legacyBorder = !vectorShape && legacyThickness > 0 && !(graphicStroke && graphicStroke.width > 0);
  const sortOrder = listLayout ?? gridLayout ?? pageLayout ?? tableLayout;
  const sortMode = isTyped(sortOrder?.properties.SortOrder, "EnumItem") ? sortOrder.properties.SortOrder.value : "LayoutOrder";
  const sortedChildren = sortOrder && sortMode !== "Custom" ? [...node.children].sort((a, b) =>
    sortMode === "Name" ? a.name.localeCompare(b.name) :
      getNumber(a.properties.LayoutOrder) - getNumber(b.properties.LayoutOrder)) : node.children;
  const minSize = sizeConstraint && isTyped(sizeConstraint.properties.MinSize, "Vector2") ? sizeConstraint.properties.MinSize : undefined;
  const maxSize = sizeConstraint && isTyped(sizeConstraint.properties.MaxSize, "Vector2") ? sizeConstraint.properties.MaxSize : undefined;
  const autoSize = isTyped(node.properties.AutomaticSize, "EnumItem") ? node.properties.AutomaticSize.value : "None";
  const imageResampling = isTyped(node.properties.ResampleMode, "EnumItem") ? node.properties.ResampleMode.value : "Default";
  const isScrolling = node.className === "ScrollingFrame";
  const scrollAxes = previewScrollAxes(node);
  const scrollCanvas = isScrolling ? previewCanvasDimensions(node, realSize.width, realSize.height) : undefined;
  const scrollThickness = Math.max(0, getNumber(node.properties.ScrollBarThickness, 12));
  const scrollColor = colorCss(node.properties.ScrollBarImageColor3, getNumber(node.properties.ScrollBarImageTransparency));
  const aspectValue = Math.max(0.001, getNumber(aspect?.properties.AspectRatio, 1));
  const aspectAxis = isTyped(aspect?.properties.DominantAxis, "EnumItem") ? aspect.properties.DominantAxis.value : "Width";
  const previewFlex = listLayout
    ? previewFlexDistribution(listLayout, layoutDirection === "row",
      layoutDirection === "row" ? alignment(horizontalAlignment) : alignment(verticalAlignment),
      layoutDirection === "row" ? alignment(verticalAlignment) : alignment(horizontalAlignment)) : undefined;
  const textConstraint = node.children.find((child) => child.className === "UITextSizeConstraint");
  const minTextSize = textConstraint ? getNumber(textConstraint.properties.MinTextSize, 1) : 1;
  const maxTextSize = textConstraint ? getNumber(textConstraint.properties.MaxTextSize, 100) : 100;
  const originalText = getText(node.properties.Text, node.name);
  const isPlaceholder = node.className === "TextBox" && originalText === "" && Boolean(getText(node.properties.PlaceholderText));
  const text = isPlaceholder ? getText(node.properties.PlaceholderText) : originalText;
  const textRuns = robloxRichTextRuns(text,
    !isPlaceholder && getBoolean(node.properties.RichText, false),
    getNumber(node.properties.MaxVisibleGraphemes, -1));
  const textContent = textRuns.map((run, index) => <span key={index} style={run.style}>{run.text}</span>);
  const graphyId = !isPlaceholder ? node.editorData?.graphyText?.material : undefined;
  const renderedText = graphyId
    ? <GraphyMaterialText text={textRuns.map(run => run.text).join("")} font={textFont} id={graphyId} options={node.editorData?.graphyText?.variantOptions?.[graphyId]} />
    : textContent;
  const style: CSSProperties = {
    position: managedByLayout ? "relative" : "absolute",
    left: managedByLayout ? 0 : dimension(position, "x") ?? "32px",
    top: managedByLayout ? 0 : dimension(position, "y") ?? "32px",
    width: aspect && aspectAxis === "Height" ? "auto" : autoSize === "X" || autoSize === "XY" ? "max-content" : dimension(size, "x") ?? "240px",
    height: aspect && aspectAxis !== "Height" ? "auto" : autoSize === "Y" || autoSize === "XY" ? "max-content" : dimension(size, "y") ?? "140px",
    minWidth: minSize?.x,
    minHeight: minSize?.y,
    maxWidth: maxSize?.x ?? (aspect ? dimension(size, "x") : undefined),
    maxHeight: maxSize?.y ?? (aspect ? dimension(size, "y") : undefined),
    transform: (managedByLayout ? "" : `translate(${-anchorX * 100}%, ${-anchorY * 100}%)`) +
      (motionOverride && (motionOverride.PositionX !== undefined || motionOverride.PositionY !== undefined)
        ? ` translate(${motionOverride.PositionX ?? 0}px, ${motionOverride.PositionY ?? 0}px)` : ""),
    display: getBoolean(node.properties.Visible) ? (isScrolling ? "block" : gridLayout || tableLayout ? "grid" : "flex") : "none",
    flexDirection: layoutDirection,
    flexWrap: listLayout && getBoolean(listLayout.properties.Wraps, false) ? "wrap" : "nowrap",
    gridAutoFlow: gridLayout && isTyped(gridLayout.properties.FillDirection, "EnumItem") && gridLayout.properties.FillDirection.value === "Vertical" ? "column" : "row",
    gridTemplateColumns: gridLayout ? `repeat(${getNumber(gridLayout.properties.FillDirectionMaxCells) > 0 ? getNumber(gridLayout.properties.FillDirectionMaxCells) : "auto-fit"}, ${dimension(gridLayout.properties.CellSize, "x") ?? "100px"})` : undefined,
    gridAutoRows: gridLayout ? dimension(gridLayout.properties.CellSize, "y") ?? "100px" : undefined,
    columnGap: gridLayout && isTyped(gridLayout.properties.CellPadding, "UDim2") ? dimension(gridLayout.properties.CellPadding, "x") : undefined,
    rowGap: gridLayout && isTyped(gridLayout.properties.CellPadding, "UDim2") ? dimension(gridLayout.properties.CellPadding, "y") : undefined,
    alignItems: previewFlex?.alignItems ?? (layoutDirection === "row" ? alignment(verticalAlignment) : alignment(horizontalAlignment)),
    justifyContent: previewFlex?.justifyContent ?? (layoutDirection === "row" ? alignment(horizontalAlignment) : alignment(verticalAlignment)),
    gap: listLayout ? layoutPadding : 0,
    zIndex: isSelected && !gamePreviewEnabled ? 1000 : getNumber(node.properties.ZIndex, 1),
    flexShrink: 0,
    overflowX: isScrolling ? scrollAxes.x ? "auto" : "hidden" : pageLayout || node.className === "CanvasGroup" || (getBoolean(node.properties.ClipsDescendants, false) || graphicAppearance?.clipChildren) ? "hidden" : "visible",
    overflowY: isScrolling ? scrollAxes.y ? "auto" : "hidden" : pageLayout || node.className === "CanvasGroup" || getBoolean(node.properties.ClipsDescendants, false) ? "hidden" : "visible",
    overscrollBehavior: isScrolling && isTyped(node.properties.ElasticBehavior,"EnumItem") && node.properties.ElasticBehavior.value==="Never" ? "contain" : undefined,
    scrollbarColor: isScrolling ? scrollColor+" transparent" : undefined,
    scrollbarWidth: isScrolling && scrollThickness===0 ? "none" : undefined,
    backgroundColor: vectorShape || (graphicAppearance?.fills.length ?? 0) > 0 || (graphicAppearance?.filters.length ?? 0) > 0 ? "transparent" : colorCss(node.className === "CanvasGroup" ? node.properties.GroupColor3 : node.properties.BackgroundColor3, node.className === "CanvasGroup" ? 0 : transparency),
    backgroundImage: vectorShape || graphicAppearance?.fills.length ? undefined : gradientFillCss,
    backdropFilter: blur ? `blur(${(isTyped(blur.properties.Strength, "EnumItem") ? blur.properties.Strength.value : "Heavy") === "Light" ? 4 : (isTyped(blur.properties.Strength, "EnumItem") ? blur.properties.Strength.value : "Heavy") === "Medium" ? 8 : 14}px)` : undefined,
    opacity: motionOverride?.Opacity ?? (node.className === "CanvasGroup" ? 1 - getNumber(node.properties.GroupTransparency) : 1),
    boxShadow: vectorShape
      ? (isSelected ? "0 0 0 1px #a3d977, 0 0 0 4px rgba(132,190,91,.18)" : "none")
      : shadowCss || (isSelected ? "0 0 0 1px #a3d977, 0 0 0 4px rgba(132,190,91,.18)" : "none"),
    padding: padding ? `${udimCss(padding.properties.PaddingTop, "y")} ${udimCss(padding.properties.PaddingRight, "x")} ${udimCss(padding.properties.PaddingBottom, "y")} ${udimCss(padding.properties.PaddingLeft, "x")}` : undefined,
    aspectRatio: aspect ? aspectValue : undefined,
    scale: motionOverride?.Scale ?? (scaleModifier ? getNumber(scaleModifier.properties.Scale, 1) : undefined),
    borderRadius: vectorShape ? undefined : cornerRadius,
    border: "none",
    color: colorToHex(isPlaceholder ? node.properties.PlaceholderColor3 : node.properties.TextColor3),
    fontSize: String(getNumber(node.properties.TextSize, 16)) + "px",
    lineHeight: getNumber(node.properties.LineHeight, 1),
    ...graphyFontCss(textFont),
    textAlign: textXAlignment === "Left" ? "left" : textXAlignment === "Right" ? "right" : "center",
    rotate: (motionOverride?.Rotation ?? getNumber(renderedProperties.Rotation)) + "deg",
    cursor: gamePreviewEnabled ? (isGuiButton ? "pointer" : "default") : "move",
    userSelect: "none"
  };

  const imageUrl = getText(node.properties.Image);
  const uploadedImageUrl = node.editorData?.uploadedImage?.dataUrl;
  const imageSource = uploadedImageUrl || imageUrl;
  const validImageUrl = Boolean(uploadedImageUrl) || /^https?:\/\//i.test(imageUrl);
  const layoutGuiChildren = sortedChildren.filter((child) => getComponentProperties(child.className).some((item) => item.name === "Size"));
  const gridBounds = scrollCanvas ?? realSize;
  const cell = gridLayout?.properties.CellSize;
  const cellPadding = gridLayout?.properties.CellPadding;
  const gridPositions = gridLayout ? previewGridCells({
    width: gridBounds.width, height: gridBounds.height,
    cellSize: isTyped(cell,"UDim2") ? cell : {x:{scale:0,offset:100},y:{scale:0,offset:100}},
    cellPadding: isTyped(cellPadding,"UDim2") ? cellPadding : {x:{scale:0,offset:0},y:{scale:0,offset:0}},
    fillDirection: isTyped(gridLayout.properties.FillDirection,"EnumItem") && gridLayout.properties.FillDirection.value === "Vertical" ? "Vertical" : "Horizontal",
    startCorner: isTyped(gridLayout.properties.StartCorner,"EnumItem") &&
      ["TopLeft","TopRight","BottomLeft","BottomRight"].includes(gridLayout.properties.StartCorner.value)
      ? gridLayout.properties.StartCorner.value as "TopLeft"|"TopRight"|"BottomLeft"|"BottomRight" : "TopLeft",
    maxCells: getNumber(gridLayout.properties.FillDirectionMaxCells)
  },layoutGuiChildren.length) : [];
  const currentPage = layoutGuiChildren.length ? Math.min(pageIndex, layoutGuiChildren.length-1) : 0;
  const renderedChildren = sortedChildren.filter((child) =>
    !pageLayout || !getComponentProperties(child.className).some((item) => item.name === "Size") ||
      child.id === layoutGuiChildren[currentPage]?.id).map((child) => (
    <RenderNode motionOverrides={motionOverrides} gamePreviewEnabled={gamePreviewEnabled} onActivate={onActivate} onTestMotion={onTestMotion}
      key={child.id} node={child} selectedId={selectedId} selectedIds={selectedIds}
      onSelect={onSelect} onPointerStart={onPointerStart} onRotate={onRotate}
      managedByLayout={Boolean(listLayout || pageLayout || tableLayout)}
      layoutStyle={listLayout && layoutGuiChildren.includes(child)
        ? previewFlexItem(child,listLayout)
        : gridLayout && layoutGuiChildren.includes(child) ? (() => {
        const pos=gridPositions[layoutGuiChildren.indexOf(child)];
        return pos ? {position:"absolute",left:pos.left,top:pos.top,width:pos.width,height:pos.height,transform:"none"} : undefined;
      })() : undefined}
      showResizeHandle={showResizeHandle && (selectedIds.length === 1 || selectedId === child.id)} onMotionPointer={onMotionPointer} />
  ));

  return (
    <div
      ref={nodeRef}
      data-node-id={node.id}
      className={`roforge-canvas-node ${isScrolling ? "roforge-scrolling-frame" : ""} ${isSelected ? "is-selected" : ""}`}
      style={{ ...style, ...layoutStyle, ...(motionOverride?.StrokeThickness !== undefined || motionOverride?.StrokeTransparency !== undefined ? {
        boxShadow: `0 0 0 ${Math.max(0, motionOverride.StrokeThickness ?? 1)}px ${colorCss(stroke?.properties.Color, motionOverride.StrokeTransparency ?? getNumber(stroke?.properties.Transparency))}`
      } : {}), ...(isScrolling ? { "--roforge-scrollbar-size": scrollThickness+"px", "--roforge-scrollbar-color": scrollColor } as CSSProperties : {}) }}
      onMouseMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const point = { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
        if (gamePreviewEnabled) onTestMotion?.(node.id, "PointerMove", point);
        else if (onMotionPointer && motionOverride &&
          (motionOverride.PositionX !== undefined || motionOverride.PositionY !== undefined ||
           motionOverride.Rotation !== undefined || motionOverride.Scale !== undefined)) {
          onMotionPointer(point.x, point.y);
        }
      }}
      onMouseEnter={() => { if (gamePreviewEnabled) onTestMotion?.(node.id, "MouseEnter"); }}
      onMouseLeave={() => {
        if (gamePreviewEnabled) {
          onTestMotion?.(node.id, "MouseLeave");
        } else if (motionOverride) onMotionPointer?.(0, 0);
      }}
      onPointerDown={(event) => {
        if (gamePreviewEnabled) { event.stopPropagation(); return; }
        if (!event.shiftKey && !selectedIds.includes(node.id)) onSelect(node.id);
        onPointerStart(event, node, "move");
      }}
      onClick={(event) => {
        if (gamePreviewEnabled) { event.stopPropagation(); onTestMotion?.(node.id, "Activated"); if (isGuiButton) onActivate?.(node.id); }
      }}
      
      role={gamePreviewEnabled && isGuiButton ? "button" : "application"}
      tabIndex={0}
      aria-label={`${node.name}, ${node.className}`}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        if (gamePreviewEnabled) { onTestMotion?.(node.id, "Activated"); if (isGuiButton) onActivate?.(node.id); }
        else onSelect(node.id);
      }}
    >
      {graphicAppearance?.filters.filter(effect => effect.kind === "glitch").map((effect, index) => {
        const filterId = "glitch-" + Array.from(node.id, char => char.codePointAt(0)!.toString(16)).join("-") + "-" + index;
        return <svg key={filterId} aria-hidden="true" width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }}>
          <defs><filter id={filterId} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency={`0.002 ${Math.max(0.02, effect.bands / 150)}`} numOctaves="1" seed={effect.seed} result="noise" />
            <feColorMatrix in="noise" type="matrix" values="1 0 0 0 0  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 1" result="horizontal" />
            <feDisplacementMap in="SourceGraphic" in2="horizontal" scale={effect.amount * 24} xChannelSelector="R" yChannelSelector="G" />
          </filter></defs>
        </svg>;
      })}
      {graphicAppearance && (graphicAppearance.fills.length > 0 || graphicAppearance.filters.length > 0) ? <div aria-hidden="true" style={{
        position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0, borderRadius: cornerRadius,
        ...appearancePreview,
        ...(graphicAppearance.filters.some(effect => effect.kind === "glitch") ? {
          filter: "url(#glitch-" + Array.from(node.id, char => char.codePointAt(0)!.toString(16)).join("-") + "-" +
            (graphicAppearance.filters.filter(effect => effect.kind === "glitch").length - 1) + ")"
        } : {})
      }} /> : null}
      {motionOverride?.ShineProgress !== undefined ? <div aria-hidden="true" style={{
        position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none",
        borderRadius: cornerRadius, zIndex: 2
      }}><div style={{
        position: "absolute", inset: 0, transform: `translateX(${(-1.5 + 3 * motionOverride.ShineProgress) * 100}%)`,
        background: `linear-gradient(${motionOverride.ShineAngle ?? 35}deg, transparent ${(0.5 - (motionOverride.ShineWidth ?? 0.18) / 2) * 100}%, rgba(255,255,255,${motionOverride.ShineOpacity ?? 0.7}) 50%, transparent ${(0.5 + (motionOverride.ShineWidth ?? 0.18) / 2) * 100}%)`
      }} /></div> : null}
      {isText ? <span className="roforge-text-layer" style={{
        display: "flex", width: "100%", height: "100%",
        justifyContent: alignment(textXAlignment), alignItems: alignment(textYAlignment),
        opacity: 1 - Math.max(0, Math.min(1, getNumber(renderedProperties.TextTransparency))),
        WebkitTextStrokeWidth: contextualStroke ? strokeGeometry(contextualStroke, corner, realSize.width, realSize.height).thickness : (1 - getNumber(node.properties.TextStrokeTransparency, 1) > 0 ? 1 : undefined),
        WebkitTextStrokeColor: contextualStroke ? "color-mix(in srgb, " + colorToHex(contextualStroke.properties.Color) + " " + Math.round((1 - getNumber(contextualStroke.properties.Transparency)) * 100) + "%, transparent)" : "color-mix(in srgb, " + colorToHex(node.properties.TextStrokeColor3) + " " + Math.round((1 - getNumber(node.properties.TextStrokeTransparency, 1)) * 100) + "%, transparent)",
        whiteSpace: getBoolean(node.properties.TextWrapped, false) ? "normal" : "nowrap",
        textOverflow: isTyped(node.properties.TextTruncate, "EnumItem") && node.properties.TextTruncate.value === "AtEnd" ? "ellipsis" : undefined,
        direction: isTyped(node.properties.TextDirection, "EnumItem") && node.properties.TextDirection.value === "RightToLeft" ? "rtl" : "ltr"
      }}>{getBoolean(node.properties.TextScaled, false)
         ? <ScaledText text={textRuns.map((run) => run.text).join("")} minTextSize={minTextSize} maxTextSize={maxTextSize}
             wrapped={getBoolean(node.properties.TextWrapped, false)} allowOverflow={Boolean(graphyId)} weight={node.className === "TextButton" ? 600 : 400}>{renderedText}</ScaledText>
         : <span style={{ display: "block", minWidth: 0, overflow: graphyId ? "visible" : "hidden", textOverflow: "inherit" }}>{renderedText}</span>}</span> : null}
      {vectorShape ? <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
        {gradient && isTyped(gradient.properties.Color, "ColorSequence") ? (
          <defs><linearGradient id={vectorGradientId} gradientTransform={"rotate(" + getNumber(gradient.properties.Rotation) + " 500 500)"}>
            {gradient.properties.Color.keypoints.map((point, index) => (
              <stop key={index} offset={point.time} stopColor={"rgb(" + Math.round(point.color.r * 255) + " " + Math.round(point.color.g * 255) + " " + Math.round(point.color.b * 255) + ")"}
                stopOpacity={gradientOpacityAt(point.time)} />
            ))}
          </linearGradient></defs>
        ) : null}
        {insetVectorShadows.length && vectorShape.closed !== false ? (
          <defs><clipPath id={vectorClipId}><path d={buildRoundedVectorPath(vectorShape, vectorCornerRadii)} /></clipPath></defs>
        ) : null}
        {vectorShape.closed !== false ? insetVectorShadows.map((item, index) => {
          const offset = getUdim2(item.properties.Offset, "zero");
          const spread = getUdim2(item.properties.Spread, "zero");
          const blur = isTyped(item.properties.BlurRadius, "UDim") ? item.properties.BlurRadius.offset : 0;
          const color = colorToHex(item.properties.Color);
          return <path key={item.id || index} d={buildRoundedVectorPath(vectorShape, vectorCornerRadii)}
            fill="none" stroke={color} strokeWidth={Math.max(2, spread.x.offset * 2, spread.y.offset * 2)}
            strokeOpacity={1 - getNumber(item.properties.Transparency)}
            transform={`translate(${offset.x.offset} ${offset.y.offset})`}
            clipPath={`url(#${vectorClipId})`} style={{ filter: `blur(${Math.max(0, blur)}px)` }} />;
        }) : null}
        <path d={buildRoundedVectorPath(vectorShape, vectorCornerRadii)}
          style={{ filter: vectorShadowCss || undefined }}
          fillRule="evenodd"
          fill={vectorShape.closed === false ? "none" : gradientFillCss ? "url(#" + vectorGradientId + ")" : vectorShape.fill}
          stroke={stroke ? strokeColor : vectorShape.strokeWidth > 0 ? vectorShape.stroke : "none"}
          strokeOpacity={stroke ? 1 - getNumber(stroke.properties.Transparency) : 1}
          strokeWidth={stroke ? strokeWidth : vectorShape.strokeWidth}
          strokeDasharray={!stroke ? strokeDashArray(vectorShape.strokeStyle, vectorShape.strokeWidth, vectorShape.dashLength, vectorShape.dashGap) : undefined}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin={corner ? "round" : (isTyped(stroke?.properties.LineJoinMode, "EnumItem") ? stroke.properties.LineJoinMode.value.toLowerCase() as "round" | "bevel" | "miter" : "round")} strokeLinecap={!stroke && vectorShape.strokeStyle === "dashed" ? "butt" : "round"} />
      </svg> : null}
      {isImage && !vectorShape ? (validImageUrl
        ? <RobloxPreviewImage key={imageSource} source={imageSource} width={realSize.width} height={realSize.height}
            scaleType={imageScaleMode} rectOffset={node.properties.ImageRectOffset}
            rectSize={node.properties.ImageRectSize} sliceCenter={node.properties.SliceCenter}
            sliceScale={getNumber(node.properties.SliceScale, 1)}
            tileSize={node.properties.TileSize} resampleMode={imageResampling}
            tint={node.properties.ImageColor3}
            transparency={getNumber(renderedProperties.ImageTransparency)} />
        : <div className="flex flex-col items-center gap-2 text-[11px] text-white/45"><ImageIcon size={22} />ImageLabel</div>) : null}
      {node.className === "ScrollingFrame" ? <div className="pointer-events-none absolute left-2 top-2 text-[10px] text-white/40">ScrollingFrame</div> : null}
      {isScrolling && scrollCanvas ? <div className="roforge-scroll-canvas" style={{
        position:"relative", width:scrollCanvas.width, height:scrollCanvas.height, flexShrink:0,
        display:gridLayout || tableLayout ? "grid" : listLayout || pageLayout ? "flex" : "block",
        flexDirection:layoutDirection, gap:listLayout ? layoutPadding : 0,
        alignItems:style.alignItems, justifyContent:style.justifyContent,
        gridAutoFlow:style.gridAutoFlow, gridTemplateColumns:style.gridTemplateColumns,
        gridAutoRows:style.gridAutoRows, columnGap:style.columnGap, rowGap:style.rowGap
      }}>{renderedChildren}</div> : renderedChildren}
      {pageLayout && layoutGuiChildren.length > 1 && !vectorShape ? (
        <div className="roforge-page-preview-controls" onPointerDown={(event) => event.stopPropagation()}>
          <button type="button" aria-label="Página anterior" disabled={currentPage===0 && !getBoolean(pageLayout.properties.Circular,false)}
            onClick={(event) => {event.stopPropagation();setPageIndex((index)=>
              (Math.min(index,layoutGuiChildren.length-1)-1+layoutGuiChildren.length)%layoutGuiChildren.length);}}>‹</button>
          <span>Página {currentPage+1}/{layoutGuiChildren.length}</span>
          <button type="button" aria-label="Próxima página" disabled={currentPage===layoutGuiChildren.length-1 && !getBoolean(pageLayout.properties.Circular,false)}
            onClick={(event) => {event.stopPropagation();setPageIndex((index)=>(index+1)%layoutGuiChildren.length);}}>›</button>
        </div>
      ) : null}
      {!vectorShape && measuredSize.width > 0 && measuredSize.height > 0 && (legacyBorder || borderStrokes.length > 0 || (graphicStroke && graphicStroke.width > 0)) ? (
        <svg aria-hidden="true" width="100%" height="100%" viewBox={"0 0 " + measuredSize.width + " " + measuredSize.height}
          style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none", zIndex: 1 }}>
          <defs>
            {graphicStroke?.gradient && graphicStroke.style === "solid" ? (
              <linearGradient id={"roforge-graphic-stroke-gradient-" + node.id.replace(/[^a-zA-Z0-9_-]/g, "")} gradientTransform={"rotate(" + graphicStroke.gradient.angle + " .5 .5)"}>
                {graphicStroke.gradient.stops.map(stop => <stop key={stop.at} offset={stop.at} stopColor={stop.color} stopOpacity={stop.opacity} />)}
              </linearGradient>
            ) : null}
            {borderStrokes.map((item) => {
              const effect = item.children.find((child) => child.className === "UIGradient" && child.properties.Enabled !== false);
              if (!effect || !isTyped(effect.properties.Color, "ColorSequence")) return null;
              const id = "roforge-stroke-" + item.id.replace(/[^a-zA-Z0-9_-]/g, "");
              const sequence = isTyped(effect.properties.Transparency, "NumberSequence") ? effect.properties.Transparency.keypoints : null;
              const opacityAt = (time: number) => {
                if (!sequence) return 1;
                const index = sequence.findIndex((point) => point.time >= time);
                if (index < 1) return 1 - sequence[0].value;
                const previous = sequence[index - 1];
                const next = sequence[index];
                const fraction = (time - previous.time) / (next.time - previous.time);
                return 1 - (previous.value + fraction * (next.value - previous.value));
              };
              return <linearGradient key={item.id} id={id} gradientTransform={"rotate(" + getNumber(effect.properties.Rotation) + " .5 .5)"}>
                {effect.properties.Color.keypoints.map((point, index) => <stop key={index} offset={point.time}
                  stopColor={"rgb(" + Math.round(point.color.r * 255) + " " + Math.round(point.color.g * 255) + " " + Math.round(point.color.b * 255) + ")"}
                  stopOpacity={opacityAt(point.time)} />)}
              </linearGradient>;
            })}
          </defs>
          {graphicStroke && graphicStroke.width > 0 ? <path
            d={roundedRectPath(measuredSize.width, measuredSize.height,
              radii ?? { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 },
              -graphicStrokeWidth(graphicStroke, measuredSize.width, measuredSize.height) / 2)}
            stroke={graphicStroke.gradient && graphicStroke.style === "solid" ? "url(#roforge-graphic-stroke-gradient-" + node.id.replace(/[^a-zA-Z0-9_-]/g, "") + ")" : graphicStroke.color}
            strokeWidth={graphicStrokeWidth(graphicStroke, measuredSize.width, measuredSize.height)}
            strokeDasharray={strokeDashArray(graphicStroke.style, graphicStrokeWidth(graphicStroke, measuredSize.width, measuredSize.height), graphicStroke.dash, graphicStroke.gap)}
            strokeLinecap={graphicStroke.style === "dotted" ? "round" : "butt"} /> : null}
          {legacyBorder ? <path d={roundedRectPath(measuredSize.width, measuredSize.height,
              radii ?? { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 },
              legacyBorderOutward(legacyBorderMode, legacyThickness))}
            stroke={colorToHex(node.properties.BorderColor3)} strokeWidth={legacyThickness} fill="none" /> : null}
          {borderStrokes.map((item) => {
            const geometry = strokeGeometry(item, corner, measuredSize.width, measuredSize.height);
            const effect = item.children.find((child) => child.className === "UIGradient" && child.properties.Enabled !== false);
            const hasGradient = effect && isTyped(effect.properties.Color, "ColorSequence");
            return <path key={item.id} d={geometry.path} fill="none"
              stroke={hasGradient ? "url(#roforge-stroke-" + item.id.replace(/[^a-zA-Z0-9_-]/g, "") + ")" : colorToHex(item.properties.Color)}
              strokeWidth={geometry.thickness} strokeOpacity={1 - Math.min(1, Math.max(0, getNumber(item.properties.Transparency)))}
              strokeLinejoin={geometry.join} strokeMiterlimit={4} />;
          })}
        </svg>
      ) : null}
      {isSelected && !gamePreviewEnabled ? (
        <>
          {selectedId === node.id && selectedIds.length === 1 ? <span className="roforge-selection-tag">{node.name}</span> : null}
          {selectedId === node.id && showResizeHandle && onRotate && <RotationHandle node={node} onRotate={onRotate}/>}
          {selectedId === node.id && showResizeHandle ? resizeHandles.map((handle) => (
            <button
              key={handle}
              type="button"
              aria-label={handle === "center" ? "Mover elemento" : `Redimensionar elemento: ${handle}`}
              title={handle === "center" ? "Mover" : "Redimensionar"}
              className={`roforge-transform-handle roforge-handle-${handle}`}
              onPointerDown={(event) => {
                event.stopPropagation();
                onPointerStart(event, node, handle === "center" ? "move" : "resize", handle);
              }}
              onClick={(event) => event.stopPropagation()}
            />
          )) : null}
        </>
      ) : null}
    </div>
  );
}

function PropertyRow({ label, children, description, preview }: {
  label: string; children: ReactNode; description?: string; preview?: boolean;
}) {
  const hint = description ? description + " " + (preview ? "Prévia web aproximada; Roblox Studio é a referência final." : "Configurável e exportável; efeito não simulado no preview web.") : undefined;
  return <div className="roforge-property-row">
    <span title={hint}>{label}{description && preview === false ? <small className="roforge-native-only" title={hint}>Studio</small> : null}</span>
    <div>{children}</div>
  </div>;
}

function UDim2PartInput({ value, label, onCommit }: { value: number; label: string; onCommit: (value: number) => void }) {
  const formatValue = (next: number) => {
    const normalized = normalizeUdim2Number(next);
    return normalized === 0 ? "" : String(normalized);
  };
  const [draft, setDraft] = useState(() => formatValue(value));
  useEffect(() => setDraft(formatValue(value)), [value]);
  return <input type="number" step="any" aria-label={label} value={draft} placeholder="0"
    onChange={(event) => setDraft(event.target.value)}
    onBlur={() => {
      if (draft.trim() === "") { onCommit(0); setDraft(""); return; }
      const parsed = Number(draft);
      if (Number.isFinite(parsed)) {
        const normalized = normalizeUdim2Number(parsed);
        onCommit(normalized);
        setDraft(formatValue(normalized));
      } else setDraft(formatValue(value));
    }} />;
}

function UDim2PropertyEditor({ name, value, onChange }: {
  name: string;
  value: Extract<RobloxPropertyValue, { type: "UDim2" }>;
  onChange: (next: Extract<RobloxPropertyValue, { type: "UDim2" }>) => void;
}) {
  const compactValue = value.x.scale === 0 && value.y.scale === 0
    ? "" : `${formatUdim2Scale(value.x.scale)},${formatUdim2Scale(value.y.scale)}`;
  const [draft, setDraft] = useState(compactValue);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => setDraft(compactValue), [compactValue, value.x.offset, value.y.offset]);

  const commitCompact = () => {
    const parsed = parseUdim2ScaleInput(draft);
    if (!parsed) {
      setDraft(compactValue);
      return;
    }
    onChange({
      ...value,
      x: { ...value.x, scale: parsed.x },
      y: { ...value.y, scale: parsed.y }
    });
    setDraft(`${formatUdim2Scale(parsed.x)},${formatUdim2Scale(parsed.y)}`);
  };

  const updateCompact = (nextDraft: string) => {
    setDraft(nextDraft);
    // A single number is committed on blur so typing remains uninterrupted.
    // A complete X,Y pair keeps the existing immediate-update behavior.
    if (!nextDraft.includes(",")) return;
    const parsed = parseUdim2ScaleInput(nextDraft);
    if (!parsed) return;
    onChange({
      ...value,
      x: { ...value.x, scale: parsed.x },
      y: { ...value.y, scale: parsed.y }
    });
  };

  const updatePart = (axis: "x" | "y", field: "scale" | "offset", next: number) => {
    onChange({ ...value, [axis]: { ...value[axis], [field]: normalizeUdim2Number(next) } });
  };

  return <div className="roforge-udim2-editor">
    <div className="roforge-udim2-inline">
      <input type="text" inputMode="decimal" aria-label={`${name} X e Y em Scale`}
        value={draft} placeholder="0,0" onChange={(event) => updateCompact(event.target.value)}
        onBlur={commitCompact} />
      <button type="button" className="roforge-udim2-toggle"
        aria-label={`${expanded ? "Recolher" : "Expandir"} componentes de ${name}`}
        aria-expanded={expanded} title={expanded ? "Recolher Scale e Offset" : "Expandir Scale e Offset"}
        onClick={() => setExpanded((current) => !current)}>
        <ChevronDown size={14} className={expanded ? "rotate-180" : ""} />
      </button>
    </div>
    {expanded ? <div className="roforge-udim2-expanded">
      {(["x", "y"] as const).map((axis) => <section className="roforge-udim2-axis-card" key={axis} aria-label={`Eixo ${axis.toUpperCase()}`}>
        <strong>{axis.toUpperCase()}</strong>
        {(["scale", "offset"] as const).map((field) => <label className="roforge-udim2-axis-field" key={field}>
          <span>{field === "scale" ? "Scale" : "Offset"}</span>
          <UDim2PartInput value={value[axis][field]} label={`${name} ${axis.toUpperCase()} ${field}`}
            onCommit={(next) => updatePart(axis, field, next)} />
        </label>)}
      </section>)}
    </div> : null}
  </div>;
}



export default function VisualEditor({ initialDocument, initialSelectedId = "screen-root" }: { initialDocument?: UiDocument; initialSelectedId?: string }) {
  const [document, setDocument] = useState<UiDocument>(() => normalizeResponsiveDocument(initialDocument ?? createDefaultDocument()));
  const [selectedId, setSelectedId] = useState(initialSelectedId);
  const [query, setQuery] = useState("");
  const [viewControlHost, setViewControlHost] = useState<HTMLElement | null>(null);
  useEffect(() => { setViewControlHost(window.document.getElementById("studio-view-controls")); }, []);
  const [childPicker, setChildPicker] = useState<string | null>(null);
  const [childQuery, setChildQuery] = useState("");
  const [propertyMode, setPropertyMode] = useState<"graphy" | "roblox">("graphy");
  const [panels, setPanels] = useState({ tools: false, layers: false, inspector: false });
  useEffect(() => {
    if (window.matchMedia("(min-width: 1200px)").matches) setPanels({ tools: true, layers: false, inspector: true });
  }, []);
  const togglePanel = (panel: "tools" | "layers" | "inspector") => {
    setPanels(current => {
      const next = { ...current, [panel]: !current[panel] };
      if (next[panel]) {
        if (window.matchMedia("(max-width: 1199px)").matches) {
          (["tools", "layers", "inspector"] as const).forEach(key => { if (key !== panel) next[key] = false; });
        }
      }
      return next;
    });
  };
  const openLayers = () => setPanels(p => window.matchMedia("(max-width: 1199px)").matches ? { tools: false, layers: true, inspector: false } : { ...p, layers: true });
  const [activeEngine, setActiveEngine] = useState<"graphy" | "elements" | "motion" | "game-ui" | "community-ui" | "icon" | "brush">("graphy");
  const [spatialView, setSpatialView] = useState<SpatialView>("surface");
  const isSpatial = spatialView !== "surface";
  const [selectedPartId, setSelectedPartId] = useState("main");
  const [gamePreviewEnabled, setGamePreviewEnabled] = useState(false);
  const [gamePreviewPatches, setGamePreviewPatches] = useState<Map<string, UiPreviewPatch>>(() => new Map());
  const [testMotionOverrides, setTestMotionOverrides] = useState<Map<string, MotionPreviewValue>>(() => new Map());
  const [testMotionResults, setTestMotionResults] = useState<Map<number, TestMotionResult>>(() => new Map());
  const testMotionStateRef = useRef<TestMotionState | null>(null);
  const testingUi = gamePreviewEnabled || (isSpatial && spatialView === "simulate");
  const [graphyError, setGraphyError] = useState<string | null>(null);
  const [gameUiError, setGameUiError] = useState<string | null>(null);
  const [devicePreset, setDevicePreset] = useState("desktop");
  const [motionProgress, setMotionProgress] = useState(0);
  const [motionPointer, setMotionPointer] = useState({ x: 0, y: 0 });
  const motionPointerGoalRef = useRef({ x: 0, y: 0 });
  const [motionDraft, setMotionDraft] = useState<UiMotionAction | null>(null);
  const [motionPreviewIndex, setMotionPreviewIndex] = useState<number | null>(null);
  const motionAnimationRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (motionAnimationRef.current !== null) cancelAnimationFrame(motionAnimationRef.current);
  }, []);
  const [zoom, setZoom] = useState(0.8);
  const [selectedIds, setSelectedIds] = useState<string[]>([initialSelectedId]);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [snapStep, setSnapStep] = useState(8);
  const [guidesEnabled, setGuidesEnabled] = useState(true);
  const [dynamicGuideX, setDynamicGuideX] = useState<number | null>(null);
  const [dynamicGuideY, setDynamicGuideY] = useState<number | null>(null);
  const [hasClipboard, setHasClipboard] = useState(false);
  const clipboardRef = useRef<UiNode[]>([]);
  const clipboardMotionRef = useRef<UiMotionAction[]>([]);
  const clipboardInteractionRef = useRef<UiInteractionAction[]>([]);
  const spacePressedRef = useRef(false);
  const panRef = useRef<{ pointerId: number; x: number; y: number; scrollLeft: number; scrollTop: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const treePointerDragRef = useRef<TreePointerDragState | null>(null);
  const [treeDropTargetId, setTreeDropTargetId] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [imageImportMode, setImageImportMode] = useState<"selected" | "new">("new");
  const [imageImportError, setImageImportError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [motionEditIndex, setMotionEditIndex] = useState<number | null>(null);
  const [motionTrigger, setMotionTrigger] = useState<UiMotionAction["trigger"]>("Activated");
  const [motionProperty, setMotionProperty] = useState<UiMotionAction["property"]>("BackgroundTransparency");
  const [motionValue, setMotionValue] = useState(0.3);
  const [motionDuration, setMotionDuration] = useState(0.25);
  const [motionSoundId, setMotionSoundId] = useState("");
  const [motionVolume, setMotionVolume] = useState(0.5);
  const [motionError, setMotionError] = useState<string | null>(null);
  const [vectorTool, setVectorTool] = useState<VectorShapeTool>("select");
  const [brushSettings, setBrushSettings] = useState<BrushSettings>(DEFAULT_BRUSH);
  const [brushVariants, setBrushVariants] = useState<BrushVariant[]>([]);
  const [brushActive, setBrushActive] = useState(false);
  const [brushError, setBrushError] = useState<string | null>(null);
  useEffect(() => { setBrushVariants(loadBrushes()); }, []);
  const brushStrokeIndex = useRef(0);
  const nextBrushStroke = () => brushStrokeIndex.current++;
  const onBrushVariantUsed = (variant: number) => setBrushSettings(current =>
    current.activeVariant === variant ? current : { ...current, activeVariant: variant });
  useEffect(() => {
    if (!brushActive) return;
    const shortcuts = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setBrushActive(false); return; }
      const target = event.target;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat ||
          (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)))) return;
      const key = event.key.toLowerCase();
      if (!["a", "[", "]"].includes(key)) return;
      event.preventDefault();
      setBrushSettings(current => key === "a" ? { ...current, autoAlternate: !current.autoAlternate } :
        stepBrushVariant(current, current.preset === "custom" ? brushVariants.length : 5, key === "[" ? -1 : 1));
    };
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, [brushActive, brushVariants.length]);

  const [past, setPast] = useState<UiDocument[]>([]);
  const [future, setFuture] = useState<UiDocument[]>([]);
  const dragRef = useRef<DragState | null>(null);
  const spatialResizeHistoryRef = useRef<UiDocument | null>(null);
  const secondaryDragRef = useRef<{
    id: number; partId: string; nodeId: string; original: UiNode; document: UiDocument;
    start: { x: number; y: number }; mode: "move" | "resize"; handle: ResizeHandle;
    pointFromClient: (x: number, y: number) => { x: number; y: number } | null;
  } | null>(null);
  const cloud = useCloudProjects(document, (opened) => {
    setDocument(normalizeResponsiveDocument(opened));
    setSelectedId(opened.root.id);
    setSelectedIds([opened.root.id]);
    setSelectedPartId("main");
    setPast([]);
    setFuture([]);
    setGamePreviewEnabled(false);
    setGamePreviewPatches(new Map());
    setMotionPreviewIndex(null);
    setTestMotionResults(new Map());
    setTestMotionOverrides(new Map());
  });
  const selected = useMemo(() => findNode(document.root, selectedId) ??
    document.spatialParts?.flatMap(part => part.nodes).map(root => findNode(root, selectedId)).find(Boolean), [document, selectedId]);
  const activeComponent = components.find((item) => item.className === selected?.className);
  const filteredComponents = useMemo(() => components.filter((item) =>
    item.className.toLowerCase().includes(query.toLowerCase()) ||
    item.description.toLowerCase().includes(query.toLowerCase())
  ), [query]);
  const validation = useMemo(() => UiDocumentSchema.safeParse(document), [document]);
  // Both editor projections author the same 960x540 document. The physical
  // SurfaceGui resolution remains independently configurable on the PanelPart.
  const device = useMemo(() => isSpatial ? DEVICE_PRESETS[0] :
    (DEVICE_PRESETS.find((item) => item.id === devicePreset) ?? DEVICE_PRESETS[0]), [isSpatial, devicePreset]);
  useEffect(() => {
    const canvas = scrollRef.current;
    if (!canvas) return;
    const fit = () => {
      const width = Math.max(100, canvas.clientWidth - 48);
      const height = Math.max(100, canvas.clientHeight - 160);
      setZoom(Math.max(0.1, Math.min(0.8, width / device.width, height / device.height)));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    fit();
    return () => observer.disconnect();
  }, [device.width, device.height, spatialView]);
  const responsivePreview = useMemo(() => responsiveOverrides(document, device.width, device.height), [document, device.width, device.height]);
  const renderedRoot = useMemo(() =>
    overlayUiInteractions(previewNode(document.root, responsivePreview), gamePreviewPatches),
    [document.root, responsivePreview, gamePreviewPatches]);
  const motionOverrides = useMemo(() => testingUi ? testMotionOverrides : motionPreviewIndex === null ? undefined :
    motionPreviewOverrides({ ...document, motion: motionDraft ? [motionDraft] : document.motion }, motionProgress, motionDraft ? 0 : motionPreviewIndex, motionPointer),
    [testingUi, testMotionOverrides, document, motionDraft, motionPreviewIndex, motionProgress, motionPointer]);
  useEffect(() => {
    if (!testingUi) {
      testMotionStateRef.current = null;
      return;
    }
    const state = newMotionTest(document, performance.now());
    testMotionStateRef.current = state;
    setTestMotionResults(new Map(state.results));
    setTestMotionOverrides(new Map());
    let frameId = 0;
    let lastResults = "";
    const animate = (now: number) => {
      if (testMotionStateRef.current !== state) return;
      const overrides = advanceMotionTest(document, state, now, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      if (state.runs.size) setTestMotionOverrides(overrides);
      const signature = [...state.results].map(([index, result]) => index + ":" + result.status + ":" + (result.message ?? "")).join("|");
      if (signature !== lastResults) {
        lastResults = signature;
        setTestMotionResults(new Map(state.results));
      }
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frameId);
      if (testMotionStateRef.current === state) testMotionStateRef.current = null;
    };
  }, [testingUi, document]);
  const dispatchTestMotion = (nodeId: string, trigger: UiMotionAction["trigger"], pointer?: MotionPointer) => {
    if (!testingUi || !testMotionStateRef.current) return;
    const state = testMotionStateRef.current;
    const before = [...state.results].map(([index, result]) => index + ":" + result.status).join("|");
    dispatchMotionTestEvent(state, document.motion ?? [], nodeId, trigger, performance.now(), pointer);
    const after = [...state.results].map(([index, result]) => index + ":" + result.status).join("|");
    if (before !== after) setTestMotionResults(new Map(state.results));
  };
  const testMotionStatus = motionTestSummary(testMotionResults);
  const previewDocument = useMemo(() => ({ ...document, root: renderedRoot }), [document, renderedRoot]);
  const rootGroupBounds = useMemo(() => {
    const nodes = selectedIds.filter((id) => id !== document.root.id)
      .map((id) => findNode(previewDocument.root, id))
      .filter((node): node is UiNode => Boolean(node && node.properties.Position && node.properties.Size));
    if (nodes.length < 2 || new Set(nodes.map((node) => findParentId(document.root, node.id))).size !== 1) return null;
    const rects = nodes.map((node) => getNodeCanvasRect(previewDocument, node, device));
    return {
      left: Math.min(...rects.map((rect) => rect.left)),
      top: Math.min(...rects.map((rect) => rect.top)),
      right: Math.max(...rects.map((rect) => rect.right)),
      bottom: Math.max(...rects.map((rect) => rect.bottom)),
      count: nodes.length
    };
  }, [document, previewDocument, device, selectedIds]);
  const groupedComponents = useMemo(() => ([
    { name: "Containers", items: filteredComponents.filter((item) => item.category === "container") },
    { name: "Texto e botões", items: filteredComponents.filter((item) => item.category === "text") },
    { name: "Imagens e mídia", items: filteredComponents.filter((item) => item.category === "image") },
    { name: "Layout e modificadores", items: filteredComponents.filter((item) => !["container", "text", "image"].includes(item.category)) }
  ]), [filteredComponents]);

  const stopMotionPlayback = () => {
    if (motionAnimationRef.current !== null) cancelAnimationFrame(motionAnimationRef.current);
    motionAnimationRef.current = null;
  };
  const playMotionPreview = () => {
    if (!selected || selected.id === document.root.id) return;
    stopMotionPlayback();
    const action: UiMotionAction = motionDraft ?? {
      nodeId: selected.id, trigger: motionTrigger, property: motionProperty,
      value: motionValue, duration: motionDuration, volume: motionVolume
    };
    setMotionDraft(action);
    setMotionProgress(0);
    setMotionPointer({ x: 0, y: 0 });
    motionPointerGoalRef.current = { x: 0, y: 0 };
    setMotionPreviewIndex(motionEditIndex ?? 0);
    let startedAt: number | null = null;
    let lastFrameAt: number | null = null;
    let cursor = { x: 0, y: 0 };
    const frame = (now: number) => {
      if (startedAt === null) startedAt = now;
      const dt = lastFrameAt === null ? 1 / 60 : Math.min(0.1, (now - lastFrameAt) / 1000);
      lastFrameAt = now;
      if (action.mode === "pointer") {
        const speed = action.settings?.speed ?? 0.45;
        const blend = 1 - Math.exp(-Math.max(dt, 0) * (2 + speed * 18));
        cursor = { x: cursor.x + (motionPointerGoalRef.current.x - cursor.x) * blend,
          y: cursor.y + (motionPointerGoalRef.current.y - cursor.y) * blend };
        setMotionPointer(cursor);
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const elapsed = now - startedAt - (action.delay ?? 0) * 1000;
      const progress = reduced ? 1 : action.duration <= 0 ? (elapsed >= 0 ? 1 : 0)
        : action.repeat ? Math.max(0, elapsed / (action.duration * 1000)) % 1 : Math.max(0, Math.min(1, elapsed / (action.duration * 1000)));
      setMotionProgress(progress);
      if (!reduced && (action.repeat || progress < 1)) motionAnimationRef.current = requestAnimationFrame(frame);
      else motionAnimationRef.current = null;
    };
    motionAnimationRef.current = requestAnimationFrame(frame);
  };
  const commit = (next: UiDocument) => {
    stopMotionPlayback();
    setPast((items) => [...items.slice(-49), document]);
    setFuture([]);
    const existingIds = new Set(flattenNodes(next.root).map((entry) => entry.node.id));
    setDocument(normalizeResponsiveDocument({ ...next, motion: next.motion?.filter((action) => existingIds.has(action.nodeId)),
      responsive: next.responsive?.filter((rule) => existingIds.has(rule.nodeId)),
      interactions: next.interactions?.filter((action) => existingIds.has(action.nodeId) && existingIds.has(action.targetId)) }));
    setGamePreviewPatches(new Map());
    setMotionPreviewIndex(null);
  };

  const saveMotionAction = () => {
    if (!selected) return;
    if (!selected.properties.Size && selected.className !== "ScreenGui") {
      setMotionError("Selecione um GuiObject para criar uma interação.");
      return;
    }
    if (selected.className === "ScreenGui") {
      setMotionError("Selecione um elemento visual, não a ScreenGui.");
      return;
    }
    if (motionSoundId && !/^\d{1,20}$/.test(motionSoundId)) {
      setMotionError("Informe apenas o ID numérico do áudio Roblox.");
      return;
    }
    const action: UiMotionAction = {
      nodeId: selected.id, trigger: motionTrigger, property: motionProperty,
      value: motionDraft?.keyframes?.at(-1)?.value ?? motionValue, duration: motionDuration,
      ...(motionSoundId ? { soundId: motionSoundId } : {}),
      volume: motionVolume,
      ...(motionDraft ? {
        keyframes: motionDraft.keyframes,
        easing: motionDraft.easing, direction: motionDraft.direction, delay: motionDraft.delay,
        mode: motionDraft.mode, preset: motionDraft.preset, repeat: motionDraft.repeat,
        settings: motionDraft.settings
      } : {})
    };
    const existing = document.motion ?? [];
    const actions = motionEditIndex !== null && existing[motionEditIndex]
      ? existing.map((entry, index) => index === motionEditIndex ? action : entry)
      : [...existing, action];
    const next = { ...document, motion: actions };
    const result = UiDocumentSchema.safeParse(next);
    if (!result.success) {
      setMotionError(result.error.issues[0]?.message ?? "Ação inválida.");
      return;
    }
    setMotionError(null);
    setMotionEditIndex(null);
    setMotionDraft(null);
    commit(result.data);
  };
  const editMotionAction = (action: UiMotionAction, index: number) => {
    setSelectedId(action.nodeId);
    setSelectedIds([action.nodeId]);
    setMotionEditIndex(index);
    setMotionTrigger(action.trigger);
    setMotionProperty(action.property);
    setMotionValue(action.value);
    setMotionDuration(action.duration);
    setMotionDraft(action);
    setMotionSoundId(action.soundId ?? "");
    setMotionVolume(action.volume ?? 0.5);
    stopMotionPlayback();
    setMotionPreviewIndex(null);
    setMotionProgress(0);
    setMotionError(null);
  };

  const insertComponent = (className: string, point?: { x: number; y: number }, uploadedImage?: UploadedImageAsset, exactParentId?: string) => {
    if (className === "ScreenGui") return;
    const exactParent = exactParentId ? findNode(document.root, exactParentId) : undefined;
    const target = exactParentId
      ? exactParent && canContainNodeClass(exactParent, className) ? exactParentId : undefined
      : (findInsertionParentId(document, selectedId, [className]) ?? (uploadedImage ? document.root.id : undefined));
    if (!target) { if (uploadedImage) setImageImportError("Não foi encontrado um contêiner compatível para a imagem."); return; }
    const id = `node-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)}`;
    let node = createNodeForClass(className, id);
    if (uploadedImage) {
      node = {
        ...node,
        name: uploadedImage.fileName.replace(/\.[^.]+$/, "").slice(0, 100) || "Image",
        editorData: { ...node.editorData, uploadedImage },
        properties: {
          ...node.properties,
          BackgroundTransparency: 1,
          ScaleType: { type: "EnumItem", enumType: "ScaleType", value: "Fit" }
        }
      };
    }
    if (point && node.properties.Position) {
      const parent = findNode(document.root, target);
      const parentRect = parent && parent.id !== document.root.id ? getNodeRect(document, parent) : { left: 0, top: 0 };
      const parentDimensions = parent && parent.id !== document.root.id
        ? (() => {
            const dimensions = getParentDimensions(document, parent.id);
            const parentSize = getUdim2(parent.properties.Size, "size");
            return {
              width: parentSize.x.scale * dimensions.width + parentSize.x.offset,
              height: parentSize.y.scale * dimensions.height + parentSize.y.offset
            };
          })()
        : { width: 960, height: 540 };
      const position = getUdim2(node.properties.Position, "position");
      node = {
        ...node,
        properties: {
          ...node.properties,
          Position: {
            type: "UDim2",
            x: { scale: parentDimensions.width ? (point.x - parentRect.left) / parentDimensions.width : position.x.scale, offset: 0 },
            y: { scale: parentDimensions.height ? (point.y - parentRect.top) / parentDimensions.height : position.y.scale, offset: 0 }
          }
        }
      };
    }
    const next = addChild(document, target, node);
    if (uploadedImage) {
      const checked = UiDocumentSchema.safeParse(next);
      if (!checked.success) { setImageImportError(checked.error.issues[0]?.message ?? "Imagem inválida."); return; }
      commit(checked.data);
    } else commit(next);
    setSelectedId(id);
    setSelectedIds([id]);
    openLayers();
  };

  useEffect(() => {
    const importGeneratedImage = (kind: "halftone" | "texture") => {
      let dataUrl: string | null = null;
      try { dataUrl = sessionStorage.getItem("roforge-" + kind + "-import"); } catch { return; }
      if (!dataUrl || !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(dataUrl) || dataUrl.length > 11_185_000) return;
      const id = kind + "-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
      const base = createNodeForClass("ImageLabel", id);
      const node: UiNode = { ...base, name: kind === "halftone" ? "Halftone" : "Texture", properties: { ...base.properties, BackgroundTransparency: 1,
        Size: { type: "UDim2", x: { scale: .65, offset: 0 }, y: { scale: .65, offset: 0 } },
        ScaleType: { type: "EnumItem", enumType: "ScaleType", value: "Fit" } },
        editorData: { uploadedImage: { fileName: kind + ".png", mimeType: "image/png", dataUrl } } };
      const next = addChild(document, document.root.id, node);
      if (!UiDocumentSchema.safeParse(next).success) return;
      try { sessionStorage.removeItem("roforge-" + kind + "-import"); } catch { return; }
      setDocument(next); setPast(previous => [...previous, document]); setFuture([]);
      setSelectedId(id); setSelectedIds([id]); openLayers();
    };
    const halftone = () => importGeneratedImage("halftone");
    const texture = () => importGeneratedImage("texture");
    halftone(); texture();
    window.addEventListener("roforge:import-halftone", halftone);
    window.addEventListener("roforge:import-texture", texture);
    return () => {
      window.removeEventListener("roforge:import-halftone", halftone);
      window.removeEventListener("roforge:import-texture", texture);
    };
  }, [document]);

  const addComponent = (className: string) => {
    if (isSpatial && selectedPartId !== "main") addSpatialComponent(className);
    else insertComponent(className);
  };

  const insertGamePreset = (presetId: GameUiPresetId) => {
    try {
      const parentId = findInsertionParentId(document, selectedId, ["Frame"]);
      if (!parentId) throw new Error("Selecione um contêiner que aceite GuiObjects.");
      const next = insertGameUiPreset(document, parentId, presetId,
        () => "game-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)));
      commit(next.document);
      setSelectedId(next.rootId);
      setSelectedIds([next.rootId]);
      openLayers();
      setGamePreviewEnabled(false);
      setGameUiError(null);
    } catch (error) {
      setGameUiError(error instanceof Error ? error.message : "Não foi possível inserir o sistema.");
    }
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const asset = await prepareUploadedImage(file);
      const extraNodes = (document.spatialParts ?? []).flatMap(part => part.nodes.flatMap(node => flattenNodes(node)));
      const existingImageCharacters = [
        ...flattenNodes(document.root), ...extraNodes
      ].reduce((total, entry) => total + (entry.node.editorData?.uploadedImage?.dataUrl.length ?? 0), 0);
      const selectedExtraPart = document.spatialParts?.find(part =>
        part.nodes.some(root => Boolean(findNode(root,selectedId))));
      const selectedExtra = selectedExtraPart?.nodes
        .map(root => findNode(root,selectedId)).find((node):node is UiNode => Boolean(node));
      const replaced = imageImportMode === "selected" ?
        (selected?.editorData?.uploadedImage?.dataUrl.length ??
          selectedExtra?.editorData?.uploadedImage?.dataUrl.length ?? 0) : 0;
      if (existingImageCharacters - replaced + asset.dataUrl.length > 32 * 1024 * 1024) {
        setImageImportError("O total de imagens do documento não pode ultrapassar 32 MB.");
        return;
      }
      let next: UiDocument;
      let selectedNodeId: string;
      if (imageImportMode === "selected" && selected && ["ImageLabel","ImageButton"].includes(selected.className)) {
        next = updateNodeUploadedImage(document,selected.id,asset);
        selectedNodeId=selected.id;
      } else if (imageImportMode === "selected" && selectedExtraPart && selectedExtra &&
          ["ImageLabel","ImageButton"].includes(selectedExtra.className)) {
        next = { ...document, spatialParts:(document.spatialParts ?? []).map(part =>
          part.id === selectedExtraPart.id ?
            { ...part, nodes:mapSpatialNodes(part.nodes,selectedExtra.id,node => ({
              ...node, editorData: { ...node.editorData, uploadedImage:asset }
            })) } : part) };
        selectedNodeId=selectedExtra.id;
      } else if (isSpatial && selectedPartId !== "main") {
        const part = document.spatialParts?.find(item => item.id === selectedPartId);
        if (!part || part.nodes.length >= 100) {
          setImageImportError("A SurfaceGui atingiu o limite de 100 elementos.");
          return;
        }
        const id="spatial-image-"+(globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
        const base=createNodeForClass("ImageLabel",id);
        const node:UiNode={ ...base,
          name:asset.fileName.replace(/\.[^.]+$/,"").slice(0,100) || "Imagem",
          editorData:{...base.editorData,uploadedImage:asset},
          properties:{...base.properties,BackgroundTransparency:1,
            ScaleType:{type:"EnumItem",enumType:"ScaleType",value:"Fit"}}
        };
        next={...document,spatialParts:(document.spatialParts ?? []).map(item =>
          item.id===part.id ? {...item,nodes:[...item.nodes,node]} : item)};
        selectedNodeId=id;
      } else {
        insertComponent("ImageLabel",undefined,asset);
        setImageImportError(null);
        return;
      }
      const parsed=UiDocumentSchema.safeParse(next);
      if(!parsed.success)throw new Error(parsed.error.issues[0]?.message ?? "Imagem inválida.");
      commit(parsed.data);
      setSelectedId(selectedNodeId);
      setSelectedIds([selectedNodeId]);
      setImageImportError(null);
    } catch (error) {
      setImageImportError(error instanceof Error ? error.message : "Não foi possível importar a imagem.");
    }
  };

  const applyBrushStroke = (asset: UploadedImageAsset, bounds: BrushBounds, partId = "main") => {
    try {
      const allNodes = [...flattenNodes(document.root).map(entry => entry.node),
        ...(document.spatialParts ?? []).flatMap(part => part.nodes)];
      const imageBytes = allNodes.reduce((sum, node) => sum + (node.editorData?.uploadedImage?.dataUrl.length ?? 0), 0);
      if (imageBytes + asset.dataUrl.length > 32 * 1024 * 1024) throw new Error("Limite de imagens do documento atingido.");
      const id = "brush-" + crypto.randomUUID();
      const base = createNodeForClass("ImageLabel", id);
      const node: UiNode = { ...base, name: "Pincel", editorData: { uploadedImage: asset },
        properties: { ...base.properties, BackgroundTransparency: 1,
          AnchorPoint: { type: "Vector2", x: 0, y: 0 },
          Position: { type: "UDim2", x: { scale: 0, offset: bounds.left }, y: { scale: 0, offset: bounds.top } },
          Size: { type: "UDim2", x: { scale: 0, offset: bounds.width }, y: { scale: 0, offset: bounds.height } },
          ScaleType: { type: "EnumItem", enumType: "ScaleType", value: "Stretch" } } };
      const next = partId === "main" ? addChild(document, document.root.id, node) :
        { ...document, spatialParts: (document.spatialParts ?? []).map(part =>
          part.id === partId ? { ...part, nodes: [...part.nodes, node] } : part) };
      const checked = UiDocumentSchema.safeParse(next);
      if (!checked.success) throw new Error(checked.error.issues[0]?.message ?? "Traço inválido.");
      commit(checked.data);
      setSelectedId(id); setSelectedIds([id]); setSelectedPartId(partId); setBrushError(null);
    } catch (error) { setBrushError(error instanceof Error ? error.message : "Não foi possível aplicar o traço."); }
  };

  const createVectorShape = (shape: VectorShape, bounds: VectorShapeBounds) => {
    const target = findInsertionParentId(document, selectedId, ["ImageLabel"]);
    if (!target) return;
    const parent = findNode(document.root, target);
    const parentRect = parent && parent.className !== "ScreenGui" ? getNodeRect(document, parent) : { left: 0, top: 0 };
    const parentDimensions = parent && parent.className !== "ScreenGui"
      ? (() => {
          const dimensions = getParentDimensions(document, parent.id);
          const parentSize = getUdim2(parent.properties.Size, "size");
          return { width: parentSize.x.scale * dimensions.width + parentSize.x.offset, height: parentSize.y.scale * dimensions.height + parentSize.y.offset };
        })()
      : { width: 960, height: 540 };
    const id = "vector-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
    const node = createNodeForClass("ImageLabel", id);
    const vectorNode: UiNode = {
      ...node,
      name: "VectorShape",
      editorData: { vectorShape: shape },
      properties: {
        ...node.properties,
        AnchorPoint: { type: "Vector2", x: 0.5, y: 0.5 },
        Position: { type: "UDim2", x: { scale: parentDimensions.width ? (bounds.left + bounds.width / 2 - parentRect.left) / parentDimensions.width : 0.5, offset: 0 }, y: { scale: parentDimensions.height ? (bounds.top + bounds.height / 2 - parentRect.top) / parentDimensions.height : 0.5, offset: 0 } },
        Size: { type: "UDim2", x: { scale: parentDimensions.width ? bounds.width / parentDimensions.width : bounds.width / 960, offset: 0 }, y: { scale: parentDimensions.height ? bounds.height / parentDimensions.height : bounds.height / 540, offset: 0 } },
        BackgroundTransparency: 1,
        Image: "",
        ImageColor3: { type: "Color3", r: 1, g: 1, b: 1 }
      }
    };
    commit(addChild(document, target, vectorNode));
    setSelectedId(id);
    setSelectedIds([id]);
    openLayers();
    setVectorTool("select");
  };

  const getModifierTarget = () => {
    if (!selected) return undefined;
    if (selected.properties.Position && selected.properties.Size) return selected;
    const parentId = findParentId(document.root, selected.id);
    const parent = parentId ? findNode(document.root, parentId) : undefined;
    return parent?.properties.Position && parent.properties.Size ? parent : undefined;
  };

  const addModifier = (className: "UIGradient" | "UIStroke" | "UICorner" | "UIShadow" | "UIBlur") => {
    const target = getModifierTarget();
    if (!target) return;
    if (className === "UIStroke" && target.editorData?.vectorShape) {
      const nextShape = { ...target.editorData.vectorShape, stroke: "#8ebc70", strokeWidth: 2 };
      commit(updateNodeVectorShape(document, target.id, nextShape));
      setSelectedId(target.id);
      setSelectedIds([target.id]);
      return;
    }
    const existing = target.children.find((child) => child.className === className);
    if (existing) {
      setSelectedId(existing.id);
      setSelectedIds([existing.id]);
      return;
    }
    const modifierId = "modifier-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
    const modifier = createNodeForClass(className, modifierId);
    commit(addChild(document, target.id, modifier));
    setSelectedId(modifierId);
    setSelectedIds([modifierId]);
    openLayers();
  };

  const vectorEditStartRef = useRef<UiDocument | null>(null);
  const beginVectorEdit = () => {
    if (!vectorEditStartRef.current) vectorEditStartRef.current = document;
  };
  const endVectorEdit = () => {
    const initial = vectorEditStartRef.current;
    if (!initial) return;
    setPast((items) => [...items.slice(-49), initial]);
    setFuture([]);
    vectorEditStartRef.current = null;
  };
  const rotateNode = (id:string, phase:"start"|"change"|"end", angle:number, partId = "main") => {
    if (phase === "start") { beginVectorEdit(); return; }
    if (phase === "end") { endVectorEdit(); return; }
    if (partId === "main") setDocument(current => updateNodeProperty(current,id,"Rotation",angle));
    else setDocument(current => ({...current, spatialParts:(current.spatialParts ?? []).map(part => part.id === partId ?
      {...part,nodes:mapSpatialNodes(part.nodes,id,node => ({...node,properties:{...node.properties,Rotation:angle}}))} : part)}));
  };
  const updateSelectedVectorShape = (shape: VectorShape) => {
    if (!selected) return;
    if (selectedPartId !== "main" && !findNode(document.root, selected.id)) {
      setDocument(current => ({...current,spatialParts:(current.spatialParts ?? []).map(part => part.id === selectedPartId ?
        {...part,nodes:mapSpatialNodes(part.nodes,selected.id,node => ({...node,editorData:{...node.editorData,vectorShape:shape}}))} : part)}));
    } else setDocument((current) => updateNodeVectorShape(current, selected.id, shape));
  };

  const deleteSelected = () => {
    const ids = selectedIds.filter((id) => id !== document.root.id);
    if (!ids.length) return;
    const parent = findParentId(document.root, selectedId) ?? document.root.id;
    const topLevelIds = ids.filter((id) => !ids.some((otherId) => otherId !== id && findNode(document.root, otherId) && isDescendant(findNode(document.root, otherId)!, id)));
    let next = document;
    for (const id of topLevelIds) next = removeNode(next, id);
    commit(next);
    setSelectedId(parent);
    setSelectedIds([parent]);
  };

  const isDescendant = (ancestor: UiNode, candidateId: string): boolean => ancestor.children.some((child) => child.id === candidateId || isDescendant(child, candidateId));

  const getClipboardSelection = () => {
    const requested = selectedIds.filter((id) => id !== document.root.id);
    const topLevel = requested.filter((id) => !requested.some((otherId) => otherId !== id && findNode(document.root, otherId) && isDescendant(findNode(document.root, otherId)!, id)));
    const primaryId = selectedId === document.root.id ? topLevel[0] : selectedId;
    const primaryParent = primaryId ? findParentId(document.root, primaryId) : undefined;
    const sameParent = topLevel.filter((id) => findParentId(document.root, id) === primaryParent);
    return (sameParent.length ? sameParent : [selectedId]).map((id) => findNode(document.root, id)).filter((node): node is UiNode => Boolean(node));
  };

  const copySelected = (cut = false) => {
    const nodes = getClipboardSelection();
    if (!nodes.length || nodes.some((node) => node.id === document.root.id)) return;
    clipboardRef.current = nodes;
    clipboardMotionRef.current = (document.motion ?? []).filter((action) => nodes.some((node) => node.id === action.nodeId || isDescendant(node, action.nodeId)));
    clipboardInteractionRef.current = (document.interactions ?? []).filter((action) =>
      nodes.some((node) => node.id === action.nodeId || isDescendant(node, action.nodeId)) &&
      nodes.some((node) => node.id === action.targetId || isDescendant(node, action.targetId)));
    setHasClipboard(true);
    if (cut) {
      let next = document;
      for (const node of nodes) next = removeNode(next, node.id);
      commit(next);
      const parentId = findParentId(document.root, nodes[0].id) ?? document.root.id;
      setSelectedId(parentId);
      setSelectedIds([parentId]);
    }
  };

  const importCommunityDocument = (input: unknown) => {
    const createId = () => `node-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)}`;
    const imported = importCommunityUiDocument(document, input, createId);
    commit(imported.document);
    setSelectedId(imported.selectedIds[0]);
    setSelectedIds(imported.selectedIds);
  };

  const importCommunityImage = async (file: File) => {
    const asset = await prepareUploadedImage(file);
    const existing = flattenNodes(document.root).reduce((total, entry) => total + (entry.node.editorData?.uploadedImage?.dataUrl.length ?? 0), 0);
    if (existing + asset.dataUrl.length > 32 * 1024 * 1024) throw new Error("O limite de imagens do documento foi atingido.");
    insertComponent("ImageLabel", undefined, asset);
  };

  const pasteClipboard = () => {
    if (!clipboardRef.current.length) return;
    const target = findInsertionParentId(document, selectedId, clipboardRef.current.map((node) => node.className));
    if (!target) return;
    const createId = () => `node-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)}`;
    const pasted = clipboardRef.current.map((source) => {
      const clone = cloneNodeWithFreshIds(source, createId);
      const position = getUdim2(clone.properties.Position, "position");
      if (clone.properties.Position) clone.properties.Position = {
        type: "UDim2",
        x: { ...position.x, offset: position.x.offset + 16 },
        y: { ...position.y, offset: position.y.offset + 16 }
      };
      return clone;
    });
    let next = document;
    for (const node of pasted) next = addChild(next, target, node);
    const clonedMotions = remapMotionActions(clipboardRef.current, pasted, clipboardMotionRef.current);
    const clonedInteractions = remapUiInteractions(clipboardRef.current, pasted, clipboardInteractionRef.current);
    next = { ...next, motion: [...(next.motion ?? []), ...clonedMotions],
      interactions: [...(next.interactions ?? []), ...clonedInteractions] };
    commit(next);
    setSelectedId(pasted[0].id);
    setSelectedIds(pasted.map((node) => node.id));
    openLayers();
  };

  const duplicateSelectedAsSibling = () => {
    const nodes = getClipboardSelection();
    if (selectedId === document.root.id || !nodes.length || nodes.some((node) => node.id === document.root.id)) return;
    const parentId = findParentId(document.root, nodes[0].id);
    if (!parentId || nodes.some((node) => findParentId(document.root, node.id) !== parentId)) return;
    const createId = () => `node-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)}`;
    const duplicated = nodes.map((source) => {
      const clone = cloneNodeWithFreshIds(source, createId);
      const position = getUdim2(clone.properties.Position, "position");
      if (clone.properties.Position) clone.properties.Position = {
        type: "UDim2",
        x: { ...position.x, offset: position.x.offset + 16 },
        y: { ...position.y, offset: position.y.offset + 16 }
      };
      return clone;
    });
    let next = document;
    for (let index = 0; index < duplicated.length; index += 1) {
      next = addSibling(next, nodes[index].id, duplicated[index]);
    }
    const clonedMotions = remapMotionActions(nodes, duplicated, document.motion ?? []);
    const clonedInteractions = remapUiInteractions(nodes, duplicated, document.interactions ?? []);
    next = { ...next, motion: [...(next.motion ?? []), ...clonedMotions],
      interactions: [...(next.interactions ?? []), ...clonedInteractions] };
    commit(next);
    setSelectedId(duplicated[0].id);
    setSelectedIds(duplicated.map((node) => node.id));
    openLayers();
  };

  const undo = () => {
    const previous = past[past.length - 1];
    if (!previous) return;
    setFuture((items) => [document, ...items]);
    setPast((items) => items.slice(0, -1));
    setDocument(previous);
    setGamePreviewPatches(new Map());
    setSelectedId(previous.root.id);
    setSelectedIds([previous.root.id]);
  };

  const redo = () => {
    const next = future[0];
    if (!next) return;
    setPast((items) => [...items, document]);
    setFuture((items) => items.slice(1));
    setDocument(next);
    setGamePreviewPatches(new Map());
    setSelectedId(next.root.id);
    setSelectedIds([next.root.id]);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing = target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (gamePreviewEnabled) return;
      if (event.code === "Space" && !editing) { spacePressedRef.current = true; }
      if ((event.ctrlKey || event.metaKey) && !editing) {
        const key = event.key.toLowerCase();
        if (key === "z") { event.preventDefault(); if (event.shiftKey) redo(); else undo(); }
        else if (key === "c") { event.preventDefault(); copySelected(); }
        else if (key === "x") { event.preventDefault(); copySelected(true); }
        else if (key === "v") { event.preventDefault(); pasteClipboard(); }
        else if (key === "d") { event.preventDefault(); duplicateSelectedAsSibling(); }
      }
      if ((event.key === "Delete" || event.key === "Backspace") && !editing && selectedIds.some((id) => id !== document.root.id)) {
        event.preventDefault();
        deleteSelected();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => { if (event.code === "Space") spacePressedRef.current = false; };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  });

  const beginPointer = (event: PointerEvent<HTMLElement>, node: UiNode, mode: "move" | "resize", resizeHandle: ResizeHandle = "se",
    surfacePointFromClient?: (clientX: number, clientY: number) => { x: number; y: number } | null) => {
    if (node.id === document.root.id) return;
    const surfaceStart = surfacePointFromClient?.(event.clientX, event.clientY);
    if (surfacePointFromClient && !surfaceStart) return;
    event.preventDefault();
    event.stopPropagation();
    const toggledOff = event.shiftKey && selectedIds.includes(node.id);
    const requestedIds = event.shiftKey
      ? (toggledOff ? [node.id] : [...selectedIds.filter((id) => id !== document.root.id), node.id])
      : selectedIds.includes(node.id) ? selectedIds : [node.id];
    const parentId = findParentId(document.root, node.id);
    const siblings = parentId ? findNode(document.root, parentId)?.children ?? [] : [];
    const groupIds = requestedIds.filter((id) => findParentId(document.root, id) === parentId && siblings.some((sibling) => sibling.id === id));
    const movable = (groupIds.length ? groupIds : [node.id]).map((id) => findNode(document.root, id)).filter((item): item is UiNode => Boolean(item && item.properties.Position && item.properties.Size));
    const startNodes = Object.fromEntries(movable.map((item) => [item.id, item]));
    const rects = movable.map((item) => getNodeRect(document, item));
    const bounds = {
      left: Math.min(...rects.map((rect) => rect.left)),
      top: Math.min(...rects.map((rect) => rect.top)),
      right: Math.max(...rects.map((rect) => rect.right)),
      bottom: Math.max(...rects.map((rect) => rect.bottom))
    };
    dragRef.current = {
      nodeIds: movable.map((item) => item.id),
      mode,
      resizeHandle,
      startX: event.clientX,
      startY: event.clientY,
      zoom: surfacePointFromClient ? 1 : zoom,
      surfaceStart: surfaceStart ?? undefined,
      surfacePointFromClient,
      startDocument: document,
      startNodes,
      bounds
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedId(node.id);
    setSelectedIds(toggledOff ? [node.id] : (event.shiftKey ? groupIds : movable.map((item) => item.id)));
  };

  const movePointer = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const projected = drag.surfacePointFromClient?.(event.clientX, event.clientY);
    if (drag.surfacePointFromClient && !projected) return;
    let dx = drag.surfaceStart && projected ? projected.x - drag.surfaceStart.x : (event.clientX - drag.startX) / drag.zoom;
    let dy = drag.surfaceStart && projected ? projected.y - drag.surfaceStart.y : (event.clientY - drag.startY) / drag.zoom;
    setDynamicGuideX(null);
    setDynamicGuideY(null);

    if (drag.mode === "move") {
      if (snapEnabled && snapStep > 0) {
        dx = Math.round((drag.bounds.left + dx) / snapStep) * snapStep - drag.bounds.left;
        dy = Math.round((drag.bounds.top + dy) / snapStep) * snapStep - drag.bounds.top;
      }

      const firstNode = drag.startNodes[drag.nodeIds[0]];
      const parentId = firstNode ? findParentId(drag.startDocument.root, firstNode.id) : undefined;
      const parent = parentId ? findNode(drag.startDocument.root, parentId) : undefined;
      if (guidesEnabled && parent) {
        const targets = parent.children.filter((item) => !drag.nodeIds.includes(item.id) && item.properties.Position && item.properties.Size);
        const movingEdges = {
          left: drag.bounds.left + dx, centerX: (drag.bounds.left + drag.bounds.right) / 2 + dx, right: drag.bounds.right + dx,
          top: drag.bounds.top + dy, centerY: (drag.bounds.top + drag.bounds.bottom) / 2 + dy, bottom: drag.bounds.bottom + dy
        };
        const xTargets = targets.flatMap((item) => {
          const rect = getNodeRect(drag.startDocument, item);
          return [rect.left, rect.right, (rect.left + rect.right) / 2];
        });
        const yTargets = targets.flatMap((item) => {
          const rect = getNodeRect(drag.startDocument, item);
          return [rect.top, rect.bottom, (rect.top + rect.bottom) / 2];
        });
        const nearest = (edges: number[], candidates: number[]) => candidates
          .flatMap((target) => edges.map((edge) => ({ target, delta: target - edge })))
          .sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta))[0];
        const xMatch = nearest([movingEdges.left, movingEdges.centerX, movingEdges.right], xTargets);
        const yMatch = nearest([movingEdges.top, movingEdges.centerY, movingEdges.bottom], yTargets);
        const origin = firstNode ? getCanvasParentOrigin(drag.startDocument, firstNode.id) : { left: 0, top: 0 };
        if (xMatch && Math.abs(xMatch.delta) <= 6) { dx += xMatch.delta; setDynamicGuideX(xMatch.target + origin.left); }
        if (yMatch && Math.abs(yMatch.delta) <= 6) { dy += yMatch.delta; setDynamicGuideY(yMatch.target + origin.top); }
      }

      setDocument((current) => {
        let next = current;
        for (const id of drag.nodeIds) {
          const base = getUdim2(drag.startNodes[id].properties.Position, "position");
          const parentDimensions = getParentDimensions(drag.startDocument, id);
          const currentX = base.x.scale * parentDimensions.width + base.x.offset;
          const currentY = base.y.scale * parentDimensions.height + base.y.offset;
          next = updateNodeProperty(next, id, "Position", {
            type: "UDim2",
            x: { scale: parentDimensions.width ? (currentX + dx - base.x.offset) / parentDimensions.width : base.x.scale, offset: base.x.offset },
            y: { scale: parentDimensions.height ? (currentY + dy - base.y.offset) / parentDimensions.height : base.y.scale, offset: base.y.offset }
          });
        }
        return next;
      });
      return;
    }

    const width = Math.max(8, drag.bounds.right - drag.bounds.left);
    const height = Math.max(8, drag.bounds.bottom - drag.bounds.top);
    const handle = drag.resizeHandle;
    const nextBounds = {
      left: handle.includes("w") ? Math.min(drag.bounds.right - 8, drag.bounds.left + dx) : drag.bounds.left,
      right: handle.includes("e") ? Math.max(drag.bounds.left + 8, drag.bounds.right + dx) : drag.bounds.right,
      top: handle.includes("n") ? Math.min(drag.bounds.bottom - 8, drag.bounds.top + dy) : drag.bounds.top,
      bottom: handle.includes("s") ? Math.max(drag.bounds.top + 8, drag.bounds.bottom + dy) : drag.bounds.bottom
    };
    const nextWidth = Math.max(8, nextBounds.right - nextBounds.left);
    const nextHeight = Math.max(8, nextBounds.bottom - nextBounds.top);
    const scaleX = nextWidth / width;
    const scaleY = nextHeight / height;
    setDocument((current) => {
      let next = current;
      for (const id of drag.nodeIds) {
        const base = drag.startNodes[id];
        const position = getUdim2(base.properties.Position, "position");
        const size = getUdim2(base.properties.Size, "size");
        const parentDimensions = getParentDimensions(drag.startDocument, id);
        const sizeX = size.x.scale * parentDimensions.width + size.x.offset;
        const sizeY = size.y.scale * parentDimensions.height + size.y.offset;
        const anchor = isTyped(base.properties.AnchorPoint, "Vector2") ? base.properties.AnchorPoint : { type: "Vector2" as const, x: 0.5, y: 0.5 };
        const positionX = position.x.scale * parentDimensions.width + position.x.offset;
        const positionY = position.y.scale * parentDimensions.height + position.y.offset;
        const left = positionX - anchor.x * sizeX;
        const top = positionY - anchor.y * sizeY;
        const nextLeft = nextBounds.left + (left - drag.bounds.left) * scaleX;
        const nextTop = nextBounds.top + (top - drag.bounds.top) * scaleY;
        const nextSizeX = Math.max(8, sizeX * scaleX);
        const nextSizeY = Math.max(8, sizeY * scaleY);
        const nextPositionX = nextLeft + anchor.x * nextSizeX;
        const nextPositionY = nextTop + anchor.y * nextSizeY;
        next = updateNodeProperty(next, id, "Position", {
          type: "UDim2",
          x: { scale: parentDimensions.width ? (nextPositionX - position.x.offset) / parentDimensions.width : position.x.scale, offset: position.x.offset },
          y: { scale: parentDimensions.height ? (nextPositionY - position.y.offset) / parentDimensions.height : position.y.scale, offset: position.y.offset }
        });
        next = updateNodeProperty(next, id, "Size", {
          type: "UDim2",
          x: {
            scale: parentDimensions.width ? (nextSizeX - size.x.offset) / parentDimensions.width : size.x.scale,
            offset: size.x.offset
          },
          y: {
            scale: parentDimensions.height ? (nextSizeY - size.y.offset) / parentDimensions.height : size.y.scale,
            offset: size.y.offset
          }
        });
      }
      return next;
    });
  };

  const endPointer = () => {
    const drag = dragRef.current;
    if (!drag) return;
    setDocument(current => normalizeResponsiveDocument(current));
    setPast((items) => [...items.slice(-49), drag.startDocument]);
    setFuture([]);
    dragRef.current = null;
    setDynamicGuideX(null);
    setDynamicGuideY(null);
  };

  const changeProperty = (property: string, value: RobloxPropertyValue) => {
    if (!selected) return;
    if (selectedPartId !== "main" && !findNode(document.root, selected.id)) {
      updateSpatialNode(selectedPartId, {...selected,properties:{...selected.properties,[property]:value}});
      return;
    }
    let next = updateNodeProperty(document, selected.id, property, value);
    if (property === "Image" && selected.editorData?.uploadedImage) next = updateNodeUploadedImage(next, selected.id);
    if (selected.editorData?.tokenBindings?.[property]) next = unbindDesignToken(next, selected.id, property);
    commit(next);
  };

  const changeGraphyMaterial = (id:GraphyMaterialId|null) => {
    if (!selected) return;
    try {
      const next=applyGraphyMaterial(selected,id);
      if (selectedPartId !== "main" && !findNode(document.root,selected.id)) updateSpatialNode(selectedPartId,next);
      else commit({...document,root:replaceGraphyNode(document.root,next)});
      setGraphyError(null);
    } catch (error) { setGraphyError(error instanceof Error ? error.message : "Não foi possível aplicar o material."); }
  };

  const changeGraphyOptions = (id:GraphyMaterialId,options:GraphyVariantOptions|null) => {
    if(!selected || selected.editorData?.graphyText?.material!==id) return;
    try {
      const next=updateGraphyVariantOptions(selected,id,options);
      if (selectedPartId !== "main" && !findNode(document.root,selected.id)) updateSpatialNode(selectedPartId,next);
      else commit({...document,root:replaceGraphyNode(document.root,next)});
      setGraphyError(null);
    } catch(error){setGraphyError(error instanceof Error ? error.message : "Não foi possível personalizar o material.");}
  };

  const renameSelected = (name:string) => {
    if (!selected) return;
    if (selectedPartId !== "main" && !findNode(document.root, selected.id)) updateSpatialNode(selectedPartId, {...selected,name});
    else commit(renameNode(document, selected.id, name));
  };
  const clearProperty = (property: string) => {
    if (!selected) return;
    if (selectedPartId !== "main" && !findNode(document.root, selected.id)) {
      const properties = {...selected.properties}; delete properties[property];
      updateSpatialNode(selectedPartId, {...selected,properties}); return;
    }
    const updated = removeNodeProperty(document, selected.id, property);
    commit(selected.editorData?.tokenBindings?.[property] ? unbindDesignToken(updated, selected.id, property) : updated);
  };

  const finishTreeDrop = (movingId: string, targetId: string, clientY: number, targetRect: DOMRect) => {
    if (movingId === targetId) return;
    const moving = findNode(document.root, movingId);
    const targetNode = findNode(document.root, targetId);
    if (!moving || !targetNode || movingId === document.root.id) return;
    const ratio = targetRect.height > 0 ? (clientY - targetRect.top) / targetRect.height : 0.5;
    let next: UiDocument;
    if (ratio >= 0.25 && ratio <= 0.75 && canContainNodeClass(targetNode, moving.className)) {
      next = reorderNode(document, movingId, targetId, targetNode.children.length);
    } else {
      const targetParentId = findParentId(document.root, targetId) ?? document.root.id;
      const targetParent = findNode(document.root, targetParentId);
      if (!targetParent || !canContainNodeClass(targetParent, moving.className)) return;
      const siblings = targetParent.children;
      const targetIndex = siblings.findIndex((child) => child.id === targetId);
      next = reorderNode(document, movingId, targetParentId, Math.max(0, targetIndex + (ratio > 0.75 ? 1 : 0)));
    }
    if (next !== document) {
      commit(next);
      setSelectedId(movingId);
      setSelectedIds([movingId]);
    }
  };

  const startTreePointerDrag = (event: PointerEvent<HTMLButtonElement>, node: UiNode) => {
    event.preventDefault();
    event.stopPropagation();
    if (node.id === document.root.id) return;
    treePointerDragRef.current = { nodeId: node.id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, active: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveTreePointerDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = treePointerDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.active && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
    drag.active = true;
    event.preventDefault();
    const target = window.document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-tree-node-id]");
    setTreeDropTargetId(target?.dataset.treeNodeId ?? null);
  };

  const endTreePointerDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = treePointerDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    treePointerDragRef.current = null;
    setTreeDropTargetId(null);
    if (!drag.active) return;
    const target = window.document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-tree-node-id]");
    const targetId = target?.dataset.treeNodeId;
    if (target && targetId) finishTreeDrop(drag.nodeId, targetId, event.clientY, target.getBoundingClientRect());
  };

  const renderTree = (node: UiNode, depth = 0): ReactNode => (
    <div key={node.id}>
      <div
        data-tree-node-id={node.id}
        className={`roforge-layer ${selectedIds.includes(node.id) ? "active" : ""} ${treeDropTargetId === node.id ? "drop-target" : ""}`}
        style={{ paddingLeft: 10 + depth * 15 }}
      >
        <button type="button" className="roforge-layer-select" onClick={(event) => {
          if (event.shiftKey) {
            const isSelected = selectedIds.includes(node.id);
            const nextIds = isSelected ? selectedIds.filter((id) => id !== node.id) : [...selectedIds, node.id];
            setSelectedIds(nextIds.length ? nextIds : [document.root.id]);
            setSelectedId(isSelected ? (nextIds[nextIds.length - 1] ?? document.root.id) : node.id);
          } else {
            setSelectedIds([node.id]);
            setSelectedId(node.id);
          }
        }}>
          {node.children.length ? <ChevronDown size={12} /> : <span className="w-3" />}
          {node.className.includes("Text") ? <Type size={13} /> : node.className.includes("Image") ? <ImageIcon size={13} /> : <Frame size={13} />}
          <span className="truncate">{node.name}</span>
          <span className="roforge-layer-class">{node.className}</span>
        </button>
        <button type="button" className="roforge-layer-drag-handle"
          title="Segure e arraste para mover na hierarquia" aria-label={`Mover ${node.name} na hierarquia`}
          onPointerDown={(event) => startTreePointerDrag(event, node)}
          onPointerMove={moveTreePointerDrag}
          onPointerUp={endTreePointerDrag}
          onPointerCancel={() => { treePointerDragRef.current = null; setTreeDropTargetId(null); }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
            const parentId = findParentId(document.root, node.id);
            if (!parentId) return;
            const siblings = findNode(document.root, parentId)?.children ?? [];
            const index = siblings.findIndex((child) => child.id === node.id);
            const nextIndex = index + (event.key === "ArrowUp" ? -1 : 1);
            if (nextIndex < 0 || nextIndex >= siblings.length) return;
            event.preventDefault();
            const next = reorderNode(document, node.id, parentId, nextIndex);
            if (next !== document) {
              commit(next);
              setSelectedId(node.id);
              setSelectedIds([node.id]);
            }
          }}>
          <GripVertical size={12} />
        </button>
        <button type="button" className="studio-layer-add" aria-label={"Adicionar elemento em " + node.name}
          aria-expanded={childPicker === node.id} title="Adicionar elemento Roblox"
          onClick={() => { setChildPicker(childPicker === node.id ? null : node.id); setChildQuery(""); }}>
          <Plus size={15}/>
        </button>
        {childPicker === node.id && <div className="studio-child-picker" role="group" aria-label={"Elementos Roblox para " + node.name}>
          <FloatingField label="Buscar elemento Roblox" shellClassName="roforge-search" leading={<Search size={14}/>} autoFocus value={childQuery} onChange={event => setChildQuery(event.target.value)}/>
          <div className="studio-child-options">
            {components.filter(component => component.className !== "ScreenGui" && canContainNodeClass(node, component.className) &&
              component.className.toLowerCase().includes(childQuery.toLowerCase())).map(component =>
              <button key={component.className} type="button" title={component.description}
                onClick={() => { insertComponent(component.className, undefined, undefined, node.id); setChildPicker(null); }}>
                <span>{component.className}</span><Plus size={13}/>
              </button>)}
            {!components.some(component => component.className !== "ScreenGui" && canContainNodeClass(node, component.className) &&
              component.className.toLowerCase().includes(childQuery.toLowerCase())) && <p>Nenhum elemento compatível.</p>}
          </div>
        </div>}
      </div>
      {node.children.map((child) => renderTree(child, depth + 1))}
    </div>
  );

  const renderPropertyEditor = (
    name: string,
    value: RobloxPropertyValue,
    property: { type: string; defaultValue?: string | number | boolean; enumOptions?: string[] },
    isSet: boolean
  ) => {
    if (property.type === "number") {
      const current = isSet && typeof value === "number" ? value : undefined;
      return <input aria-label={name} type="number" value={current === undefined || current === 0 ? "" : current} placeholder={String(property.defaultValue ?? 0)} step="any"
        onChange={(event) => event.target.value === "" ? clearProperty(name) : changeProperty(name, Number(event.target.value))} />;
    }
    if (typeof value === "string") {
      return <input aria-label={name} value={value} onChange={(event) => changeProperty(name, event.target.value)} />;
    }
    if (typeof value === "number") {
      return <input aria-label={name} type="number" value={value === 0 ? "" : value} placeholder="0" step="any"
        onChange={(event) => event.target.value === "" ? clearProperty(name) : changeProperty(name, Number(event.target.value))} />;
    }
    if (typeof value === "boolean") {
      return <input aria-label={name} type="checkbox" checked={value} onChange={(event) => changeProperty(name, event.target.checked)} />;
    }
    if (value.type === "Color3") {
      return <input aria-label={`Cor ${name}`} type="color" value={colorToHex(value)} onChange={(event) => changeProperty(name, hexToColor(event.target.value))} />;
    }
    if (value.type === "UDim2" && (name === "Position" || name === "Size")) {
      return <UDim2PropertyEditor name={name} value={value} onChange={(next) => changeProperty(name, next)} />;
    }
    if (value.type === "UDim2") {
      return <div className="grid grid-cols-4 gap-1">
        {(["x", "y"] as const).flatMap((axis) => (["scale", "offset"] as const).map((field) => (
          <input key={axis + field} aria-label={`${name} ${axis} ${field}`} type="number" step="any"
            value={isSet && value[axis][field] !== 0 ? value[axis][field] : ""} placeholder={String(value[axis][field])}
            onChange={(event) => {
              const next = { type: "UDim2" as const, x: axis === "x" ? { ...value.x, [field]: event.target.value === "" ? 0 : Number(event.target.value) } : value.x, y: axis === "y" ? { ...value.y, [field]: event.target.value === "" ? 0 : Number(event.target.value) } : value.y };
              changeProperty(name, next);
            }} />
        )))}
      </div>;
    }
    if (value.type === "UDim") {
      return <div className="grid grid-cols-2 gap-1">
        {(["scale", "offset"] as const).map((field) => <input key={field} aria-label={`${name} ${field}`} type="number" step="any"
          value={isSet ? value[field] : ""} placeholder={String(value[field])}
          onChange={(event) => changeProperty(name, { ...value, [field]: event.target.value === "" ? 0 : Number(event.target.value) })} />)}
      </div>;
    }
    if (value.type === "Vector2") {
      return <div className="grid grid-cols-2 gap-1">
        {(["x", "y"] as const).map((field) => <input key={field} aria-label={`${name} ${field}`} type="number" step="any"
          value={isSet ? value[field] : ""} placeholder={String(value[field])}
          onChange={(event) => changeProperty(name, { ...value, [field]: event.target.value === "" ? 0 : Number(event.target.value) })} />)}
      </div>;
    }
    if (value.type === "Rect") {
      return <div className="grid grid-cols-2 gap-1">
        {(["min", "max"] as const).flatMap((point) =>
          (["x", "y"] as const).map((axis) => (
            <input key={point + axis} type="number" step="any"
              aria-label={name + " " + point + " " + axis} title={point + "." + axis}
              value={isSet ? value[point][axis] : ""}
              placeholder={String(value[point][axis])}
              onChange={(event) => {
                const coordinate = event.target.value === "" ? 0 : Number(event.target.value);
                const next = { ...value, [point]: { ...value[point], [axis]: coordinate } };
                changeProperty(name, next);
              }} />
          )))}
      </div>;
    }
    if (value.type === "EnumItem") {
      const options = property.enumOptions ?? [];
      return options.length ? <select aria-label={name} value={value.value}
        onChange={(event) => changeProperty(name, { ...value, value: event.target.value })}>
        {!options.includes(value.value) ? <option value={value.value} disabled>{value.value} (valor não reconhecido)</option> : null}
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select> : <span className="text-[10px] text-amber-300/70">Enum não catalogado: {value.enumType}</span>;
    }
    if (value.type === "ColorSequence" || value.type === "NumberSequence") {
      return <SequencePropertyEditor value={value} onChange={(next) => changeProperty(name, next)} />;
    }
    return <span className="text-[10px] text-white/35">Tipo avançado · edição estruturada pendente</span>;
  };


  const selectSpatialPart = (partId: string) => {
    setSelectedPartId(partId);
    setSelectedId(document.root.id);
    setSelectedIds([document.root.id]);
  };
  const changeSpatialPart = (partId: string, next: UiSpatial3D | UiSpatialPart) => {
    const update = (current: UiDocument): UiDocument => partId === "main" ?
      { ...current, spatial3d: next as UiSpatial3D, spatialMode: current.spatialParts?.length ? "advanced" : "normal" } :
      { ...current, spatialParts: (current.spatialParts ?? []).map(p => p.id === partId ? next as UiSpatialPart : p) };
    if (spatialResizeHistoryRef.current) setDocument(update);
    else commit(update(document));
  };
  const beginSpatialPartResize = () => { if (!spatialResizeHistoryRef.current) spatialResizeHistoryRef.current = document; };
  const endSpatialPartResize = () => {
    if (!spatialResizeHistoryRef.current) return;
    setPast(items => [...items.slice(-49), spatialResizeHistoryRef.current!]);
    setFuture([]);
    spatialResizeHistoryRef.current = null;
  };
  const mapSpatialNodes = (nodes: UiNode[], id: string, next: (node: UiNode) => UiNode): UiNode[] =>
    nodes.map(node => node.id === id ? next(node) : {
      ...node, children: mapSpatialNodes(node.children,id,next)
    });
  const updateSpatialNode = (partId: string, updated: UiNode) => {
    commit({ ...document, spatialParts: (document.spatialParts ?? []).map(part =>
      part.id !== partId ? part : { ...part, nodes: mapSpatialNodes(part.nodes, updated.id, () => updated) }) });
  };
  const addSpatialComponent = (className: string, point?: {x:number;y:number}) => {
    if (selectedPartId === "main") { addComponent(className); return; }
    const part = document.spatialParts?.find(p => p.id === selectedPartId);
    const initial = createNodeForClass(className, "spatial-node-"+(globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)));
    const node = point && initial.properties.Position ? {
      ...initial, properties: {
        ...initial.properties, Position: { type:"UDim2" as const,
          x:{scale:Math.max(-4,Math.min(4,point.x/960)),offset:0},
          y:{scale:Math.max(-4,Math.min(4,point.y/540)),offset:0}}
      }
    } : initial;
    if (!part || part.nodes.length >= 100 || !node.properties.Position || !node.properties.Size) return;
    commit({ ...document, spatialParts: (document.spatialParts ?? []).map(p =>
      p.id === part.id ? { ...p, nodes: [...p.nodes, node] } : p) });
    setSelectedId(node.id);
    setSelectedIds([node.id]);
  };
  const beginSecondaryPointer = (event: PointerEvent<HTMLElement>, part: UiSpatialPart, node: UiNode,
    mode: "move" | "resize", handle: ResizeHandle = "se",
    pointFromClient: (x: number, y: number) => { x: number; y: number } | null) => {
    const start = pointFromClient(event.clientX,event.clientY);
    if (!start) return;
    event.stopPropagation();
    setSelectedPartId(part.id);
    setSelectedId(node.id);
    setSelectedIds([node.id]);
    secondaryDragRef.current = { id: event.pointerId, partId: part.id, nodeId: node.id,
      original: node, document, start, mode, handle, pointFromClient };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveSecondaryPointer = (event: PointerEvent<HTMLDivElement>) => {
    const drag = secondaryDragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const point = drag.pointFromClient(event.clientX,event.clientY);
    if (!point) return;
    const original = drag.original;
    const position = getUdim2(original.properties.Position,"position");
    const size = getUdim2(original.properties.Size,"size");
    const anchor = isTyped(original.properties.AnchorPoint,"Vector2") ? original.properties.AnchorPoint : { x:0.5,y:0.5 };
    const parentWidth = 960, parentHeight = 540;
    const px = position.x.scale * parentWidth + position.x.offset, py = position.y.scale * parentHeight + position.y.offset;
    const sx = size.x.scale * parentWidth + size.x.offset, sy = size.y.scale * parentHeight + size.y.offset;
    let dx = point.x - drag.start.x, dy = point.y - drag.start.y;
    if (snapEnabled && snapStep > 0) {
      dx = Math.round(dx / snapStep) * snapStep;
      dy = Math.round(dy / snapStep) * snapStep;
    }
    let nextPx = px + dx, nextPy = py + dy, nextSx = sx, nextSy = sy;
    if (drag.mode === "resize") {
      const left = px - sx * anchor.x, top = py - sy * anchor.y;
      const right = left + sx, bottom = top + sy;
      const nextLeft = drag.handle.includes("w") ? Math.min(right-8,left+dx) : left;
      const nextRight = drag.handle.includes("e") ? Math.max(left+8,right+dx) : right;
      const nextTop = drag.handle.includes("n") ? Math.min(bottom-8,top+dy) : top;
      const nextBottom = drag.handle.includes("s") ? Math.max(top+8,bottom+dy) : bottom;
      nextSx = nextRight-nextLeft;
      nextSy = nextBottom-nextTop;
      nextPx = nextLeft + nextSx*anchor.x;
      nextPy = nextTop + nextSy*anchor.y;
    }
    const updated: UiNode = {
      ...original, properties: {
        ...original.properties,
        Position: { type:"UDim2" as const,
          x: { ...position.x, scale:(nextPx-position.x.offset)/parentWidth },
          y: { ...position.y, scale:(nextPy-position.y.offset)/parentHeight } },
        ...(drag.mode === "resize" ? {
          Size: { type:"UDim2" as const,
            x: { ...size.x, scale:(nextSx-size.x.offset)/parentWidth },
            y: { ...size.y, scale:(nextSy-size.y.offset)/parentHeight } }
        } : {})
      }
    };
    setDocument(current => ({
      ...current, spatialParts: (current.spatialParts ?? []).map(part => part.id === drag.partId ?
        { ...part, nodes: mapSpatialNodes(part.nodes, drag.nodeId, () => updated) } : part)
    }));
  };
  const endSecondaryPointer = () => {
    const drag = secondaryDragRef.current;
    if (!drag) return;
    secondaryDragRef.current = null;
    setPast(items => [...items.slice(-49), drag.document]);
    setFuture([]);
  };

  const visitTree = (node: UiNode): UiNode[] => [node, ...node.children.flatMap(visitTree)];
  const mcp = useMcpEditorBridge({
    user:cloud.user,projectId:cloud.projectId,document,selectedIds,
    dimension:isSpatial?"3d":"2d",
    applyDocument:(next)=>commit(next),
    undoDocument:()=>{
      if(!past.length)return false;
      undo();
      return true;
    },
    saveProject:(doc)=>cloud.saveNow(doc)
  });
  useEffect(() => {
    const onVoiceEditor = (event: Event) => {
      const detail = (event as CustomEvent<{action?: string; operations?: unknown[]; respond?: (value: unknown) => void}>).detail;
      if (!detail || typeof detail.respond !== "function") return;
      const respond = detail.respond;
      try {
        if (detail.action === "inspect") {
          const roots = selectedPartId === "main" ? [document.root] : document.spatialParts?.find((part) => part.id === selectedPartId)?.nodes ?? [];
          respond({ok:true,dimension:isSpatial ? "3d" : "2d",selectedId,selectedPartId,
            selected:roots.flatMap(visitTree).find((node) => node.id === selectedId) ? (({id,name,className}) => ({id,name,className}))(roots.flatMap(visitTree).find((node) => node.id === selectedId)!) : null,
            nodes:roots.flatMap(visitTree).slice(0,100).map(({id,name,className}) => ({id,name,className})),
            components:components.filter((item) => item.className !== "ScreenGui").map((item) => item.className)}); return;
        }
        if (detail.action === "undo") { if (!past.length) { respond({error:"Não há alterações para desfazer."}); return; } undo(); respond({ok:true}); return; }
        if (detail.action === "save") { void cloud.saveNow(document).then((saved) => respond(saved ? {ok:true} : {error:"Não foi possível salvar o projeto na nuvem."})); return; }
        if (detail.action !== "apply" || !Array.isArray(detail.operations) || !detail.operations.length) { respond({error:"Comando do editor inválido."}); return; }
        const operations = detail.operations.map((raw) => {
          if (!raw || typeof raw !== "object" || !("op" in raw)) throw new Error("Operação inválida.");
          const operation = {...raw} as Record<string, unknown>;
          const part = selectedPartId === "main" ? undefined : document.spatialParts?.find((item) => item.id === selectedPartId);
          if (selectedPartId !== "main" && !part) throw new Error("Parte 3D selecionada não encontrada.");
          const roots = part?.nodes ?? [document.root];
          const allNodes = roots.flatMap(visitTree);
          if (operation.op === "addNode") {
            const className = typeof operation.className === "string" ? operation.className : "";
            if (!components.some((item) => item.className === className) || className === "ScreenGui") throw new Error("Classe de elemento desconhecida.");
            operation.id = "voice-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
            const explicitParent = typeof operation.parentId === "string" ? operation.parentId : undefined;
            const candidate = explicitParent ? allNodes.find((node) => node.id === explicitParent) : allNodes.find((node) => node.id === selectedId);
            const targetId = candidate && canContainNodeClass(candidate,className) ? candidate.id :
              !explicitParent && !part ? findInsertionParentId(document,selectedId,[className]) : undefined;
            if (explicitParent && !targetId) throw new Error("O elemento selecionado não aceita essa classe.");
            if (targetId) operation.parentId = targetId;
            else if (part && !getComponentProperties(className).some((property) => property.name === "Size")) throw new Error("Selecione um GuiObject compatível antes de adicionar esse elemento.");
            else if (!part) throw new Error("Selecione um contêiner compatível antes de adicionar esse elemento.");
            if (part) operation.partId = part.id;
            return operation;
          }
          if (operation.op === "removeNode") {
            if (typeof operation.nodeId !== "string") throw new Error("Informe o ID do elemento para remover.");
            const target = allNodes.find((node) => node.id === operation.nodeId);
            if (!target || target.id === document.root.id) throw new Error("Elemento não encontrado ou protegido.");
            if (part) operation.partId = part.id;
            return operation;
          }
          if (operation.op === "resizeNode") {
            if (typeof operation.nodeId !== "string" || typeof operation.width !== "number" || typeof operation.height !== "number" ||
                !Number.isFinite(operation.width) || !Number.isFinite(operation.height) || operation.width <= 0 || operation.height <= 0 ||
                !["pixels","scale"].includes(String(operation.unit))) throw new Error("Dimensões inválidas.");
            const target = allNodes.find((node) => node.id === operation.nodeId);
            if (!target || !getComponentProperties(target.className).some((property) => property.name === "Size")) throw new Error("Elemento não tem tamanho editável.");
            const toAxis = (value:number) => operation.unit === "scale" ? {scale:value,offset:0} : {scale:0,offset:value};
            operation.op = "setProperty"; operation.property = "Size";
            operation.value = {type:"UDim2",x:toAxis(operation.width),y:toAxis(operation.height)};
            delete operation.width; delete operation.height; delete operation.unit;
            if (part) operation.partId = part.id;
            return operation;
          }
          if (operation.op === "setProperty") { if (part) operation.partId = part.id; return operation; }
          if (operation.op === "addMotionPreset") return operation;
          throw new Error("Operação não permitida pelo agente de voz.");
        });
        const next = applyApiOperations(document,operations as never,isSpatial ? "3d" : "2d");
        const removed = operations.find((operation) => operation.op === "removeNode");
        const removedId = removed && typeof removed.nodeId === "string" ? removed.nodeId : null;
        commit(next);
        if (removedId) {
          const remaining = selectedPartId === "main" ? [next.root] : next.spatialParts?.find((item) => item.id === selectedPartId)?.nodes ?? [];
          const remainingNodes: UiNode[] = remaining.flatMap(visitTree);
          const fallback = remainingNodes.find((node) => node.id === selectedId) ?? remaining[0] ?? next.root;
          setSelectedId(fallback.id); setSelectedIds([fallback.id]); openLayers();
        }
        const added = operations.find((operation) => operation.op === "addNode");
        if (added && typeof added.id === "string") { setSelectedId(added.id); setSelectedIds([added.id]); openLayers(); }
        respond({ok:true,selectedId:added?.id ?? (removedId ? undefined : selectedId),removedId});
      } catch (error) { respond({error:error instanceof Error ? error.message : "Não foi possível executar o comando no editor."}); }
    };
    window.addEventListener("roforge:voice-editor",onVoiceEditor);
    return () => window.removeEventListener("roforge:voice-editor",onVoiceEditor);
  }, [document,selectedId,selectedPartId,isSpatial,cloud,past,undo,commit]);
  useEffect(() => {
    const onVoiceEditor = (event: Event) => {
      const detail = (event as CustomEvent<{action?: string; operations?: unknown[]; respond?: (value: unknown) => void}>).detail;
      if (!detail || typeof detail.respond !== "function") return;
      const respond = detail.respond;
      try {
        if (detail.action === "inspect") {
          const roots = selectedPartId === "main" ? [document.root] : document.spatialParts?.find((part) => part.id === selectedPartId)?.nodes ?? [];
          const nodes = roots.flatMap(visitTree);
          const selectedNode = nodes.find((node) => node.id === selectedId);
          respond({ok:true,dimension:isSpatial ? "3d" : "2d",selectedId,selectedPartId,
            selected:selectedNode ? {id:selectedNode.id,name:selectedNode.name,className:selectedNode.className} : null,
            nodes:nodes.slice(0,100).map(({id,name,className}) => ({id,name,className})),
            components:components.filter((item) => item.className !== "ScreenGui").map((item) => item.className)}); return;
        }
        if (detail.action === "undo") { if (!past.length) { respond({error:"Não há alterações para desfazer."}); return; } undo(); respond({ok:true}); return; }
        if (detail.action === "save") { void cloud.saveNow(document).then((saved) => respond(saved ? {ok:true} : {error:"Não foi possível salvar o projeto na nuvem."})); return; }
        if (detail.action !== "apply" || !Array.isArray(detail.operations) || !detail.operations.length) { respond({error:"Comando do editor inválido."}); return; }
        const operations = detail.operations.map((raw) => {
          if (!raw || typeof raw !== "object" || !("op" in raw)) throw new Error("Operação inválida.");
          const operation = {...raw} as Record<string, unknown>;
          if (operation.op === "addNode") {
            const className = typeof operation.className === "string" ? operation.className : "";
            if (!components.some((item) => item.className === className) || className === "ScreenGui") throw new Error("Classe de elemento desconhecida.");
            operation.id = "voice-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
            const part = selectedPartId === "main" ? undefined : document.spatialParts?.find((item) => item.id === selectedPartId);
            if (selectedPartId !== "main" && !part) throw new Error("Parte 3D selecionada não encontrada.");
            const roots = part?.nodes ?? [document.root];
            const allNodes = roots.flatMap(visitTree);
            const explicitParent = typeof operation.parentId === "string" ? operation.parentId : undefined;
            const candidate = explicitParent ? allNodes.find((node) => node.id === explicitParent) : allNodes.find((node) => node.id === selectedId);
            const targetId = candidate && canContainNodeClass(candidate,className) ? candidate.id :
              !explicitParent && !part ? findInsertionParentId(document,selectedId,[className]) : undefined;
            if (explicitParent && !targetId) throw new Error("O elemento selecionado não aceita essa classe.");
            if (targetId) operation.parentId = targetId;
            else if (part && !getComponentProperties(className).some((property) => property.name === "Size")) throw new Error("Selecione um GuiObject compatível antes de adicionar esse elemento.");
            else if (!part) throw new Error("Selecione um contêiner compatível antes de adicionar esse elemento.");
            if (part) operation.partId = part.id;
            return operation;
          }
          if (operation.op === "setProperty") { if (selectedPartId !== "main") operation.partId = selectedPartId; return operation; }
          if (operation.op === "addMotionPreset") throw new Error("Adição de preset por voz ainda não está disponível.");
          throw new Error("Operação não permitida pelo agente de voz.");
        });
        const next = applyApiOperations(document,operations as never,isSpatial ? "3d" : "2d");
        commit(next);
        const added = operations.find((operation) => operation.op === "addNode");
        if (added && typeof added.id === "string") { setSelectedId(added.id); setSelectedIds([added.id]); openLayers(); }
        respond({ok:true,selectedId:added?.id ?? selectedId});
      } catch (error) { respond({error:error instanceof Error ? error.message : "Não foi possível executar o comando no editor."}); }
    };
    window.addEventListener("roforge:voice-editor",onVoiceEditor);
    return () => window.removeEventListener("roforge:voice-editor",onVoiceEditor);
  }, [document,selectedId,selectedPartId,isSpatial,cloud,past]);
  const changeGraphicStroke = (patch: Partial<GraphicStroke>) => {
    if (!selected || !selected.properties.Position || !selected.properties.Size) return;
    const defaults: GraphicStroke = { style: "solid", color: "#d8edc1", width: 2, dash: 12, gap: 6 };
    const rect = getNodeRect(document, selected);
    const previous = selected.editorData?.graphicStroke ?? {
      ...defaults, sizing: "scaled" as const, referenceSize: Math.max(1, Math.min(rect.right - rect.left, rect.bottom - rect.top))
    };
    const nextNode: UiNode = { ...selected,
      properties: patch.width === 0 ? { ...selected.properties, BorderSizePixel: 0 } : selected.properties,
      editorData: { ...selected.editorData, graphicStroke: { ...previous, ...patch } } };
    const update = (node: UiNode): UiNode => node.id === selected.id ? nextNode : { ...node, children: node.children.map(update) };
    commit({ ...document, root: update(document.root) });
  };
  const selectedVectorRect = selected?.editorData?.vectorShape ? getNodeRect(document, selected) : undefined;
  const selectedStrokeParentId = selected?.className === "UIStroke" ? findParentId(document.root, selected.id) : undefined;
  const strokeHasCorner = Boolean(selectedStrokeParentId &&
    findNode(document.root, selectedStrokeParentId)?.children.some((child) => child.className === "UICorner"));

  return (
    <main className="roforge-editor" data-tools-open={panels.tools} data-inspector-open={panels.inspector}>
      <header className="roforge-topbar">
        <div className="flex min-w-0 items-center gap-3">
          <div className="roforge-brand-mark"><Shapes size={19} /></div>
          <div className="min-w-0"><div className="roforge-brand">ROFORGE</div><div className="roforge-subtitle">Roblox UI Forge</div></div>
          <span className="roforge-divider" />
          <input aria-label="Nome do documento" className="roforge-document-name" value={document.name} onChange={(event) => commit({ ...document, name: event.target.value })} />
          <div className="roforge-cloud-workspace">
            <select aria-label="Meus projetos na nuvem" value={cloud.projectId ?? ""}
              disabled={!cloud.user || cloud.listLoading}
              onChange={(event) => { if (event.target.value) void cloud.openProject(event.target.value); }}>
              <option value="">Meus projetos</option>
            {cloud.projects.map((project) => <option key={project.id} value={project.id}>{project.live_session_id ? "[LIVE] " : ""}{project.name}</option>)}
            </select>
            <button type="button" onClick={() => void cloud.newProject()} disabled={cloud.status === "loading"}>Novo</button>
            <button type="button" className="roforge-cloud-save" disabled={!cloud.user || !validation.success || cloud.status === "saving" || cloud.status === "loading"}
              onClick={() => void cloud.saveNow()}>Salvar</button>
            {cloud.status === "conflict" ? <button type="button" onClick={() => void cloud.reloadProject()}>Carregar versão remota</button> : null}
            {cloud.projectId ? <button type="button" className="roforge-cloud-delete" onClick={() => void cloud.deleteProject()}>Excluir</button> : null}
            <span className={"roforge-save-state" + (cloud.status === "error" || cloud.status === "conflict" ? " roforge-cloud-failed" : "")}
              role="status" title={cloud.error || (cloud.live ? "Live ativo: Studio e Roforge compartilham revisões do mesmo projeto" : cloud.user ? "Projeto salvo; exportação e importação continuam manuais fora do Live" : "Entre com Google para salvar projetos na nuvem")}>
              {cloud.error || (cloud.live ? "Live | Studio <-> Roforge" : cloud.user ? cloud.statusLabel : "Local | faca login")}
            </span>
          </div>
          <span title={mcp.message || (mcp.sessionId ? "Sessão MCP: "+mcp.sessionId : "Entre com Google para conectar o MCP")} style={{fontSize:11,whiteSpace:"nowrap",color:mcp.status==="connected"?"#3ecf8e":"#a5a5a5"}}>
            MCP {mcp.status==="connected"?"● Online":mcp.status==="connecting"?"◌ Conectando":mcp.status==="error"?"! Erro":"○ Offline"}
          </span>
        </div>
        <div className="roforge-toolbar">
          <button type="button" title="Desfazer (Ctrl+Z)" onClick={undo} disabled={!past.length}><Undo2 size={16} /></button>
          <button type="button" title="Refazer (Ctrl+Shift+Z)" onClick={redo} disabled={!future.length}><Redo2 size={16} /></button>
          <span className="roforge-divider" />
          <button type="button" title="Diminuir zoom" onClick={() => setZoom((value) => Math.max(0.1, value - 0.1))}><ZoomOut size={16} /></button>
          <span className="roforge-zoom-label">{Math.round(zoom * 100)}%</span>
          <button type="button" title="Aumentar zoom" onClick={() => setZoom((value) => Math.min(1.5, value + 0.1))}><ZoomIn size={16} /></button>
          <button type="button" title="Ajustar zoom" onClick={() => {
            const canvas = scrollRef.current;
            setZoom(canvas ? Math.max(0.1, Math.min(0.8, (canvas.clientWidth - 48) / device.width, (canvas.clientHeight - 160) / device.height)) : 0.8);
            if (canvas) { canvas.scrollLeft = 0; canvas.scrollTop = 0; }
          }}><Hand size={15} /></button>
          <button type="button" title="Copiar seleção (Ctrl+C)" onClick={() => copySelected()}><Copy size={14} /></button>
          <button type="button" title="Recortar seleção (Ctrl+X)" onClick={() => copySelected(true)}><Scissors size={14} /></button>
          <button type="button" title="Colar (Ctrl+V)" onClick={pasteClipboard} disabled={!hasClipboard}><ClipboardPaste size={14} /></button>
          <button type="button" title="Ativar/desativar snapping" className={snapEnabled ? "tool-active" : ""} onClick={() => setSnapEnabled((value) => !value)}>Snap</button>
          <select aria-label="Espaçamento do snapping" title="Espaçamento do snapping" value={snapStep} onChange={(event) => setSnapStep(Number(event.target.value))} disabled={!snapEnabled}>
            <option value={4}>4 px</option><option value={8}>8 px</option><option value={16}>16 px</option><option value={32}>32 px</option>
          </select>
          <button type="button" title="Mostrar/ocultar guias centrais e inteligentes" className={guidesEnabled ? "tool-active" : ""} onClick={() => setGuidesEnabled((value) => !value)}>Guias</button>
          <button type="button" title="Prévia de ações de interface" className={gamePreviewEnabled ? "tool-active" : ""} aria-pressed={gamePreviewEnabled}
            onClick={() => {
              setGamePreviewEnabled((current) => !current);
              setGamePreviewPatches(new Map());
              stopMotionPlayback();
              setMotionPreviewIndex(null);
              setTestMotionResults(new Map());
              setTestMotionOverrides(new Map());
            }}>
            {gamePreviewEnabled ? "Sair do teste" : "Testar UI"}
          </button>
          <span className="roforge-divider" />

        </div>
      </header>
      <button type="button" className="studio-export-float roforge-export-button" disabled={!validation.success}
        onClick={() => setExportOpen(true)}><Code2 size={15}/> Exportar</button>

      <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif,.png,.jpg,.jpeg,.webp,.gif,.avif" className="sr-only" onChange={handleImageUpload} />
      <div className="roforge-workspace">
        <div className="studio-panel-rail studio-panel-rail-left">
          <button type="button" aria-controls="studio-tools-panel" aria-expanded={panels.tools} onClick={() => togglePanel("tools")}>
            <PanelLeft size={16}/> Engines
          </button>
          <button type="button" aria-controls="studio-layers-panel" aria-expanded={panels.layers} onClick={() => togglePanel("layers")}><Layers3 size={16}/> Camadas</button>
        </div>
        <div className="studio-panel-rail studio-panel-rail-right">
          <button type="button" aria-controls="studio-inspector-panel" aria-expanded={panels.inspector} onClick={() => togglePanel("inspector")}>
            <PanelRight size={16}/> Propriedades
          </button>
        </div>
        <aside id="studio-tools-panel" className="roforge-left-panel studio-floating-panel studio-tools" hidden={!panels.tools}>
            <div className="roforge-export-tabs" role="tablist" aria-label="Motores do editor">
              <button type="button" role="tab" aria-selected={activeEngine === "graphy"} className={activeEngine === "graphy" ? "active" : ""} onClick={() => setActiveEngine("graphy")}>Graphy</button>

              <button type="button" role="tab" aria-selected={activeEngine === "elements"} className={activeEngine === "elements" ? "active" : ""} onClick={() => setActiveEngine("elements")}>Elementos</button>
              <button type="button" role="tab" aria-selected={activeEngine === "brush"} className={activeEngine === "brush" ? "active" : ""} onClick={() => setActiveEngine("brush")}>Brushes</button>
              <button type="button" role="tab" aria-selected={activeEngine === "motion"} className={activeEngine === "motion" ? "active" : ""} onClick={() => setActiveEngine("motion")}>Motion</button>
              <button type="button" role="tab" aria-selected={activeEngine === "game-ui"} className={activeEngine === "game-ui" ? "active" : ""} onClick={() => setActiveEngine("game-ui")}>Game UI</button>
              <button type="button" role="tab" aria-selected={activeEngine === "icon"} className={activeEngine === "icon" ? "active" : ""} onClick={() => setActiveEngine("icon")}>Icon</button>
              <button type="button" role="tab" aria-selected={activeEngine === "community-ui"} className={activeEngine === "community-ui" ? "active" : ""} onClick={() => setActiveEngine("community-ui")}>Comunidade UI</button>
            </div>
            {activeEngine === "brush" ? <>
              <SmartBrushPanel settings={brushSettings} onChange={setBrushSettings} variants={brushVariants}
                onVariants={next => { setBrushVariants(next); try { saveBrushes(next); } catch { setBrushError("Biblioteca disponível nesta sessão. O armazenamento local está cheio."); } }}
                active={brushActive} onActive={active => {
                  setBrushActive(active); setVectorTool("select"); setGamePreviewEnabled(false);
                  if (active && window.matchMedia("(max-width: 1199px)").matches) setPanels(p => ({ ...p, tools: false }));
                }} />
              {brushError && <p role="alert" className="roforge-image-error">{brushError}</p>}
              {brushActive && <p className="roforge-inspector-description">Pinte no canvas. Esc encerra o pincel.</p>}
            </> : activeEngine === "icon" ? <IconStudio onImage={importCommunityImage} /> : activeEngine === "community-ui" ? <CommunityUiEngine onDocument={importCommunityDocument} onImage={importCommunityImage} /> : activeEngine === "elements" ? <>
            <div className="roforge-panel-heading">Elementos Roblox <span>{components.length}</span></div>
            <button type="button" className="roforge-image-import" onClick={() => { setImageImportMode("new"); imageInputRef.current?.click(); }}>
              <ImageIcon size={14} /> Adicionar imagem como elemento
            </button>
            {imageImportError ? <p className="roforge-image-error" role="alert">{imageImportError}</p> : null}
            <FloatingField label="Buscar elemento..." shellClassName="roforge-search" leading={<Search size={14} />} value={query} onChange={(event) => setQuery(event.target.value)}/>
            <div className="roforge-assets-list">
              <div className="roforge-panel-heading">Formas (Shapes)</div>
              <p className="roforge-inspector-description">Crie e edite polígonos, curvas e paths com as ferramentas de forma acima do canvas.</p>
              {groupedComponents.map((group) => group.items.length ? <div key={group.name}>
                <div className="roforge-panel-heading">{group.name} <span>{group.items.length}</span></div>
                {group.items.map((item) => (
                <button type="button" className="roforge-asset" key={item.className} draggable={item.className !== "ScreenGui"} onDragStart={(event) => { event.dataTransfer.setData("application/x-roforge-class", item.className); event.dataTransfer.effectAllowed = "copy"; }} onClick={() => addComponent(item.className)} disabled={item.className === "ScreenGui"} title={item.className === "ScreenGui" ? "ScreenGui é a raiz do documento" : item.description}>
                  <span className="roforge-asset-icon">{item.category === "text" ? <Type size={16} /> : item.category === "image" ? <ImageIcon size={16} /> : item.category === "layout" ? <AlignLeft size={16} /> : <Frame size={16} />}</span>
                  <span><strong>{item.className}</strong><small>{item.category}</small></span>
                  <Plus size={14} className="roforge-asset-add" />
                </button>
                ))}
              </div> : null)}
              {!filteredComponents.length ? <p className="roforge-empty">Nenhum elemento encontrado.</p> : null}
            </div>
            </> : activeEngine === "graphy" ? <>
            <GraphyTextStudio selected={selected} onMaterial={changeGraphyMaterial} onOptions={changeGraphyOptions} onFont={font=>changeProperty("Font",{type:"EnumItem",enumType:"Font",value:font})}/>
            {graphyError && <p role="alert" className="roforge-image-error">{graphyError}</p>}
            {isSpatial && <details className="studio-spatial-settings"><summary>Part e câmera</summary><Editor3DStudio config={document.spatial3d}
                onChange={next=>commit({...document,spatial3d:next,
                  spatialMode:(document.spatialParts?.length??0)>0?"advanced":"normal",
                  spatialTarget:document.spatialTarget??"world"})}
                placement={document.spatialTarget??"world"}
                onPlacementChange={target=>commit({...document,spatialTarget:target,spatialMode:document.spatialParts?.length?"advanced":"normal",
                  ...(target==="hud"?{hudDistance:document.hudDistance??10}:{}),
                  ...(!document.spatial3d?{spatial3d:{...DEFAULT_SPATIAL3D,position:target==="hud"?{x:0,y:0,z:0}:DEFAULT_SPATIAL3D.position}}:
                    {spatial3d:target==="hud"&&document.spatialTarget!=="hud"?
                      {...document.spatial3d,position:{x:0,y:0,z:0}}:document.spatial3d})})}
                hudDistance={document.hudDistance??10}
                onHudDistanceChange={distance=>commit({...document,hudDistance:distance,spatialTarget:"hud",spatialMode:document.spatialParts?.length?"advanced":"normal",
                  ...(!document.spatial3d?{spatial3d:{...DEFAULT_SPATIAL3D,position:{x:0,y:0,z:0}}}:{})})}
                parts={document.spatialParts ?? []}
                onPartsChange={parts=>commit({...document,spatialParts:parts.length?parts:undefined,
                  spatialMode:document.spatial3d?(parts.length?"advanced":"normal"):(parts.length?"hybrid":undefined),
                  ...(parts.length?{spatialTarget:document.spatialTarget??"world"}:{})})}
                selectedPartId={selectedPartId} onSelectPart={selectSpatialPart}
                camera={document.gameplayCamera ?? { ...DEFAULT_GAMEPLAY_CAMERA, enabled: true }}
                onCameraChange={camera => commit({ ...document, gameplayCamera: camera })}
                selectedNodeId={selectedId} onSelectNode={id => {setSelectedId(id);setSelectedIds([id]);}}
                onUpdatePartNode={updateSpatialNode}
                onRemovePartNode={(partId,nodeId) => {
                  commit({ ...document, spatialParts:(document.spatialParts ?? []).map(part =>
                    part.id === partId ? { ...part, nodes:part.nodes.filter(node => node.id !== nodeId) } : part) });
                  setSelectedId(document.root.id);
                  setSelectedIds([document.root.id]);
                }}
                /></details>}
            </>
            : activeEngine === "game-ui" ? <>
              <GameUiStudio document={document} selected={selected} onInsert={insertGamePreset} onCommit={commit}
                previewEnabled={gamePreviewEnabled}
                onPreviewChange={(enabled) => { setGamePreviewEnabled(enabled); setGamePreviewPatches(new Map()); }}
                onResetPreview={() => setGamePreviewPatches(new Map())} />
              {gameUiError ? <p role="alert" className="roforge-image-error">{gameUiError}</p> : null}
            </> : <div className="roforge-motion-panel">
              <details className="studio-responsive-rules"><summary>Regras responsivas</summary>
                <ResponsiveStudio key={selected?.id ?? "root"} document={document} selected={selected} preset={devicePreset} onPreset={setDevicePreset} onCommit={commit} hidePreset />
              </details>
              <div className="roforge-panel-heading">Motion e áudio <span>{document.motion?.length ?? 0}</span></div>
              <p className="roforge-inspector-description">Escolha um elemento no canvas ou nas Camadas e configure sua interação. O resultado é exportado no pacote .rbxmx.</p>
              <label>Preset
                <select aria-label="Preset de animação" value={motionDraft?.preset ?? ""} onChange={(event) => {
                  if (!selected || !event.target.value) { setMotionDraft(null); return; }
                  const preset = createPresetAction(selected.id, event.target.value);
                  setMotionDraft(preset); setMotionTrigger(preset.trigger); setMotionProperty(preset.property);
                  setMotionValue(preset.value); setMotionDuration(preset.duration);
                }}>
                  <option value="">Personalizado</option>
                  {(["Cursor", "Luz", "Contínuo", "Entrada", "Saída", "Interação"] as const).map((category) => <optgroup key={category} label={category}>
                    {MOTION_PRESETS.filter((preset) => preset.category === category).map((preset) =>
                      <option value={preset.id} key={preset.id}>{preset.label}</option>)}
                  </optgroup>)}
                </select>
              </label>
              <label>Gatilho
                <select value={motionTrigger} onChange={(event) => { const trigger = event.target.value as UiMotionAction["trigger"]; setMotionTrigger(trigger); setMotionDraft((current) => current ? { ...current, trigger } : null); }}>
                  <option value="Activated">Activated (clique/toque)</option>
                  <option value="MouseEnter">MouseEnter</option>
                  <option value="MouseLeave">MouseLeave</option>
                  <option value="Auto">Auto (ao abrir)</option>
                  <option value="PointerMove">PointerMove (cursor/touch)</option>
                </select>
              </label>
              <label>Propriedade animada
                <select value={motionProperty} onChange={(event) => {
                  const property = event.target.value as UiMotionAction["property"];
                  const value = property === "Rotation" ? motionValue : Math.min(1, Math.max(0, motionValue));
                  setMotionProperty(property); setMotionValue(value);
                  setMotionDraft((previous) => previous ? { ...previous, property, value, keyframes: undefined } : null);
                }}>
                  <option value="BackgroundTransparency">BackgroundTransparency</option>
                  <option value="ImageTransparency">ImageTransparency</option>
                  <option value="TextTransparency">TextTransparency</option>
                  <option value="Rotation">Rotation</option>
                  <option value="Scale">Scale (UIScale)</option>
                  <option value="PositionX">PositionX (offset)</option>
                  <option value="PositionY">PositionY (offset)</option>
                  <option value="StrokeThickness">StrokeThickness (UIStroke)</option>
                  <option value="StrokeTransparency">StrokeTransparency (UIStroke)</option>
                  <option value="Opacity">Opacity (elemento e filhos)</option>
                </select>
              </label>
              <FloatingField label="Valor final" type="number" step="0.05" value={motionValue} onChange={(event) => {
                  const value = Number(event.target.value);
                  setMotionValue(value);
                  setMotionDraft((previous) => previous ? {
                    ...previous, value,
                    keyframes: previous.keyframes?.map((frame, index, all) =>
                      index === all.length - 1 ? { ...frame, value } : frame)
                  } : null);
                }}/>
              <FloatingField label="Duração (s)" type="number" min="0" max="30" step="0.05" value={motionDuration} onChange={(event) => { const duration = Number(event.target.value); setMotionDuration(duration); setMotionDraft((current) => current ? { ...current, duration } : null); }}/>
              <FloatingField label="Som Roblox (ID opcional)" inputMode="numeric" value={motionSoundId} onChange={(event) => { setMotionSoundId(event.target.value); setMotionDraft((current) => current ? { ...current, soundId: event.target.value || undefined } : null); }} placeholder="Som de clique ou interação"/>
              <FloatingField label="Volume" type="number" min="0" max="1" step="0.1" value={motionVolume} onChange={(event) => { const volume = Number(event.target.value); setMotionVolume(volume); setMotionDraft((current) => current ? { ...current, volume } : null); }}/>
              <MotionTimeline action={motionDraft ?? { nodeId: selected?.id ?? "", trigger: motionTrigger, property: motionProperty,
                value: motionValue, duration: motionDuration, volume: motionVolume }}
                sourceValue={selected ? motionSourceValue(selected, motionProperty) : 0}
                key={motionEditIndex === null ? "new" : "motion-" + motionEditIndex}
                onChange={setMotionDraft} progress={motionProgress} setProgress={setMotionProgress}
                onPreview={playMotionPreview}
                onResetPreview={() => { stopMotionPlayback(); setMotionPreviewIndex(null); setMotionProgress(0); }} />
              {motionError ? <p role="alert" className="roforge-image-error">{motionError}</p> : null}
              <button type="button" className="roforge-image-import" onClick={saveMotionAction} disabled={!selected || selected.className === "ScreenGui"}>{motionEditIndex === null ? "Adicionar interação" : "Salvar interação"}</button>
              {(document.motion ?? []).map((action, index) => (
                <div className="roforge-motion-action" key={index}>
                  <strong>{findNode(document.root, action.nodeId)?.name ?? action.nodeId}</strong>
                  <small>{action.trigger} · {action.property}: {action.value} · {action.duration}s{action.soundId ? " · áudio" : ""}</small>
                  <div><button type="button" onClick={() => editMotionAction(action, index)}>Editar</button>
                    <button type="button" onClick={() => { commit({ ...document, motion: document.motion?.filter((_, i) => i !== index) }); setMotionEditIndex(null); }}>Remover</button></div>
                </div>
              ))}
            </div>}
        </aside>
        <aside id="studio-layers-panel" className={"roforge-left-panel studio-floating-panel studio-layers" + (panels.tools ? " studio-layers-next" : "")} hidden={!panels.layers}>
            <div className="roforge-panel-heading">Hierarquia <span>{flattenNodes(document.root).length}</span></div>
            <div className="roforge-tree">{renderTree(document.root)}</div>
            <div className="roforge-panel-footer"><button type="button" onClick={deleteSelected} disabled={!selectedIds.some((id) => id !== document.root.id)}><Trash2 size={13} /> Excluir selecionado</button></div>
        </aside>

        <section data-studio-view={spatialView} className={"roforge-canvas-area" + (isSpatial && spatialView === "split" ? " roforge-3d-split" : "")}>
          {testingUi ? <div className="roforge-test-report" role="status" aria-live="polite">
            <strong>{testMotionStatus === "ok" ? "OK — Todas as animações testadas funcionaram" :
              testMotionStatus === "error" ? "Erro — Uma ou mais animações falharam" :
              testMotionStatus === "empty" ? "Nenhuma animação configurada" : "Testando UI — Interaja com os elementos"}</strong>
            <span>{[...testMotionResults.values()].filter((result) => result.status === "ok").length}/{testMotionResults.size} animações verificadas</span>
            {testMotionResults.size ? <details>
              <summary>Diagnóstico individual</summary>
              <ul>{[...testMotionResults.entries()].map(([index, result]) => {
                const action = document.motion?.[index];
                const name = action ? findNode(document.root, action.nodeId)?.name ?? action.nodeId : "Ação desconhecida";
                return <li key={index}>{name}: {action?.property ?? "Motion"} · {action?.trigger ?? "Evento"} — {
                  result.status === "ok" ? "OK" : result.status === "error" ? "Erro" :
                  result.status === "running" ? "Executando" : "Não testado"
                }{result.message ? " — " + result.message : ""}</li>;
              })}</ul>
            </details> : null}
          </div> : null}
          {viewControlHost && createPortal(
            <div className="studio-view-switch" role="group" aria-label="Visualização do canvas">
              {([{id:"surface",label:"2D"},{id:"spatial",label:"3D"},{id:"split",label:"Dividido"}] as const).map(view =>
                <button key={view.id} type="button" aria-pressed={spatialView === view.id}
                  onClick={() => { setSpatialView(view.id); setGamePreviewEnabled(false); if (view.id === "surface" && selectedPartId !== "main") { setSelectedPartId("main"); setSelectedId(document.root.id); setSelectedIds([document.root.id]); } }}>{view.label}</button>)}
            </div>
            , viewControlHost
          )}
          <div className="roforge-canvas-toolbar">
            <div><button type="button" className="studio-motion-shortcut" aria-pressed={brushActive}
              onClick={() => { setActiveEngine("brush"); setPanels(p => ({ ...p, tools: true })); }}>Brushes</button>
              <button type="button" className="studio-motion-shortcut" onClick={() => { setActiveEngine("motion"); setPanels(p => ({ ...p, tools: true })); }}>Motion</button><div className="studio-device-switch" role="group" aria-label="Dispositivo do canvas">
              {([{id:"desktop",label:"PC",Icon:Monitor},{id:"phone",label:"Mobile",Icon:Smartphone},{id:"tablet",label:"Tablet",Icon:Tablet}] as const).map(({id,label,Icon}) =>
                <button key={id} type="button" aria-label={label} title={label} aria-pressed={devicePreset===id} onClick={()=>setDevicePreset(id)}><Icon size={16}/></button>)}
            </div><VectorShapeToolbar activeTool={vectorTool} onChange={tool => { setVectorTool(tool); setBrushActive(false); }} onAddModifier={addModifier} canAddModifier={Boolean(getModifierTarget())} /></div>
            <div><span className="roforge-dimension-label">{device.width} × {device.height}</span><span className="roforge-canvas-separator">·</span><span className="roforge-canvas-hint">{devicePreset === "desktop" ? "Centro para mover · 8 alças para redimensionar" : "Prévia adaptativa · geometria somente leitura"}</span></div>
          </div>
          {brushActive && !gamePreviewEnabled && spatialView !== "simulate" &&
            <BrushQuickControls settings={brushSettings} variants={brushVariants} onChange={setBrushSettings} floating />}
          {isSpatial ? (
            <div className="roforge-3d-preview-shell">
              <Editor3DViewport config={document.spatial3d ?? DEFAULT_SPATIAL3D}
                onMove={(position) => changeSpatialPart("main", { ...(document.spatial3d ?? DEFAULT_SPATIAL3D), position })}
                parts={document.spatialParts ?? []} selectedPartId={selectedPartId} onSelectPart={selectSpatialPart}
                onChangePart={changeSpatialPart} onPartChangeStart={beginSpatialPartResize} onPartChangeEnd={endSpatialPartResize}
                camera={document.gameplayCamera ?? { ...DEFAULT_GAMEPLAY_CAMERA, enabled: true }} mode={spatialView}
                onSurfacePointerMove={event=>{ movePointer(event); moveSecondaryPointer(event); }}
                onSurfacePointerEnd={()=>{ endPointer(); endSecondaryPointer(); }}
                onSurfaceDrop={(className, point) => {
                  if (!gamePreviewEnabled && vectorTool === "select") addSpatialComponent(className, point);
                }}
                renderSecondary={(part,pointFromClient) => <>
                  {part.nodes.map(node => <RenderNode key={node.id} node={node} motionOverrides={motionOverrides} selectedId={selectedId}
                    onRotate={(id,phase,angle)=>rotateNode(id,phase,angle,part.id)}
                    selectedIds={selectedIds} onSelect={id=>{setSelectedPartId(part.id);setSelectedId(id);setSelectedIds([id]);}}
                    onPointerStart={(event,item,mode,handle) => {
                      if (spatialView !== "simulate") beginSecondaryPointer(event,part,item,mode,handle,pointFromClient);
                    }}
                    showResizeHandle={spatialView!=="simulate"} gamePreviewEnabled={spatialView==="simulate"}
                    onActivate={id=>setGamePreviewPatches(current=>applyUiInteractions(document,current,id))} onTestMotion={dispatchTestMotion} />)}
                  {brushActive && spatialView !== "simulate" && <BrushSurface settings={brushSettings} variants={brushVariants} nextStrokeIndex={nextBrushStroke} onVariantUsed={onBrushVariantUsed}
                    project={pointFromClient} onStroke={(asset, bounds) => applyBrushStroke(asset, bounds, part.id)} />}
                </>}>
                {(pointFromClient) => <>
                  {guidesEnabled ? <><div className="roforge-guide-x" /><div className="roforge-guide-y" /></> : null}
                  {dynamicGuideX !== null ? <div className="roforge-smart-guide-x" style={{ left: dynamicGuideX }} /> : null}
                  {dynamicGuideY !== null ? <div className="roforge-smart-guide-y" style={{ top: dynamicGuideY }} /> : null}
                  {renderedRoot.children.map((node) => (
                    <RenderNode onRotate={rotateNode} key={node.id} node={node} onMotionPointer={(x, y) => { motionPointerGoalRef.current = { x, y }; }} selectedId={selectedId} selectedIds={selectedIds}
                      motionOverrides={motionOverrides} onTestMotion={dispatchTestMotion} gamePreviewEnabled={gamePreviewEnabled || spatialView === "simulate"}
                      onActivate={(sourceId) => setGamePreviewPatches((current) => applyUiInteractions(document, current, sourceId))}
                      onSelect={(id) => { setSelectedId(id); setSelectedIds((ids) => ids.includes(id) ? ids : [id]); }}
                      onPointerStart={(event, item, mode, handle) => {
                        if (!gamePreviewEnabled && spatialView !== "simulate" && vectorTool === "select") beginPointer(event, item, mode, handle, pointFromClient);
                      }}
                      showResizeHandle={!gamePreviewEnabled && !rootGroupBounds} />
                  ))}
                  {brushActive && !gamePreviewEnabled && spatialView !== "simulate" &&
                    <BrushSurface settings={brushSettings} variants={brushVariants} nextStrokeIndex={nextBrushStroke} onVariantUsed={onBrushVariantUsed} project={pointFromClient} onStroke={applyBrushStroke} />}
                  {!gamePreviewEnabled && !brushActive ? <VectorShapeOverlay activeTool={vectorTool} zoom={1}
                    pointFromClient={pointFromClient} onCreate={createVectorShape}
                    selectedShape={selected?.editorData?.vectorShape}
                    selectedBounds={selectedVectorRect ? {
                      left: selectedVectorRect.left, top: selectedVectorRect.top,
                      width: selectedVectorRect.right - selectedVectorRect.left,
                      height: selectedVectorRect.bottom - selectedVectorRect.top
                    } : undefined}
                    onUpdateSelectedShape={updateSelectedVectorShape} onEditStart={beginVectorEdit}
                    onEditEnd={endVectorEdit} /> : null}
                  {!gamePreviewEnabled && rootGroupBounds && vectorTool === "select" ?
                    <div className="roforge-group-selection" style={{
                      left: rootGroupBounds.left, top: rootGroupBounds.top,
                      width: rootGroupBounds.right - rootGroupBounds.left,
                      height: rootGroupBounds.bottom - rootGroupBounds.top
                    }}>
                      <span>{rootGroupBounds.count} selecionados</span>
                      {resizeHandles.map((handle) => <button key={handle} type="button"
                        aria-label={handle === "center" ? "Mover grupo em 3D" : "Redimensionar grupo em 3D: " + handle}
                        className={"roforge-transform-handle roforge-handle-" + handle}
                        onPointerDown={(event) => {
                          const primary = findNode(document.root, selectedId);
                          if (primary) beginPointer(event, primary, handle === "center" ? "move" : "resize", handle, pointFromClient);
                        }} onClick={(event) => event.stopPropagation()} />)}
                    </div> : null}
                </>}
              </Editor3DViewport>
            </div>
          ) : null}
          {!isSpatial || spatialView !== "spatial" ? <div className="roforge-canvas-scroll" ref={scrollRef}>
            <div className="roforge-artboard-wrap" style={{ width: device.width * zoom, height: device.height * zoom }}>
              <div
                className={`roforge-artboard ${spacePressedRef.current ? "pan-ready" : ""}` }
                style={{ transform: `scale(${zoom})`, width: device.width, height: device.height }}
                onPointerMove={(event) => {
                  if (panRef.current && scrollRef.current) {
                    const pan = panRef.current;
                    scrollRef.current.scrollLeft = pan.scrollLeft - (event.clientX - pan.x);
                    scrollRef.current.scrollTop = pan.scrollTop - (event.clientY - pan.y);
                    return;
                  }
                  if (devicePreset === "desktop" && !gamePreviewEnabled) movePointer(event);
                }}
                onPointerDownCapture={(event) => {
                  if (event.button === 1 || spacePressedRef.current) {
                    event.preventDefault();
                    panRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, scrollLeft: scrollRef.current?.scrollLeft ?? 0, scrollTop: scrollRef.current?.scrollTop ?? 0 };
                    event.currentTarget.setPointerCapture(event.pointerId);
                  }
                }}
                onPointerDown={(event) => { if (event.target === event.currentTarget) { setSelectedId(document.root.id); setSelectedIds([document.root.id]); } }}
                onPointerUp={(event) => { if (panRef.current?.pointerId === event.pointerId) { panRef.current = null; dragRef.current = null; } else endPointer(); }}
                onPointerCancel={() => { if (panRef.current) { panRef.current = null; dragRef.current = null; } else endPointer(); }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const className = event.dataTransfer.getData("application/x-roforge-class");
                  if (!className || className === "ScreenGui") return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  if (devicePreset === "desktop" && !gamePreviewEnabled) insertComponent(className, { x: (event.clientX - rect.left) / zoom, y: (event.clientY - rect.top) / zoom });
                }}
                role="application"
                tabIndex={0}
                onKeyDown={(event) => { if (event.key === "Escape") { setSelectedId(document.root.id); setSelectedIds([document.root.id]); setDynamicGuideX(null); setDynamicGuideY(null); } }}
                aria-label={gamePreviewEnabled ? "Prévia interativa da interface Roblox" : "Canvas de edição da interface Roblox"}
              >
                {guidesEnabled ? <><div className="roforge-guide-x" /><div className="roforge-guide-y" /></> : null}
                {dynamicGuideX !== null ? <div className="roforge-smart-guide-x" style={{ left: dynamicGuideX }} /> : null}
                {dynamicGuideY !== null ? <div className="roforge-smart-guide-y" style={{ top: dynamicGuideY }} /> : null}
                <span key={spatialView} className="studio-card-beam" aria-hidden="true"/>
                {renderedRoot.children.map((node) => (
                  <RenderNode motionOverrides={motionOverrides} onTestMotion={dispatchTestMotion} onMotionPointer={(x, y) => { motionPointerGoalRef.current = { x, y }; }} gamePreviewEnabled={gamePreviewEnabled}
                    onActivate={(sourceId) => setGamePreviewPatches((current) => applyUiInteractions(document, current, sourceId))}
                    onRotate={rotateNode} key={node.id} node={node} selectedId={selectedId} selectedIds={selectedIds} onSelect={(id) => { setSelectedId(id); setSelectedIds((ids) => ids.includes(id) ? ids : [id]); }} onPointerStart={(event, item, mode, handle) => { if (devicePreset === "desktop" && !gamePreviewEnabled) beginPointer(event, item, mode, handle); }} showResizeHandle={devicePreset === "desktop" && !gamePreviewEnabled && !rootGroupBounds} />
                ))}
                {devicePreset === "desktop" && !gamePreviewEnabled && brushActive &&
                  <BrushSurface settings={brushSettings} variants={brushVariants} nextStrokeIndex={nextBrushStroke} onVariantUsed={onBrushVariantUsed} width={device.width} height={device.height} onStroke={applyBrushStroke} />}
                {devicePreset === "desktop" && !gamePreviewEnabled && !brushActive ? <VectorShapeOverlay activeTool={vectorTool} zoom={zoom} onCreate={createVectorShape}
                  selectedShape={selected?.editorData?.vectorShape}
                  selectedBounds={selectedVectorRect ? {
                    left: selectedVectorRect.left, top: selectedVectorRect.top,
                    width: selectedVectorRect.right - selectedVectorRect.left,
                    height: selectedVectorRect.bottom - selectedVectorRect.top
                  } : undefined}
                  onUpdateSelectedShape={updateSelectedVectorShape} onEditStart={beginVectorEdit} onEditEnd={endVectorEdit} /> : null}
                {devicePreset === "desktop" && !gamePreviewEnabled && rootGroupBounds ? <div className="roforge-group-selection" style={{ left: rootGroupBounds.left, top: rootGroupBounds.top, width: rootGroupBounds.right - rootGroupBounds.left, height: rootGroupBounds.bottom - rootGroupBounds.top }}>
                  <span>{rootGroupBounds.count} selecionados</span>
                  {resizeHandles.map((handle) => (
                    <button
                      key={handle}
                      type="button"
                      aria-label={handle === "center" ? "Mover grupo" : `Redimensionar grupo: ${handle}`}
                      className={`roforge-transform-handle roforge-handle-${handle}`}
                      onPointerDown={(event) => { const primary = findNode(document.root, selectedId); if (primary) beginPointer(event, primary, handle === "center" ? "move" : "resize", handle); }}
                      onClick={(event) => event.stopPropagation()}
                    />
                  ))}
                </div> : null}
                {!document.root.children.length ? (
                  <div className="roforge-empty-canvas"><div><Plus size={24} /><strong>Comece adicionando um elemento</strong><span>Escolha Frame, TextLabel, Button ou outro componente no painel esquerdo.</span></div></div>
                ) : null}
              </div>
            </div>
          </div> : null}
          <div className="roforge-statusbar">
            <span><span className={`roforge-status-dot ${validation.success ? "" : "invalid"}`} /> {validation.success ? "Documento válido" : "Documento contém propriedades inválidas"}</span>
            <span>{flattenNodes(document.root).length} instâncias · Schema 1.0</span>
          </div>
        </section>

        <aside id="studio-inspector-panel" className="roforge-right-panel studio-floating-panel studio-inspector" hidden={!panels.inspector}>
          <div className="roforge-inspector-header"><Settings2 size={15} /> <strong>Propriedades</strong><span>{selected?.className}</span></div>
          <div className="studio-property-modes" role="group" aria-label="Modo de propriedades">
            <button type="button" aria-pressed={propertyMode === "graphy"} onClick={() => setPropertyMode("graphy")}>Graphy</button>
            <button type="button" aria-pressed={propertyMode === "roblox"} onClick={() => setPropertyMode("roblox")}>Roblox</button>
          </div>
          {selected ? <>
            {propertyMode === "graphy" && <section className="roforge-inspector-section">
              <div className="roforge-section-title">Geometria e aparência</div>
              <PropertyRow label="Nome"><input value={selected.name} onChange={event => renameSelected(event.target.value)}/></PropertyRow>
              {(["Position", "Size", "AnchorPoint", "Rotation", "ZIndex", "Visible", "BackgroundColor3", "BackgroundTransparency", "Text", "TextSize", "TextColor3"] as const).map(name => {
                const property = getComponentProperties(selected.className).find(item => item.name === name);
                if (!property) return null;
                const labels: Record<string,string> = { Position:"Posição", Size:"Dimensões", AnchorPoint:"Âncora", Rotation:"Rotação", ZIndex:"Ordem", Visible:"Visível", BackgroundColor3:"Preenchimento", BackgroundTransparency:"Transparência", Text:"Texto", TextSize:"Tamanho do texto", TextColor3:"Cor do texto" };
                return <PropertyRow key={name} label={labels[name]}>{renderPropertyEditor(name, selected.properties[name] ?? getRobloxPropertyDefault(property, selected.className), property, selected.properties[name] !== undefined)}</PropertyRow>;
              })}
              {selected.className === "Frame" && !selected.editorData?.vectorShape && <button type="button" className="roforge-image-import"
                disabled={!canConvertFrameToVector(selected)} title="Conversão disponível para Frames opacos sem aparência gráfica personalizada"
                onClick={() => {
                  const converted = frameToVector(selected);
                  const replace = (node: UiNode): UiNode => node.id === selected.id ? converted : {...node,children:node.children.map(replace)};
                  if (selectedPartId !== "main" && !findNode(document.root, selected.id)) {
                    updateSpatialNode(selectedPartId, converted); setVectorTool("edit"); return;
                  }
                  const next = {...document,root:replace(document.root)};
                  const validated = UiDocumentSchema.safeParse(next);
                  if (validated.success) { commit(validated.data); setVectorTool("edit"); }
                }}>Converter em vetor editável</button>}
              {selected.editorData?.vectorShape && <button type="button" className="roforge-image-import"
                onClick={() => setVectorTool("edit")}>Editar vértices e curvas</button>}
              <button type="button" className="roforge-image-import" onClick={() => setPropertyMode("roblox")}>Todas as propriedades Roblox</button>
            </section>}
            <section className="roforge-inspector-section">
              <div className="roforge-section-title">Identidade</div>
              <PropertyRow label="Nome"><input value={selected.name} onChange={(event) => renameSelected(event.target.value)} /></PropertyRow>
              <PropertyRow label="Classe"><span className="roforge-class-value">{selected.className}</span></PropertyRow>
              {selected.id !== document.root.id ? <PropertyRow label="Visível"><input type="checkbox" checked={getBoolean(selected.properties.Visible)} onChange={(event) => changeProperty("Visible", event.target.checked)} /></PropertyRow> : null}
            </section>

            {selected.properties.Position && selected.properties.Size ? (
              <section className="roforge-inspector-section">
                <div className="roforge-section-title">Responsividade</div>
                <PropertyRow label="Automática"><input type="checkbox" aria-label="Responsividade automática do componente"
                  checked={selected.editorData?.responsiveMode !== "fixed"} onChange={(event) => {
                    const rect = getNodeRect(document, selected);
                    const nextNode = setNodeResponsiveMode(selected, rect.parentDimensions, event.target.checked ? "auto" : "fixed");
                    if (selectedPartId !== "main" && !findNode(document.root, selected.id)) {
                      updateSpatialNode(selectedPartId, nextNode);
                    } else {
                      const update = (node: UiNode): UiNode => node.id === selected.id ? nextNode : { ...node, children: node.children.map(update) };
                      commit({ ...document, root: update(document.root) });
                    }
                  }} /></PropertyRow>
                <p className="roforge-inspector-description">Desative para manter este componente em pixels. Os filhos têm controle independente.</p>
              </section>
            ) : null}

            <GraphicEffectsStudio onDelete={deleteSelected} selected={selected} selectedIds={selectedIds} document={document} commit={commit} onSelect={(id) => { setSelectedId(id); setSelectedIds([id]); }} />

            <CompositionStudio key={selected.id} document={document} selected={selected} selectedIds={selectedIds}
              commit={commit} select={(id) => { setSelectedId(id); setSelectedIds([id]); openLayers(); }}
              createId={() => "composition-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2))}
              changeProperty={changeProperty} />

            {selected.properties.Position && selected.properties.Size && !selected.editorData?.vectorShape ? (
              <section className="roforge-inspector-section">
                <div className="roforge-section-title">Contorno gráfico · conversão automática</div>
                <p className="roforge-inspector-description">Sólido: UIStroke nativo. Tracejado e pontilhado: geometria responsiva criada em Luau, sem converter o botão em imagem.</p>
                {selected.children.some(child => child.className === "UIStroke" && child.name !== "__RoforgeGlowStroke" && child.properties.Enabled !== false) ?
                  <p className="roforge-inspector-description">Há um UIStroke manual neste elemento. Ele tem prioridade sobre o contorno gráfico até ser desativado.</p> : null}
                <PropertyRow label="Contorno"><input type="checkbox" checked={Boolean(selected.editorData?.graphicStroke?.width)}
                  onChange={(event) => changeGraphicStroke({ width: event.target.checked ? 2 : 0,
                    ...(event.target.checked ? { sizing: "scaled" as const, referenceSize: Math.max(1, Math.min(getNodeRect(document, selected).right - getNodeRect(document, selected).left, getNodeRect(document, selected).bottom - getNodeRect(document, selected).top)) } : {}) })} /></PropertyRow>
                {selected.editorData?.graphicStroke && selected.editorData.graphicStroke.width > 0 ? <>
                  <PropertyRow label="Estilo"><select aria-label="Estilo do contorno" value={selected.editorData.graphicStroke.style}
                    onChange={(event) => changeGraphicStroke({ style: event.target.value as StrokeStyle,
                      ...(event.target.value !== "solid" ? { gradient: undefined } : {}) })}>
                    <option value="solid">Sólido</option><option value="dashed">Tracejado</option><option value="dotted">Pontilhado</option>
                  </select></PropertyRow>
                  <PropertyRow label="Dimensionamento"><select aria-label="Dimensionamento do contorno"
                    value={selected.editorData.graphicStroke.sizing ?? "fixed"}
                    onChange={(event) => {
                      const rect = getNodeRect(document, selected);
                      changeGraphicStroke({ sizing: event.target.value as "scaled" | "fixed",
                        referenceSize: Math.max(1, Math.min(rect.right - rect.left, rect.bottom - rect.top)) });
                    }}><option value="scaled">Proporcional</option><option value="fixed">Pixels fixos</option></select></PropertyRow>
                  {selected.editorData.graphicStroke.style === "solid" ? <PropertyRow label="Preenchimento">
                    <select aria-label="Preenchimento do contorno" value={selected.editorData.graphicStroke.gradient ? "gradient" : "solid"}
                      onChange={(event) => changeGraphicStroke({ gradient: event.target.value === "gradient" ? {
                        angle: 0, stops: [{ at: 0, color: selected.editorData!.graphicStroke!.color, opacity: 1 },
                          { at: 1, color: "#ffffff", opacity: 1 }]
                      } : undefined })}><option value="solid">Cor sólida</option><option value="gradient">Gradiente</option></select>
                  </PropertyRow> : null}
                  {selected.editorData.graphicStroke.gradient ? <>
                    <PropertyRow label="Início"><input type="color" aria-label="Cor inicial do contorno"
                      value={selected.editorData.graphicStroke.gradient.stops[0].color}
                      onChange={(event) => { const g = selected.editorData!.graphicStroke!.gradient!;
                        changeGraphicStroke({ gradient: { ...g, stops: g.stops.map((stop, i) => i === 0 ? { ...stop, color: event.target.value } : stop) } }); }} /></PropertyRow>
                    <PropertyRow label="Fim"><input type="color" aria-label="Cor final do contorno"
                      value={selected.editorData.graphicStroke.gradient.stops.at(-1)!.color}
                      onChange={(event) => { const g = selected.editorData!.graphicStroke!.gradient!;
                        changeGraphicStroke({ gradient: { ...g, stops: g.stops.map((stop, i) => i === g.stops.length - 1 ? { ...stop, color: event.target.value } : stop) } }); }} /></PropertyRow>
                    <PropertyRow label="Opacidade final"><input type="range" min="0" max="1" step="0.01" aria-label="Opacidade final do contorno"
                      value={selected.editorData.graphicStroke.gradient.stops.at(-1)!.opacity}
                      onChange={(event) => { const g = selected.editorData!.graphicStroke!.gradient!;
                        changeGraphicStroke({ gradient: { ...g, stops: g.stops.map((stop, i) => i === g.stops.length - 1 ? { ...stop, opacity: Number(event.target.value) } : stop) } }); }} /></PropertyRow>
                    <PropertyRow label="Ângulo"><input type="number" min="-360" max="360" aria-label="Ângulo do contorno"
                      value={selected.editorData.graphicStroke.gradient.angle}
                      onChange={(event) => { const g = selected.editorData!.graphicStroke!.gradient!;
                        changeGraphicStroke({ gradient: { ...g, angle: Math.max(-360, Math.min(360, Number(event.target.value) || 0)) } }); }} /></PropertyRow>
                  </> : <PropertyRow label="Cor"><input aria-label="Cor do contorno gráfico" type="color" value={selected.editorData.graphicStroke.color}
                    onChange={(event) => changeGraphicStroke({ color: event.target.value })} /></PropertyRow>}
                  <PropertyRow label="Espessura"><input aria-label="Espessura do contorno gráfico" type="number" min="0.5" max="32" step="0.5" value={selected.editorData.graphicStroke.width}
                    onChange={(event) => changeGraphicStroke({ width: Math.min(32, Math.max(0.5, Number(event.target.value) || 0.5)) })} /></PropertyRow>
                  {selected.editorData.graphicStroke.style !== "solid" ? <>
                    <PropertyRow label="Comprimento"><input aria-label="Comprimento do traço" type="number" min="1" max="128" value={selected.editorData.graphicStroke.dash}
                      onChange={(event) => changeGraphicStroke({ dash: Math.min(128, Math.max(1, Number(event.target.value) || 1)) })} /></PropertyRow>
                    <PropertyRow label="Espaçamento"><input aria-label="Espaçamento dos traços" type="number" min="1" max="128" value={selected.editorData.graphicStroke.gap}
                      onChange={(event) => changeGraphicStroke({ gap: Math.min(128, Math.max(1, Number(event.target.value) || 1)) })} /></PropertyRow>
                  </> : null}
                </> : null}
              </section>
            ) : null}

            {selected.editorData?.vectorShape ? (
              <section className="roforge-inspector-section">
                <div className="roforge-section-title">Estilo vetorial</div>
                <PropertyRow label="Preenchimento">
                  <input type="color" aria-label="Preenchimento vetorial" value={selected.editorData.vectorShape.fill}
                    onChange={(event) => commit(updateNodeVectorShape(document, selected.id, { ...selected.editorData!.vectorShape!, fill: event.target.value }))} />
                </PropertyRow>
                <PropertyRow label="Contorno">
                  <input type="checkbox" checked={selected.editorData.vectorShape.strokeWidth > 0}
                    onChange={(event) => commit(updateNodeVectorShape(document, selected.id, {
                      ...selected.editorData!.vectorShape!,
                      stroke: event.target.checked ? (selected.editorData!.vectorShape!.strokeWidth > 0 ? selected.editorData!.vectorShape!.stroke : "#d8edc1") : selected.editorData!.vectorShape!.stroke,
                      strokeWidth: event.target.checked ? Math.max(2, selected.editorData!.vectorShape!.strokeWidth) : 0
                    }))} />
                </PropertyRow>
                {selected.editorData.vectorShape.strokeWidth > 0 ? (
                  <>
                    <PropertyRow label="Cor do contorno">
                      <input type="color" aria-label="Cor do contorno vetorial" value={selected.editorData.vectorShape.stroke}
                        onChange={(event) => commit(updateNodeVectorShape(document, selected.id, { ...selected.editorData!.vectorShape!, stroke: event.target.value }))} />
                    </PropertyRow>
                    <PropertyRow label="Espessura">
                      <input type="number" min="0.5" max="32" step="0.5" value={selected.editorData.vectorShape.strokeWidth}
                        onChange={(event) => commit(updateNodeVectorShape(document, selected.id, { ...selected.editorData!.vectorShape!, strokeWidth: Math.min(32, Math.max(0.5, Number(event.target.value))) }))} />
                    </PropertyRow>
                    <PropertyRow label="Estilo"><select aria-label="Estilo do contorno vetorial" value={selected.editorData.vectorShape.strokeStyle ?? "solid"}
                      onChange={(event) => commit(updateNodeVectorShape(document, selected.id, { ...selected.editorData!.vectorShape!, strokeStyle: event.target.value as StrokeStyle }))}>
                      <option value="solid">Sólido</option><option value="dashed">Tracejado</option><option value="dotted">Pontilhado</option>
                    </select></PropertyRow>
                    {selected.editorData.vectorShape.strokeStyle && selected.editorData.vectorShape.strokeStyle !== "solid" ? <>
                      <PropertyRow label="Comprimento"><input aria-label="Comprimento do traço vetorial" type="number" min="1" max="128"
                        value={selected.editorData.vectorShape.dashLength ?? 12}
                        onChange={(event) => commit(updateNodeVectorShape(document, selected.id, { ...selected.editorData!.vectorShape!, dashLength: Math.min(128, Math.max(1, Number(event.target.value) || 1)) }))} /></PropertyRow>
                      <PropertyRow label="Espaçamento"><input aria-label="Espaçamento do traço vetorial" type="number" min="1" max="128"
                        value={selected.editorData.vectorShape.dashGap ?? 6}
                        onChange={(event) => commit(updateNodeVectorShape(document, selected.id, { ...selected.editorData!.vectorShape!, dashGap: Math.min(128, Math.max(1, Number(event.target.value) || 1)) }))} /></PropertyRow>
                    </> : null}
                  </>
                ) : null}
                <PropertyRow label="Fechar forma">
                  <input type="checkbox" checked={selected.editorData.vectorShape.closed !== false}
                    onChange={(event) => commit(updateNodeVectorShape(document, selected.id, { ...selected.editorData!.vectorShape!, closed: event.target.checked }))} />
                </PropertyRow>
              </section>
            ) : null}

            {selected && ["ImageLabel", "ImageButton"].includes(selected.className) ? (
              <section className="roforge-inspector-section">
                <div className="roforge-section-title">Imagem</div>
                <PropertyRow label="Arquivo">
                  <button type="button" className="roforge-image-import" onClick={() => { setImageImportMode("selected"); imageInputRef.current?.click(); }}>
                    <ImageIcon size={13} /> {selected.editorData?.uploadedImage ? "Substituir imagem" : "Importar imagem"}
                  </button>
                </PropertyRow>
                {selected.editorData?.uploadedImage ? <p className="roforge-inspector-description">{selected.editorData.uploadedImage.fileName}</p> : null}
                {imageImportError ? <p className="roforge-image-error" role="alert">{imageImportError}</p> : null}
              </section>
            ) : null}

            {propertyMode === "roblox" && activeComponent ? (
              <section className="roforge-inspector-section">
                <div className="roforge-section-title">Propriedades</div>
                <p className="roforge-inspector-description">As propriedades seguem os tipos e enums do Roblox. Passe o cursor sobre o nome para ver o efeito. Os campos marcados Studio são exportados, mas não simulados no navegador.</p>
                {strokeHasCorner ? <p className="roforge-inspector-description">Este GuiObject possui UICorner: o Roblox arredonda as junções do UIStroke mesmo quando LineJoinMode está definido como Miter ou Bevel. Remova UICorner para ver as junções quadradas.</p> : null}
                {selected.className === "UICorner" ? <p className="roforge-inspector-description">CornerRadius define os quatro cantos ao mesmo tempo. Os raios individuais permitem ajustá-los separadamente; Miter/Bevel pertencem ao UIStroke, não ao UICorner.</p> : null}
                {getComponentProperties(activeComponent.className).map((property) => (
                  <PropertyRow key={property.name} label={property.name} description={property.description} preview={browserPreviewSupports(selected.className, property.name)}>
                    {renderPropertyEditor(property.name, selected.properties[property.name] ?? getRobloxPropertyDefault(property, selected.className), property, selected.properties[property.name] !== undefined)}
                  </PropertyRow>
                ))}
              </section>
            ) : null}
          </> : <div className="roforge-empty">Selecione uma instância para editar suas propriedades.</div>}
        </aside>
      </div>

      {exportOpen && <ExportDialog document={document} initialTarget={isSpatial ? "3d" : "2d"} onClose={() => setExportOpen(false)} />}
    </main>
  );
}
