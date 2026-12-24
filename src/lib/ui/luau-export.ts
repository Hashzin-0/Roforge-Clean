import { normalizeResponsiveDocument } from "./responsive-engine";
import type { UiDocument, UiNode } from "./schema";
import type { RobloxPropertyValue } from "./roblox-values";
import { studioProperties } from "./roblox-appearance";
import { nativeGraphicStroke } from "./graphic-strokes";
import { nativeGraphicDecorations, bakedGraphicDecoration, bakedGraphicTextOverlay } from "./graphic-appearance-compiler";

const reservedWords = new Set([
  "and", "break", "do", "else", "elseif", "end", "false", "for", "function",
  "if", "in", "local", "nil", "not", "or", "repeat", "return", "then",
  "true", "until", "while"
]);

function escapeLuau(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r");
}

export function serializeValue(value: RobloxPropertyValue): string {
  if (typeof value === "string") return `"${escapeLuau(value)}"`;
  if (typeof value === "number" || typeof value === "boolean") return String(value);

  switch (value.type) {
    case "UDim":
      return `UDim.new(${value.scale}, ${value.offset})`;
    case "UDim2":
      return `UDim2.new(${value.x.scale}, ${value.x.offset}, ${value.y.scale}, ${value.y.offset})`;
    case "Vector2":
      return `Vector2.new(${value.x}, ${value.y})`;
    case "Rect":
      return `Rect.new(${value.min.x}, ${value.min.y}, ${value.max.x}, ${value.max.y})`;
    case "Color3":
      return `Color3.new(${value.r}, ${value.g}, ${value.b})`;
    case "EnumItem":
      return `Enum.${value.enumType}.${value.value}`;
    case "NumberSequence":
      return `NumberSequence.new({ ${value.keypoints.map((point) =>
        `NumberSequenceKeypoint.new(${point.time}, ${point.value}, ${point.envelope})`
      ).join(", ")} })`;
    case "ColorSequence":
      return `ColorSequence.new({ ${value.keypoints.map((point) =>
        `ColorSequenceKeypoint.new(${point.time}, Color3.new(${point.color.r}, ${point.color.g}, ${point.color.b}))`
      ).join(", ")} })`;
  }
}

function createVariableMap(root: UiNode): Map<string, string> {
  const variables = new Map<string, string>();
  const used = new Set<string>();

  const visit = (node: UiNode) => {
    let base = node.id.replace(/[^a-zA-Z0-9_]/g, "_");
    if (!/^[A-Za-z_]/.test(base) || reservedWords.has(base)) base = `_${base}`;
    let candidate = base;
    let suffix = 2;
    while (used.has(candidate)) {
      candidate = `${base}_${suffix}`;
      suffix += 1;
    }
    used.add(candidate);
    variables.set(node.id, candidate);
    node.children.forEach(visit);
  };

  visit(root);
  return variables;
}

function safeAssetName(value: string): string {
  return value.normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "shape";
}

function serializeNode(node: UiNode, variables: Map<string, string>, parent?: string): string[] {
  const variable = variables.get(node.id)!;
  const assetStem = `${safeAssetName(node.name)}-${safeAssetName(node.id)}`;
  const uploadedImage = node.editorData?.uploadedImage;
  const extension = uploadedImage?.mimeType === "image/jpeg" ? "jpg" : "png";
  const assetName = node.editorData?.vectorShape ? `${assetStem}.png` : uploadedImage ? `${assetStem}.${extension}` : undefined;
  const lines = [
    ...(assetName ? [
      `-- Import assets/${assetName} in Roblox Studio; then assign ${variable}.Image = "rbxassetid://<generated asset id>".`
    ] : []),
    `local ${variable} = Instance.new("${escapeLuau(node.className)}")`,
    `${variable}.Name = "${escapeLuau(node.name)}"`,
    `${variable}:SetAttribute("RoforgeNodeId", "${escapeLuau(node.id)}")`
  ];

  for (const [key, value] of Object.entries(studioProperties(node))) {
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(key) || key === "Parent" || key === "Name") continue;
    if (uploadedImage && key === "Image") continue;
    lines.push(`${variable}.${key} = ${serializeValue(value)}`);
  }

  if (parent) lines.push(`${variable}.Parent = ${parent}`);
  const children = node.editorData?.vectorShape
    ? node.children.filter((child) => child.className !== "UICorner" && child.className !== "UIShadow")
    : node.children;
  if (node.editorData?.vectorShape && node.children.some((child) => child.className === "UICorner" || child.className === "UIShadow")) {
    lines.push(`-- UICorner/UIShadow baked into ${assetName}; do not attach them to the rectangular ImageLabel container.`);
  }
  for (const child of children) {
    lines.push(...serializeNode(child, variables, variable));
  }
  const effectImage = bakedGraphicDecoration(node);
  if (effectImage) {
    const imageVar = variable + "_graphicImage";
    lines.push(`-- Publish the associated -effect.png asset in Roblox Studio, then set ${imageVar}.Image.`,
      `local ${imageVar} = Instance.new("ImageLabel")`,
      `${imageVar}.Name = "${effectImage.name}"`);
    for (const [key, value] of Object.entries(effectImage.properties)) {
      lines.push(`${imageVar}.${key} = ${serializeValue(value as RobloxPropertyValue)}`);
    }
    lines.push(`${imageVar}.Parent = ${variable}`);
  }
  const textOverlay = bakedGraphicTextOverlay(node);
  if (textOverlay) {
    const textVar = variable + "_graphicText";
    lines.push(`local ${textVar} = Instance.new("TextLabel")`,
      `${textVar}.Name = "${textOverlay.name}"`);
    for (const [key, value] of Object.entries(textOverlay.properties)) {
      lines.push(`${textVar}.${key} = ${serializeValue(value as RobloxPropertyValue)}`);
    }
    lines.push(`${textVar}.Parent = ${variable}`);
    for (const property of ["Text", "TextColor3", "TextSize", "TextScaled", "TextWrapped", "RichText",
      "TextXAlignment", "TextYAlignment", "TextStrokeColor3"]) {
      lines.push(`${variable}:GetPropertyChangedSignal("${property}"):Connect(function() if ${textVar}.Parent then ${textVar}.${property} = ${variable}.${property} end end)`);
    }
  }
  for (const decoration of nativeGraphicDecorations(node)) {
    const childVariable = variable + "_graphicGradient";
    lines.push(`local ${childVariable} = Instance.new("${decoration.className}")`,
      `${childVariable}.Name = "${decoration.name}"`);
    for (const [key, value] of Object.entries(decoration.properties)) {
      lines.push(`${childVariable}.${key} = ${serializeValue(value as RobloxPropertyValue)}`);
    }
    lines.push(`${childVariable}.Parent = ${variable}`);
  }
  const stroke = nativeGraphicStroke(node);
  if (stroke) {
    const strokeVar = variable + "_graphicStroke";
    lines.push(`local ${strokeVar} = Instance.new("UIStroke")`, `${strokeVar}.Name = "__RoforgeGraphicStroke"`);
    for (const [key, value] of Object.entries(stroke.properties)) {
      lines.push(`${strokeVar}.${key} = ${serializeValue(value as RobloxPropertyValue)}`);
    }
    for (const child of stroke.children) {
      const childVar = variable + "_strokeGradient";
      lines.push(`local ${childVar} = Instance.new("UIGradient")`, `${childVar}.Name = "__RoforgeStrokeGradient"`);
      for (const [key, value] of Object.entries(child.properties)) {
        lines.push(`${childVar}.${key} = ${serializeValue(value as RobloxPropertyValue)}`);
      }
      lines.push(`${childVar}.Parent = ${strokeVar}`);
    }
    lines.push(`${strokeVar}.Parent = ${variable}`);
  }
  return lines;
}

export function exportLuau(document: UiDocument): string {
  document = normalizeResponsiveDocument(document);
  const variables = createVariableMap(document.root);
  return [
    "-- Generated by Roforge. Review class support and property compatibility in Roblox Studio before publishing.",
    ...serializeNode(document.root, variables),
    "",
    `return ${variables.get(document.root.id)}`
  ].join("\n");
}
