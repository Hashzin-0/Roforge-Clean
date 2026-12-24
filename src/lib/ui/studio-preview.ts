import { createDefaultDocument, createNodeForClass } from "./editor-document";
import { applyGraphyMaterial } from "./graphy-text-material";
import type { UiDocument, UiNode } from "./schema";

const color = (hex: string) => ({ type: "Color3" as const,
  r: parseInt(hex.slice(1, 3), 16) / 255,
  g: parseInt(hex.slice(3, 5), 16) / 255,
  b: parseInt(hex.slice(5, 7), 16) / 255
});
const rect = (x: number, y: number, w: number, h: number) => ({
  AnchorPoint: { type: "Vector2" as const, x: 0, y: 0 },
  Position: { type: "UDim2" as const, x: { scale: 0, offset: x }, y: { scale: 0, offset: y } },
  Size: { type: "UDim2" as const, x: { scale: 0, offset: w }, y: { scale: 0, offset: h } }
});

/** Editable example for the preview route. All shapes are native Roblox instances. */
export function createStudioPreview(): UiDocument {
  const doc = createDefaultDocument();
  const frame = (id: string, x: number, y: number, w: number, h: number, fill: string): UiNode => {
    const node = createNodeForClass("Frame", id);
    return { ...node, name: id, properties: { ...node.properties, ...rect(x,y,w,h),
      BackgroundColor3: color(fill), BackgroundTransparency: 0, BorderSizePixel: 0 } };
  };
  const text = (id: string, value: string, x: number, y: number, w: number, h: number, size: number, fill: string): UiNode => {
    const node = createNodeForClass("TextLabel", id);
    return { ...node, name: id, properties: { ...node.properties, ...rect(x,y,w,h),
      BackgroundTransparency: 1, Text: value, TextSize: size, TextColor3: color(fill),
      TextScaled: false, TextWrapped: false } };
  };
  const base = frame("Scene", 0, 0, 960, 540, "#171310");
  const panel = frame("MissionPanel", 84, 68, 792, 404, "#29211b");
  const title=text("Title", "Estação Ígnea", 34, 76, 480, 72, 46, "#f1e9de");
  title.properties.Font={type:"EnumItem",enumType:"Font",value:"GothamBlack"};
  panel.children = [
    frame("Accent", 0, 0, 792, 4, "#ff6a1f"),
    text("Category", "ROFORGE  /  EXPEDIÇÃO", 34, 28, 290, 26, 15, "#ffc15a"),
    applyGraphyMaterial(title,"gold"),
    text("Description", "Explore a estação e recupere o núcleo.", 34, 158, 490, 32, 20, "#c8b9aa"),
    frame("ProgressTrack", 34, 225, 510, 8, "#49372a"),
    frame("Progress", 34, 225, 336, 8, "#ff6a1f"),
    text("ProgressLabel", "PROGRESSO  ·  66%", 34, 246, 270, 25, 14, "#ffc15a"),
    { ...frame("Action", 34, 310, 232, 58, "#ff6a1f"),
      children: [text("ActionLabel", "Continuar  →", 0, 0, 232, 58, 20, "#171310")] }
  ];
  base.children = [panel];
  return { ...doc, name: "Expedição · Preview", root: { ...doc.root, children: [base] } };
}
