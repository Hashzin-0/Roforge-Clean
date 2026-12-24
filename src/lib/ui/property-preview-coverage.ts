/**
 * Browser preview coverage is deliberately narrower than Roblox Studio's
 * property surface. Every property is still edited, validated and exported
 * with its native class and EnumItem; this describes observable browser effects.
 */
const guiAppearance = new Set([
  "AnchorPoint", "Position", "Size", "AutomaticSize", "Visible", "ZIndex",
  "BackgroundColor3", "BackgroundTransparency", "BorderColor3", "BorderMode",
  "BorderSizePixel", "ClipsDescendants", "Rotation"
]);
const textAppearance = new Set([
  "Text", "TextSize", "TextScaled", "TextWrapped", "TextColor3", "TextTransparency",
  "TextXAlignment", "TextYAlignment", "LineHeight", "TextDirection",
  "TextTruncate", "TextStrokeColor3", "TextStrokeTransparency"
]);
const imageAppearance = new Set(["Image", "ImageTransparency", "ScaleType", "ResampleMode", "TileSize"]);
const classAppearance = new Map<string, Set<string>>([
  ["UICorner", new Set(["CornerRadius", "TopLeftRadius", "TopRightRadius", "BottomRightRadius", "BottomLeftRadius"])],
  ["UIStroke", new Set(["ApplyStrokeMode", "BorderOffset", "BorderStrokePosition", "Color", "Enabled", "LineJoinMode", "StrokeSizingMode", "Thickness", "Transparency", "ZIndex"])],
  ["UIGradient", new Set(["Color", "Enabled", "Offset", "Rotation", "Scale", "TileMode", "Transparency", "Type"])],
  ["UIBlur", new Set(["Enabled", "Strength"])],
  ["UIShadow", new Set(["Color", "BlurRadius", "Offset", "Spread", "Inset", "Enabled", "Transparency"])],
  ["UIScale", new Set(["Scale"])],
  ["UIPadding", new Set(["PaddingTop", "PaddingRight", "PaddingBottom", "PaddingLeft"])],
  ["UISizeConstraint", new Set(["MinSize", "MaxSize"])],
  ["UIAspectRatioConstraint", new Set(["AspectRatio"])],
  ["UITextSizeConstraint", new Set(["MinTextSize", "MaxTextSize"])],
  ["UIListLayout", new Set(["FillDirection", "HorizontalAlignment", "VerticalAlignment", "HorizontalFlex", "VerticalFlex", "ItemLineAlignment", "Padding", "SortOrder", "Wraps"])],
  ["UIGridLayout", new Set(["CellPadding", "CellSize", "FillDirection", "FillDirectionMaxCells", "StartCorner", "SortOrder", "HorizontalAlignment", "VerticalAlignment"])],
  ["UIPageLayout", new Set(["FillDirection", "Circular", "SortOrder", "HorizontalAlignment", "VerticalAlignment"])],
  ["UIFlexItem", new Set(["FlexMode", "GrowRatio", "ShrinkRatio", "ItemLineAlignment"])],
  ["UITableLayout", new Set(["FillDirection", "SortOrder"])]
]);
const textClasses = new Set(["TextLabel", "TextButton", "TextBox"]);
const imageClasses = new Set(["ImageLabel", "ImageButton"]);
const guiClasses = new Set(["Frame", "TextLabel", "TextButton", "TextBox", "ImageLabel", "ImageButton", "ScrollingFrame", "CanvasGroup", "ViewportFrame", "VideoFrame"]);
export function browserPreviewSupports(className: string, propertyName: string): boolean {
  if (classAppearance.get(className)?.has(propertyName)) return true;
  if (!guiClasses.has(className)) return false;
  if (guiAppearance.has(propertyName)) return true;
  if (textClasses.has(className) && textAppearance.has(propertyName)) return true;
  if (imageClasses.has(className) && imageAppearance.has(propertyName)) return true;
  if (className === "CanvasGroup" && ["GroupColor3", "GroupTransparency"].includes(propertyName)) return true;
  if (className === "ScrollingFrame" && ["CanvasSize", "AutomaticCanvasSize", "CanvasPosition", "ScrollingDirection", "ScrollingEnabled", "ScrollBarImageColor3", "ScrollBarImageTransparency", "ScrollBarThickness"].includes(propertyName)) return true;
  return false;
}
