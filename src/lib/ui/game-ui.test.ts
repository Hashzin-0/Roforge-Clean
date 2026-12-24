import { describe, expect, it } from "vitest";
import { createDefaultDocument, createNodeForClass } from "./editor-document";
import { UiDocumentSchema } from "./schema";
import type { UiDocument, UiNode } from "./schema";
import { GAME_UI_PRESETS, insertGameUiPreset } from "./game-ui-presets";
import { applyUiInteractions, overlayUiInteractions, remapUiInteractions } from "./game-ui-interactions";
import { gameUiControllerSource } from "./game-ui-controller-source";
import { exportRbxmx } from "./rbxmx-export";

const freshId = () => {
  let index = 0;
  return () => "game-test-" + ++index;
};
const nodes = (node: UiNode): UiNode[] => [node, ...node.children.flatMap(nodes)];
const add = (preset: (typeof GAME_UI_PRESETS)[number]["id"]) => insertGameUiPreset(createDefaultDocument(), "screen-root", preset, freshId());

describe("Fase 4: Game UI Studio", () => {
  it.each(GAME_UI_PRESETS.map((preset) => [preset.id, preset.name] as const))("instancia %s (%s) como hierarquia editável validada", (id) => {
    const { document, rootId } = add(id);
    const result = UiDocumentSchema.safeParse(document);
    expect(result.success).toBe(true);
    expect(document.root.children).toHaveLength(1);
    expect(document.root.children[0].id).toBe(rootId);
    const flat = nodes(document.root);
    expect(new Set(flat.map((node) => node.id)).size).toBe(flat.length);
    expect(flat.length).toBeGreaterThan(7);
    expect(flat.some((node) => node.className === "TextButton")).toBe(true);
    expect(document.interactions?.length).toBeGreaterThan(0);
    for (const action of document.interactions ?? []) {
      expect(flat.find((node) => node.id === action.nodeId)?.className).toBe("TextButton");
      expect(flat.some((node) => node.id === action.targetId)).toBe(true);
    }
  });
  it("preserva a UI existente e instancia IDs únicos ao inserir mais modelos", () => {
    const base = createDefaultDocument();
    const first = insertGameUiPreset(base, "screen-root", "hud", freshId());
    const second = insertGameUiPreset(first.document, "screen-root", "inventory", freshId());
    expect(base.root.children).toHaveLength(0);
    expect(second.document.root.children).toHaveLength(2);
    const all = nodes(second.document.root);
    expect(new Set(all.map((node) => node.id)).size).toBe(all.length);
    expect(UiDocumentSchema.safeParse(second.document).success).toBe(true);
    expect(() => insertGameUiPreset(base, "missing", "inventory", freshId())).toThrow();
  });
  it("aplica alternância e ações de texto somente ao preview, sem mutar o documento", () => {
    const { document } = add("inventory");
    const list = nodes(document.root);
    const creatures = list.find((node) => node.name === "Página de criaturas")!;
    const source = list.find((node) => node.name === "Aba Criaturas")!;
    expect(creatures.properties.Visible).toBe(false);
    const after = applyUiInteractions(document, new Map(), source.id);
    const tree = overlayUiInteractions(document.root, after);
    expect(nodes(tree).find((node) => node.id === creatures.id)?.properties.Visible).toBe(true);
    expect(creatures.properties.Visible).toBe(false);
    expect(after.size).toBe(2);
    const rewards = add("rewards").document;
    const rewardButton = nodes(rewards.root).find((node) => node.name === "Prévia de resgate")!;
    const overlay = overlayUiInteractions(rewards.root, applyUiInteractions(rewards, new Map(), rewardButton.id));
    expect(nodes(overlay).find((node) => node.name === "Estado de prévia")?.properties.Text).toContain("Prévia");
    expect(nodes(rewards.root).find((node) => node.name === "Estado de prévia")?.properties.Text).toBe("Nenhuma recompensa foi concedida.");
  });
  it("remapeia ações entre cópias somente se origem e destino estão na subárvore", () => {
    const doc = add("stats").document;
    const root = doc.root.children[0];
    const newRoot: UiNode = JSON.parse(JSON.stringify(root));
    const changeIds = (node: UiNode): UiNode => ({ ...node, id: "copy-" + node.id, children: node.children.map(changeIds) });
    const copy = changeIds(newRoot);
    const remapped = remapUiInteractions([root], [copy], doc.interactions ?? []);
    expect(remapped).toHaveLength(1);
    expect(remapped[0].nodeId).toMatch(/^copy-/);
    expect(remapped[0].targetId).toMatch(/^copy-/);
    expect(remapUiInteractions([root], [copy], [{ ...doc.interactions![0], targetId: "external" }])).toHaveLength(0);
  });
  it("rejeita ações com origem, destino e conteúdo incompatíveis", () => {
    const doc: UiDocument = add("stats").document;
    const panel = doc.root.children[0];
    const button = nodes(panel).find((node) => node.className === "TextButton")!;
    const plainLabel = nodes(panel).find((node) => node.className === "TextLabel")!;
    expect(UiDocumentSchema.safeParse({ ...doc, interactions: [{ nodeId: panel.id, targetId: panel.id, kind: "hide" }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, interactions: [{ nodeId: button.id, targetId: "unknown", kind: "hide" }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, interactions: [{ nodeId: button.id, targetId: panel.id, kind: "setText", text: "p" }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, interactions: [{ nodeId: button.id, targetId: plainLabel.id, kind: "setText" }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, interactions: [{ nodeId: button.id, targetId: plainLabel.id, kind: "setText", text: "a".repeat(121) }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, interactions: [{ nodeId: button.id, targetId: panel.id, kind: "show", text: "unknown" }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, interactions: [{ nodeId: button.id, targetId: panel.id, kind: "runScript" }] }).success).toBe(false);
  });
  it.each(["static", "scripted"] as const)("inclui controlador real e configuração no RBXMX em modo %s", (mode) => {
    const doc = add("inventory").document;
    const output = exportRbxmx(doc, mode);
    expect(output.xml).toContain("GameUIController");
    expect(output.xml).toContain("GameUIConfig");
    expect(output.xml).toContain("kind = &quot;show&quot;");
    expect(output.files.some((file) => file.path.endsWith("/GameUIController") && file.className === "ModuleScript")).toBe(true);
    expect(output.files.some((file) => file.path.endsWith("/GameUIConfig") && file.className === "ModuleScript")).toBe(true);
    expect(output.files.find((file) => file.className === "LocalScript")?.source).toContain("require(package.Modules.GameUIController).bind");
    expect(output.files.find((file) => file.path === "InstallationManifest")?.content).toContain('"uiInteractions":4');
  });
  it("usa Activated multiplataforma, desconecta listeners e não cria mecanismos de gameplay", () => {
    expect(gameUiControllerSource).toContain("source.Activated:Connect");
    expect(gameUiControllerSource).toContain("gui.Destroying:Connect(cleanup)");
    expect(gameUiControllerSource).not.toContain("RemoteEvent");
    expect(gameUiControllerSource).not.toContain("DataStore");
    expect(gameUiControllerSource).not.toContain("MarketplaceService");
    expect(createNodeForClass("TextButton", "safe-button").className).toBe("TextButton");
  });
});
