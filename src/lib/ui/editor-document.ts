import { components, getComponentProperties } from "@/lib/registry/components";
import type { RobloxPropertyValue } from "./roblox-values";
import type { UiDocument, UiNode, UploadedImageAsset, VectorShape } from "./schema";

const color = (r: number, g: number, b: number): RobloxPropertyValue => ({ type: "Color3", r, g, b });
const vector2 = (x: number, y: number): RobloxPropertyValue => ({ type: "Vector2", x, y });
const udim = (scale: number, offset: number): RobloxPropertyValue => ({ type: "UDim", scale, offset });
const udim2 = (xScale: number, xOffset: number, yScale: number, yOffset: number): RobloxPropertyValue => ({
  type: "UDim2",
  x: { scale: xScale, offset: xOffset },
  y: { scale: yScale, offset: yOffset }
});
const enumItem = (enumType: string, value: string): RobloxPropertyValue => ({ type: "EnumItem", enumType, value });

const enumDefaults: Record<string, string> = {
  AutomaticSize: "None", BorderMode: "Outline", SizeConstraint: "RelativeXY",
  ButtonStyle: "Custom", Style: "Custom", Mode: "Shape", ResampleMode: "Default", Font: "Legacy", TextDirection: "Auto", TextTruncate: "None",
  TextXAlignment: "Center", TextYAlignment: "Center", ResamplerMode: "Default",
  ScaleType: "Stretch", FillDirection: "Vertical", HorizontalAlignment: "Center",
  SortOrder: "LayoutOrder", VerticalAlignment: "Top", StartCorner: "TopLeft",
  EasingDirection: "Out", EasingStyle: "Quad", ApplyShadowMode: "Shape",
  AspectType: "FitWithinMaxSize", DominantAxis: "Width",
  SafeAreaCompatibility: "FullscreenExtension", ScreenInsets: "CoreUISafeInsets",
  ZIndexBehavior: "Sibling", RollOffMode: "Inverse", ApplyStrokeMode: "Contextual",
  BorderStrokePosition: "Outer", LineJoinMode: "Round", StrokeSizingMode: "FixedSize",
  UIBlurStrength: "Heavy", UIFlexMode: "None", UIFlexAlignment: "None", ItemLineAlignment: "Automatic", TableMajorAxis: "RowMajor"
};

export function getRobloxPropertyDefault(
  property: { name: string; type: string; defaultValue?: string | number | boolean },
  className?: string
): RobloxPropertyValue {
  const { name, type, defaultValue } = property;
  const enumMatch = /^Enum\.([A-Za-z_][A-Za-z0-9_]*)$/.exec(type);
  if (enumMatch) {
    const value = typeof defaultValue === "string" ? defaultValue : enumDefaults[name] ?? "None";
    return enumItem(enumMatch[1], value);
  }
  if (defaultValue !== undefined) return defaultValue;
  if (type === "string") return "";
  if (type === "boolean") {
    const defaults: Record<string, boolean> = {
      Visible: true, Interactable: true, Active: false, ClipsDescendants: false,
      RichText: false, TextScaled: false, TextWrapped: false, AutoButtonColor: true,
      Modal: false, Selected: false, Enabled: true, ResetOnSpawn: true,
      IgnoreGuiInset: false, ClipToDeviceSafeArea: true, TextEditable: true,
      ClearTextOnFocus: true, MultiLine: false, ShowNativeInput: false,
      Looped: false, Playing: false, Wraps: false, ScrollingEnabled: true, FillEmptySpaceColumns: false,
      FillEmptySpaceRows: false, Selectable: false, GamepadInputEnabled: true,
      ScrollWheelInputEnabled: true, TouchInputEnabled: true, Animated: true,
      Circular: false, Inset: false, ShowBehindParent: true
    };
    return defaults[name] ?? false;
  }
  if (type === "number") {
    const defaults: Record<string, number> = {
      TextSize: 14, BorderSizePixel: 1, ZIndex: 1, TextStrokeTransparency: 1,
      MaxVisibleGraphemes: -1, LineHeight: 1, ScrollBarThickness: 12,
      Rotation: 0, LayoutOrder: 0, SelectionOrder: 0, FillDirectionMaxCells: 0,
      Thickness: 1, Transparency: 0, TweenTime: 1, Scale: 1,
      MinTextSize: 1, MaxTextSize: 100, AspectRatio: 1, DisplayOrder: 0,
      Volume: 1, TimePosition: 0, RollOffMaxDistance: 10000, RollOffMinDistance: 1,
      ImageTransparency: 0, GrowRatio: 0, ShrinkRatio: 1, SliceScale: 1
    };
    return defaults[name] ?? 0;
  }
  if (type === "Color3") {
    const white = { type: "Color3" as const, r: 1, g: 1, b: 1 };
    if (name === "BackgroundColor3") return color(0.16, 0.2, 0.16);
    if (name === "BorderColor3") return color(27 / 255, 42 / 255, 53 / 255);
    if (name === "TextColor3" || name === "ImageColor3" || name === "GroupColor3") return white;
    if (name === "Color" && className === "UIShadow") return color(0, 0, 0);
    return white;
  }
  if (type === "Rect") return { type: "Rect", min: { x: 0, y: 0 }, max: { x: 0, y: 0 } };
  if (type === "Vector2") {
    if (name === "AnchorPoint") return vector2(0.5, 0.5);
    if (name === "MaxSize") return vector2(10000, 10000);
    return vector2(0, 0);
  }
  if (type === "UDim") {
    if (className === "UICorner" && name.endsWith("Radius")) return udim(0, 8);
    if (name.endsWith("Radius")) return udim(0, 0);
    if (name === "Padding" || name.startsWith("Padding")) return udim(0, 8);
    return udim(0, 0);
  }
  if (type === "UDim2") {
    if (name === "Position") return udim2(0.5, 0, 0.5, 0);
    if (name === "Size") return className === "TextLabel" || className === "TextButton"
      ? udim2(0.2, 0, 0.08, 0) : udim2(0.25, 0, 0.25, 0);
    if (name === "TileSize") return udim2(1, 0, 1, 0);
    if (name === "CanvasSize") return udim2(0, 0, 0, 500);
    if (name === "CellPadding") return udim2(0, 8, 0, 8);
    if (name === "CellSize") return udim2(0, 100, 0, 100);
    return udim2(0, 0, 0, 0);
  }
  if (type === "NumberSequence") return {
    type: "NumberSequence",
    keypoints: [{ time: 0, value: 0, envelope: 0 }, { time: 1, value: 0, envelope: 0 }]
  };
  if (type === "ColorSequence") return {
    type: "ColorSequence",
    keypoints: [{ time: 0, color: { r: 1, g: 1, b: 1 } }, { time: 1, color: { r: 1, g: 1, b: 1 } }]
  };
  return "";
}

export function createDefaultDocument(): UiDocument {
  return {
    schemaVersion: "1.0",
    name: "Untitled UI",
    root: {
      id: "screen-root",
      className: "ScreenGui",
      name: "ScreenGui",
      properties: {
        Enabled: true, ResetOnSpawn: true, IgnoreGuiInset: false,
        ClipToDeviceSafeArea: true, DisplayOrder: 0,
        SafeAreaCompatibility: enumItem("SafeAreaCompatibility", "FullscreenExtension"),
        ScreenInsets: enumItem("ScreenInsets", "CoreUISafeInsets"),
        ZIndexBehavior: enumItem("ZIndexBehavior", "Sibling")
      },
      children: []
    }
  };
}

function isZeroDefault(value: RobloxPropertyValue): boolean {
  if (typeof value === "number") return value === 0;
  if (typeof value !== "object") return false;
  if (value.type === "UDim") return value.scale === 0 && value.offset === 0;
  if (value.type === "UDim2") return value.x.scale === 0 && value.x.offset === 0 && value.y.scale === 0 && value.y.offset === 0;
  if (value.type === "Vector2") return value.x === 0 && value.y === 0;
  return false;
}

export function createNodeForClass(className: string, id: string): UiNode {
  const component = components.find((item) => item.className === className);
  if (!component) throw new Error(`Classe Roblox não encontrada no catálogo: ${className}`);

  const properties: Record<string, RobloxPropertyValue> = {};
  for (const property of getComponentProperties(className)) {
    const value = getRobloxPropertyDefault(property, className);
    if (!isZeroDefault(value)) properties[property.name] = value;
  }

  const classProperties = getComponentProperties(className);
  const hasProperty = (name: string) => classProperties.some((property) => property.name === name);
  const isGuiObject = hasProperty("Position") && hasProperty("Size") && hasProperty("AnchorPoint");

  if (isGuiObject) {
    properties.Position = udim2(0.5, 0, 0.5, 0);
    properties.Size = hasProperty("Text")
      ? udim2(0.2, 0, 0.08, 0)
      : udim2(0.25, 0, 0.25, 0);
    properties.AnchorPoint = vector2(0.5, 0.5);
    if (hasProperty("BackgroundColor3")) properties.BackgroundColor3 = color(0.16, 0.2, 0.16);
    if (hasProperty("Visible")) properties.Visible = true;
  }

  if (className === "CanvasGroup") {
    properties.GroupColor3 = color(1, 1, 1);
    properties.ClipsDescendants = true;
  }
  if (hasProperty("Text")) {
    properties.Text = className;
    properties.TextColor3 = color(0.95, 0.96, 0.92);
    properties.TextSize = 14;
    properties.TextScaled = true;
    properties.TextWrapped = true;
  }
  if (hasProperty("AutoButtonColor")) properties.AutoButtonColor = true;
  if (hasProperty("Image")) {
    properties.Image = "";
    properties.ImageColor3 = color(1, 1, 1);
  }
  if (className === "ScrollingFrame") {
    properties.CanvasSize = udim2(0, 0, 0, 500);
    properties.ScrollBarThickness = 8;
  }
  if (className === "UIListLayout") {
    properties.FillDirection = enumItem("FillDirection", "Vertical");
    properties.HorizontalAlignment = enumItem("HorizontalAlignment", "Center");
    properties.SortOrder = enumItem("SortOrder", "LayoutOrder");
    properties.VerticalAlignment = enumItem("VerticalAlignment", "Top");
    properties.Padding = udim(0, 8);
  }
  if (className === "UIGridLayout") {
    properties.FillDirection = enumItem("FillDirection", "Horizontal");
    properties.HorizontalAlignment = enumItem("HorizontalAlignment", "Center");
    properties.SortOrder = enumItem("SortOrder", "LayoutOrder");
    properties.VerticalAlignment = enumItem("VerticalAlignment", "Center");
    properties.CellPadding = udim2(0, 8, 0, 8);
    properties.CellSize = udim2(0, 100, 0, 100);
    properties.StartCorner = enumItem("StartCorner", "TopLeft");
  }
  if (className === "UIPageLayout") {
    properties.FillDirection = enumItem("FillDirection", "Horizontal");
    properties.HorizontalAlignment = enumItem("HorizontalAlignment", "Center");
    properties.SortOrder = enumItem("SortOrder", "LayoutOrder");
    properties.VerticalAlignment = enumItem("VerticalAlignment", "Center");
    properties.Animated = true;
    properties.Circular = false;
    properties.EasingDirection = enumItem("EasingDirection", "Out");
    properties.EasingStyle = enumItem("EasingStyle", "Back");
    properties.GamepadInputEnabled = true;
    properties.ScrollWheelInputEnabled = true;
    properties.TouchInputEnabled = true;
    properties.TweenTime = 1;
  }
  if (className === "TextBox") {
    properties.Text = "";
    properties.ClearTextOnFocus = true;
    properties.TextEditable = true;
    properties.MultiLine = false;
    properties.PlaceholderText = "";
    properties.PlaceholderColor3 = color(0.65, 0.65, 0.65);
  }
  if (className === "ViewportFrame") {
    properties.Ambient = color(0.78, 0.78, 0.78);
    properties.ImageColor3 = color(1, 1, 1);
    properties.LightColor = color(0.55, 0.55, 0.55);
  }
  if (className === "VideoFrame") {
    properties.Looped = false;
    properties.Playing = false;
    properties.RollOffMaxDistance = 10000;
    properties.RollOffMinDistance = 1;
    properties.RollOffMode = enumItem("RollOffMode", "Inverse");
    properties.Video = "";
    properties.Volume = 1;
  }
  if (className === "UIFlexItem") {
    properties.FlexMode = enumItem("UIFlexMode", "None");
    properties.ItemLineAlignment = enumItem("ItemLineAlignment", "Automatic");
    properties.ShrinkRatio = 1;
  }
  if (className === "UITableLayout") {
    properties.FillEmptySpaceColumns = false;
    properties.FillEmptySpaceRows = false;
    properties.MajorAxis = enumItem("TableMajorAxis", "RowMajor");
  }
  if (className === "UIShadow") {
    properties.BlurRadius = udim(0, 12);
    properties.Color = color(0, 0, 0);
    properties.Enabled = true;
    properties.Inset = false;
    properties.Mode = enumItem("ApplyShadowMode", "Shape");
    properties.Offset = udim2(0, 0, 0, 6);
    properties.ShowBehindParent = true;
    properties.Transparency = 0.35;
    properties.ZIndex = -1;
  }
  if (className === "UIGradient") {
    properties.Color = { type: "ColorSequence", keypoints: [
      { time: 0, color: { r: 0.35, g: 0.5, b: 0.28 } },
      { time: 1, color: { r: 0.75, g: 0.88, b: 0.58 } }
    ] };
    properties.Enabled = true;
    properties.Transparency = { type: "NumberSequence", keypoints: [
      { time: 0, value: 0, envelope: 0 }, { time: 1, value: 0, envelope: 0 }
    ] };
  }
  if (className === "UIPadding") {
    properties.PaddingTop = udim(0, 8);
    properties.PaddingRight = udim(0, 8);
    properties.PaddingBottom = udim(0, 8);
    properties.PaddingLeft = udim(0, 8);
  }
  if (className === "UIAspectRatioConstraint") {
    properties.AspectRatio = 1;
    properties.AspectType = enumItem("AspectType", "FitWithinMaxSize");
    properties.DominantAxis = enumItem("DominantAxis", "Width");
  }
  if (className === "UISizeConstraint") {
    properties.MaxSize = vector2(10000, 10000);
  }
  if (className === "UITextSizeConstraint") {
    properties.MinTextSize = 1;
    properties.MaxTextSize = 100;
  }
  if (className === "UIScale") properties.Scale = 1;
  if (className === "UIStroke") {
    properties.Color = color(0.5, 0.75, 0.42);
    properties.Thickness = 1;
  }

  return { id, className, name: className, properties, children: [] };
}

export function cloneNodeWithFreshIds(node: UiNode, createId: () => string): UiNode {
  return {
    ...node,
    id: createId(),
    properties: { ...node.properties },
    children: node.children.map((child) => cloneNodeWithFreshIds(child, createId))
  };
}

export function addSibling(document: UiDocument, referenceId: string, sibling: UiNode): UiDocument {
  const parentId = findParentId(document.root, referenceId);
  return parentId ? addChild(document, parentId, sibling) : document;
}

export function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return undefined;
}

export function findParentId(node: UiNode, childId: string): string | undefined {
  for (const child of node.children) {
    if (child.id === childId) return node.id;
    const found = findParentId(child, childId);
    if (found) return found;
  }
  return undefined;
}

export function updateNode(
  document: UiDocument,
  nodeId: string,
  update: (node: UiNode) => UiNode
): UiDocument {
  const visit = (node: UiNode): UiNode => ({
    ...(node.id === nodeId ? update(node) : node),
    children: node.children.map(visit)
  });
  return { ...document, root: visit(document.root) };
}

export function updateNodeVectorShape(document: UiDocument, nodeId: string, vectorShape: VectorShape): UiDocument {
  return updateNode(document, nodeId, (node) => ({
    ...node,
    editorData: { ...node.editorData, vectorShape }
  }));
}

export function removeNode(document: UiDocument, nodeId: string): UiDocument {
  if (document.root.id === nodeId) return document;
  const visit = (node: UiNode): UiNode => ({
    ...node,
    children: node.children.filter((child) => child.id !== nodeId).map(visit)
  });
  return { ...document, root: visit(document.root) };
}

export function addChild(document: UiDocument, parentId: string, child: UiNode): UiDocument {
  const visit = (node: UiNode): UiNode => ({
    ...node,
    children: node.id === parentId ? [...node.children, child] : node.children.map(visit)
  });
  return { ...document, root: visit(document.root) };
}

export function removeNodeProperty(document: UiDocument, nodeId: string, propertyName: string): UiDocument {
  const visit = (node: UiNode): UiNode => {
    if (node.id !== nodeId) return { ...node, children: node.children.map(visit) };
    const properties = { ...node.properties };
    delete properties[propertyName];
    if (node.className === "UICorner" && propertyName === "CornerRadius") {
      for (const name of ["TopLeftRadius", "TopRightRadius", "BottomRightRadius", "BottomLeftRadius"]) delete properties[name];
    }
    if (node.className === "UICorner" && propertyName.endsWith("Radius")) delete properties.CornerRadius;
    return { ...node, properties };
  };
  return { ...document, root: visit(document.root) };
}

export function updateNodeUploadedImage(document: UiDocument, nodeId: string, asset?: UploadedImageAsset): UiDocument {
  const visit = (node: UiNode): UiNode => {
    if (node.id !== nodeId) return { ...node, children: node.children.map(visit) };
    const editorData = { ...node.editorData };
    if (asset) editorData.uploadedImage = asset;
    else delete editorData.uploadedImage;
    return { ...node, editorData: Object.keys(editorData).length ? editorData : undefined };
  };
  return { ...document, root: visit(document.root) };
}

export function updateNodeProperty(
  document: UiDocument,
  nodeId: string,
  propertyName: string,
  value: RobloxPropertyValue
): UiDocument {
  const visit = (node: UiNode): UiNode => ({
    ...node,
    properties: node.id === nodeId
      ? {
          ...node.properties,
          [propertyName]: value,
          ...(node.className === "UICorner" && propertyName === "CornerRadius" ? {
            TopLeftRadius: value, TopRightRadius: value, BottomRightRadius: value, BottomLeftRadius: value
          } : {}),
          ...(node.className === "UICorner" && propertyName === "TopLeftRadius" ? { CornerRadius: value } : {})
        }
      : node.properties,
    children: node.children.map(visit)
  });
  return { ...document, root: visit(document.root) };
}

export function renameNode(document: UiDocument, nodeId: string, name: string): UiDocument {
  const visit = (node: UiNode): UiNode => ({
    ...node,
    name: node.id === nodeId ? name : node.name,
    children: node.children.map(visit)
  });
  return { ...document, root: visit(document.root) };
}

export function reorderNode(
  document: UiDocument,
  nodeId: string,
  targetParentId: string,
  targetIndex: number
): UiDocument {
  if (nodeId === document.root.id || nodeId === targetParentId) return document;
  const moving = findNode(document.root, nodeId);
  const target = findNode(document.root, targetParentId);
  if (!moving || !target) return document;
  const contains = (node: UiNode, id: string): boolean =>
    node.id === id || node.children.some((child) => contains(child, id));
  if (contains(moving, targetParentId)) return document;

  const withoutMoving = removeNode(document, nodeId);
  const sourceParentId = findParentId(document.root, nodeId);
  const sourceSiblings = sourceParentId ? findNode(document.root, sourceParentId)?.children ?? [] : [];
  const sourceIndex = sourceSiblings.findIndex((child) => child.id === nodeId);
  const adjustedIndex = sourceParentId === targetParentId && sourceIndex >= 0 && sourceIndex < targetIndex ? targetIndex - 1 : targetIndex;
  const boundedIndex = Math.max(0, Math.min(adjustedIndex, target.children.length));
  const insert = (node: UiNode): UiNode => node.id === targetParentId
    ? { ...node, children: [...node.children.slice(0, boundedIndex), moving, ...node.children.slice(boundedIndex)] }
    : { ...node, children: node.children.map(insert) };
  return { ...withoutMoving, root: insert(withoutMoving.root) };
}
