import { describe, expect, it } from "vitest";
import { createDefaultDocument } from "./editor-document";
import { GAME_UI_PRESETS, insertGameUiPreset } from "./game-ui-presets";
import { applyUiInteractions, overlayUiInteractions } from "./game-ui-interactions";
import { UiDocumentSchema, type UiNode } from "./schema";
import { exportRbxmx } from "./rbxmx-export";

function all(node: UiNode): UiNode[] {
  return [node, ...node.children.flatMap(all)];
}

function create(preset: "rebirth" | "notifications" | "loading") {
  let seq = 0;
  return insertGameUiPreset(createDefaultDocument(), "screen-root", preset, () => "new-" + ++seq).document;
}

function named(document: ReturnType<typeof create>, name: string): UiNode {
  const result = all(document.root).find((node) => node.name === name);
  if (!result) throw new Error("Nó não encontrado: " + name);
  return result;
}

describe("Game UI: Rebirth, Notifications e Loading", () => {
  it("registra os três modelos no catálogo, sem duplicar IDs", () => {
    expect(GAME_UI_PRESETS.map((item) => item.id)).toEqual(expect.arrayContaining(["rebirth", "notifications", "loading"]));
    for (const preset of ["rebirth", "notifications", "loading"] as const) {
      const document = create(preset);
      const flat = all(document.root);
      expect(new Set(flat.map((node) => node.id)).size).toBe(flat.length);
      expect(UiDocumentSchema.safeParse(document).success).toBe(true);
      expect(flat.some((node) => node.className === "TextButton")).toBe(true);
    }
  });

  it("Rebirth exige confirmação em duas etapas e preserva os atributos reais", () => {
    const document = create("rebirth");
    const open = named(document, "Abrir confirmação");
    const dialog = named(document, "Diálogo de confirmação");
    const accept = named(document, "Confirmar demonstração");
    const status = named(document, "Resultado local");
    expect(dialog.properties.Visible).toBe(false);
    const first = applyUiInteractions(document, new Map(), open.id);
    expect(all(overlayUiInteractions(document.root, first)).find((node) => node.id === dialog.id)?.properties.Visible).toBe(true);
    const second = applyUiInteractions(document, first, accept.id);
    const preview = all(overlayUiInteractions(document.root, second));
    expect(preview.find((node) => node.id === dialog.id)?.properties.Visible).toBe(false);
    expect(preview.find((node) => node.id === status.id)?.properties.Text).toContain("Sem alteração");
    expect(named(document, "Resultado local").properties.Text).toBe("Nenhum renascimento executado.");
    expect(document.interactions?.some((action) => action.nodeId === accept.id && action.kind === "setText")).toBe(true);
  });

  it("Notification System alterna severidades, fecha a notificação e permite reset", () => {
    const document = create("notifications");
    const success = named(document, "SUCESSO");
    const warning = named(document, "AVISO");
    const error = named(document, "ERRO");
    const showWarning = named(document, "Exibir aviso");
    const dismissWarning = named(document, "Fechar notificação");
    expect(success.properties.Visible).toBe(true);
    expect(warning.properties.Visible).toBe(false);
    expect(error.properties.Visible).toBe(false);
    const preview = applyUiInteractions(document, new Map(), showWarning.id);
    const updated = all(overlayUiInteractions(document.root, preview));
    expect(updated.find((node) => node.id === warning.id)?.properties.Visible).toBe(true);
    expect(updated.find((node) => node.id === success.id)?.properties.Visible).toBe(false);
    expect(updated.find((node) => node.id === error.id)?.properties.Visible).toBe(false);
    const specificClose = all(document.root).find((node) =>
      node.name === dismissWarning.name && document.interactions?.some((action) =>
        action.nodeId === node.id && action.targetId === warning.id && action.kind === "hide"))!;
    const dismissed = applyUiInteractions(document, preview, specificClose.id);
    expect(all(overlayUiInteractions(document.root, dismissed)).find((node) => node.id === warning.id)?.properties.Visible).toBe(false);
    expect(all(overlayUiInteractions(document.root, new Map())).find((node) => node.id === success.id)?.properties.Visible).toBe(true);
  });

  it("Loading Screen informa progresso ilustrativo e realiza somente transição de UI", () => {
    const document = create("loading");
    const fill = named(document, "Preenchimento da barra");
    const done = named(document, "Simular finalização");
    const enter = named(document, "Concluir demonstração");
    const loadingRoot = named(document, "LoadingScreen");
    const percentage = named(document, "Porcentagem de exemplo");
    expect(fill.properties.Size).toMatchObject({ type: "UDim2", x: { scale: 0.42 } });
    expect(String(percentage.properties.Text)).toContain("ILUSTRATIVO");
    expect(enter.properties.Visible).toBe(false);
    const next = applyUiInteractions(document, new Map(), done.id);
    const preview = all(overlayUiInteractions(document.root, next));
    expect(preview.find((node) => node.id === enter.id)?.properties.Visible).toBe(true);
    expect(preview.find((node) => node.id === done.id)?.properties.Visible).toBe(false);
    expect(preview.find((node) => node.id === percentage.id)?.properties.Text).toContain("PRONTO");
    const finish = applyUiInteractions(document, next, enter.id);
    expect(all(overlayUiInteractions(document.root, finish)).find((node) => node.id === loadingRoot.id)?.properties.Visible).toBe(false);
    expect(loadingRoot.properties.Visible).toBe(true);
  });

  it.each(["static", "scripted"] as const)("RBXMX %s preserva instâncias e módulos para cada novo modelo", (mode) => {
    for (const preset of ["rebirth", "notifications", "loading"] as const) {
      const document = create(preset);
      const exported = exportRbxmx(document, mode);
      expect(exported.xml).toContain(document.root.children[0].name);
      expect(exported.xml).toContain("GameUIController");
      expect(exported.xml).toContain("GameUIConfig");
      expect(exported.files.find((file) => file.path.endsWith("/GameUIConfig"))?.source).toContain("nodeId");
      expect(exported.files.find((file) => file.className === "LocalScript")?.source).toContain("GameUIController");
      expect(exported.files.find((file) => file.path === "InstallationManifest")?.content).toContain('"uiInteractions":');
    }
  });

  it("combina os três modelos no mesmo documento sem sobrescrever componentes antigos", () => {
    let document = createDefaultDocument();
    let counter = 0;
    for (const preset of ["stats", "rebirth", "notifications", "loading"] as const) {
      document = insertGameUiPreset(document, "screen-root", preset, () => "mixed-" + ++counter).document;
    }
    const flat = all(document.root);
    expect(document.root.children).toHaveLength(4);
    expect(new Set(flat.map((node) => node.id)).size).toBe(flat.length);
    expect(UiDocumentSchema.safeParse(document).success).toBe(true);
  });
});
