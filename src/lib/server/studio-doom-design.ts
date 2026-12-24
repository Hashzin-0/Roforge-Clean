import { readDoomNote } from "./obsidian-doom";
import { createDefaultDocument } from "@/lib/ui/editor-document";
import { DEFAULT_SPATIAL3D } from "@/lib/ui/editor3d";
import { UiDocumentSchema, type UiNode } from "@/lib/ui/schema";
import type { RobloxPropertyValue } from "@/lib/ui/roblox-values";

// Curated reference only. Never interpret Markdown or run code from the vault.
export const DOOM_UI_REFERENCE = "01 UI e Interfaces/Dark Minimal FPS UI Style Recipe.md";
const dim = (x: number, y: number): RobloxPropertyValue => ({
  type: "UDim2", x: { scale: 0, offset: x }, y: { scale: 0, offset: y },
});
function color(hex: string): RobloxPropertyValue {
  return { type: "Color3", r: parseInt(hex.slice(1, 3), 16) / 255,
    g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 };
}
export async function createDoomStudioDesign(dimension: "2d" | "3d") {
  const { content: source } = await readDoomNote(DOOM_UI_REFERENCE);
  function token(name: string) {
    const match = source.match(new RegExp("^" + name + ":\\s*(#[0-9a-fA-F]{6})", "m"));
    if (!match) throw new Error("DOOM_RECIPE_TOKEN_MISSING");
    return match[1];
  }
  const palette = { canvas: token("Canvas"), panel: token("Panel"), raised: token("Raised"),
    text: token("Primary text"), muted: token("Muted text"), accent: token("Accent"), danger: token("Danger") };
  const frame = (id: string, x: number, y: number, w: number, h: number, fill: string, children: UiNode[] = []): UiNode => ({
    id, name: id, className: "Frame", properties: { Position: dim(x, y), Size: dim(w, h),
      BackgroundColor3: color(fill), BorderSizePixel: 0 }, children,
  });
  // Positions and sizes are pixel based; the first tuple is a position.
  const box = (id: string, x: number, y: number, w: number, h: number, fill: string, children: UiNode[] = []): UiNode => {
    const node = frame(id, x, y, w, h, fill, children);
    node.properties.Position = dim(x, y);
    return node;
  };
  const label = (id: string, text: string, x: number, y: number, w: number, h: number, size: number, ink: string): UiNode => ({
    id, name: id, className: "TextLabel", properties: { Position: dim(x, y), Size: dim(w, h),
      BackgroundTransparency: 1, Text: text, TextSize: size, TextColor3: color(ink),
      Font: { type: "EnumItem", enumType: "Font", value: "GothamMedium" },
      TextXAlignment: { type: "EnumItem", enumType: "TextXAlignment", value: "Left" } }, children: [],
  });
  const stroke = (id: string, ink: string): UiNode => ({ id, name: id, className: "UIStroke",
    properties: { Color: color(ink), Thickness: 1, Transparency: 0.25 }, children: [] });
  const rows = ["Reconhecimento", "Suporte", "Operações"].map((name, index) => box("row" + index, 18, 112 + index * 65, 280, 54,
    index === 0 ? palette.raised : palette.panel, [box("marker" + index, 0, 0, 4, 54, index === 0 ? palette.accent : palette.raised),
      label("index" + index, "0" + (index + 1), 12, 9, 34, 34, 13, palette.accent),
      label("role" + index, name, 50, 9, 215, 34, 17, palette.text)]));
  const panel = box("operations", 0, 0, 720, 420, palette.canvas, [
    stroke("outerStroke", palette.raised), box("topLine", 0, 0, 720, 3, palette.accent),
    label("eyebrow", "SISTEMA  /  COMANDO TÁTICO", 20, 12, 450, 22, 12, palette.accent),
    label("title", "Seleção de operação", 20, 36, 480, 42, 28, palette.text),
    label("status", "●  DISPONÍVEL", 568, 20, 140, 24, 12, palette.accent),
    box("divider", 18, 91, 684, 1, palette.raised), ...rows,
    box("preview", 316, 108, 386, 233, palette.panel, [stroke("previewStroke", palette.raised),
      label("previewTitle", "01 / RECONHECIMENTO", 18, 14, 350, 28, 16, palette.text),
      label("previewSub", "Prévia de prontidão operacional", 18, 47, 350, 24, 13, palette.muted),
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => box("meter" + i, 18 + i * 29, 100, 22, 48,
        i < 9 ? palette.accent : palette.raised)),
      label("meterText", "ENERGIA  /  75%", 18, 160, 300, 28, 14, palette.muted)]),
    box("footer", 18, 360, 684, 42, palette.panel, [label("hint", "ROFORGE  /  PRÉVIA DO VAULT DOOM", 12, 4, 440, 34, 12, palette.muted),
      box("action", 500, 4, 176, 34, palette.accent, [label("actionText", "CONFIRMAR", 12, 0, 156, 34, 14, palette.canvas)])]),
  ]);
  const document = createDefaultDocument();
  document.name = "Doom · Seleção de operação " + dimension.toUpperCase();
  panel.properties.Position = { type: "UDim2", x: { scale: 0.5, offset: -360 }, y: { scale: 0.5, offset: -210 } };
  document.root.children = [panel];
  if (dimension === "3d") {
    document.spatial3d = { ...DEFAULT_SPATIAL3D, partName: "DoomOperations", size: { x: 10, y: 5.5, z: 0.4 } };
    document.spatialTarget = "world";
  }
  return { document: UiDocumentSchema.parse(document), reference: { vault: "doom", path: DOOM_UI_REFERENCE, source: "obsidian-mcp" } };
}
