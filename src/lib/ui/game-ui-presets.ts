import type { UiDocument, UiInteractionAction, UiNode } from "./schema";
import { UiDocumentSchema } from "./schema";
import { addChild, createNodeForClass, findNode } from "./editor-document";
import { getComponentProperties } from "@/lib/registry/components";
import type { RobloxPropertyValue } from "./roblox-values";

export type GameUiPresetId = "stats" | "rewards" | "inventory" | "abilities" | "progression" | "hud" | "rebirth" | "notifications" | "loading";

export const GAME_UI_PRESETS: ReadonlyArray<{ id: GameUiPresetId; name: string; description: string; category: string }> = [
  { id: "stats", name: "Stats Dashboard", category: "Atributos", description: "Painel de saúde, poder, defesa e velocidade, com detalhes expansíveis." },
  { id: "rewards", name: "Rewards", category: "Recompensas", description: "Cards de missões e recompensas com demonstração de confirmação local." },
  { id: "inventory", name: "Inventory", category: "Inventário", description: "Grade e abas para itens e criaturas; alternância visível em prévia e Studio." },
  { id: "abilities", name: "Ability Dashboard", category: "Habilidades", description: "Seleção de habilidades e texto de estado de exemplo, sem lógica de combate." },
  { id: "progression", name: "Progression", category: "Progressão", description: "Indicador de nível e XP com painel de marcos expansível." },
  { id: "hud", name: "HUD Builder", category: "HUD", description: "Barra de status, moedas, objetivo e painel de missão expandível." },
  { id: "rebirth", name: "Rebirth Panel", category: "Progressão", description: "Comparação antes/depois do renascimento, requisitos e confirmação visual em duas etapas." },
  { id: "notifications", name: "Notification System", category: "Feedback", description: "Notificações de sucesso, aviso e erro com demonstração de exibir, alternar e fechar." },
  { id: "loading", name: "Loading Screen", category: "Entrada", description: "Tela de carregamento com barra ilustrativa, etapas e transição local para entrar." }
];

type PresetBundle = { root: UiNode; interactions: UiInteractionAction[] };
const U = (x: number, y: number): RobloxPropertyValue => ({ type: "UDim2", x: { scale: x, offset: 0 }, y: { scale: y, offset: 0 } });
const C = (hex: string): RobloxPropertyValue => {
  const rgb = hex.replace("#", "");
  return { type: "Color3", r: parseInt(rgb.slice(0, 2), 16) / 255, g: parseInt(rgb.slice(2, 4), 16) / 255, b: parseInt(rgb.slice(4, 6), 16) / 255 };
};
const colors = { base: "#182820", panel: "#20352a", raised: "#304b39", accent: "#96d57d", text: "#ebf4e6", muted: "#bdcfb8", gold: "#f5c97b", blue: "#7abbea" };

function node(id: string, className: string, name: string, x: number, y: number, w: number, h: number,
  overrides: Record<string, RobloxPropertyValue> = {}, children: UiNode[] = []): UiNode {
  const base = createNodeForClass(className, id);
  return {
    ...base, name,
    properties: { ...base.properties, Position: U(x, y), Size: U(w, h), ...overrides },
    children: [...children]
  };
}
function corner(id: string, radius = 9): UiNode {
  const item = createNodeForClass("UICorner", id);
  return { ...item, name: "Rounded", properties: { ...item.properties, CornerRadius: { type: "UDim", scale: 0, offset: radius } } };
}
function frame(id: string, name: string, x: number, y: number, w: number, h: number, tint = colors.panel, children: UiNode[] = [], alpha = 0): UiNode {
  return node(id, "Frame", name, x, y, w, h, { BackgroundColor3: C(tint), BackgroundTransparency: alpha, BorderSizePixel: 0 }, [...children, corner(id + "-corner")]);
}
function label(id: string, name: string, text: string, x: number, y: number, w: number, h: number, size = 15, tint = colors.text): UiNode {
  return node(id, "TextLabel", name, x, y, w, h, {
    Text: text, TextSize: size, TextColor3: C(tint), BackgroundTransparency: 1,
    TextWrapped: true, TextScaled: false, BorderSizePixel: 0
  });
}
function button(id: string, name: string, text: string, x: number, y: number, w: number, h: number, tint = colors.raised): UiNode {
  return node(id, "TextButton", name, x, y, w, h, {
    Text: text, TextSize: 14, TextColor3: C(colors.text), TextWrapped: true,
    BackgroundColor3: C(tint), BorderSizePixel: 0
  }, [corner(id + "-corner", 7)]);
}
function interact(nodeId: string, targetId: string, kind: UiInteractionAction["kind"], text?: string): UiInteractionAction {
  return { nodeId, targetId, kind, ...(kind === "setText" ? { text: text ?? "" } : {}) };
}
function metric(id: string, caption: string, value: string, x: number, y: number, tint: string): UiNode {
  return frame(id, caption, x, y, 0.43, 0.19, colors.raised, [
    label(id + "-name", caption + " label", caption, 0.5, 0.3, 0.88, 0.26, 12, colors.muted),
    label(id + "-value", caption + " valor", value, 0.5, 0.7, 0.88, 0.43, 21, tint)
  ]);
}
function stats(): PresetBundle {
  const root = frame("stats-root", "StatsDashboard", 0.5, 0.5, 0.48, 0.77, colors.base, [
    label("stats-heading", "Título", "STATUS DO PERSONAGEM", 0.5, 0.1, 0.92, 0.13, 21),
    metric("stat-hp", "VIDA", "850 / 1.000", 0.265, 0.31, colors.accent),
    metric("stat-power", "PODER", "320", 0.735, 0.31, colors.gold),
    metric("stat-defense", "DEFESA", "245", 0.265, 0.53, colors.blue),
    metric("stat-speed", "VELOCIDADE", "180", 0.735, 0.53, colors.accent),
    button("stats-details-button", "Exibir detalhes", "Detalhes", 0.5, 0.73, 0.5, 0.13),
    frame("stats-details", "Detalhes", 0.5, 0.89, 0.91, 0.15, colors.raised, [
      label("stats-details-copy", "Detalhes texto", "Valores demonstrativos; conecte aos dados do jogo.", 0.5, 0.5, 0.94, 0.8, 12)
    ])
  ]);
  const details = root.children.find((item) => item.id === "stats-details")!;
  details.properties.Visible = false;
  return { root, interactions: [interact("stats-details-button", "stats-details", "toggleVisible")] };
}
function rewards(): PresetBundle {
  const root = frame("rewards-root", "RewardsCenter", 0.5, 0.5, 0.71, 0.74, colors.base, [
    label("rewards-title", "Título", "CENTRO DE RECOMPENSAS", 0.5, 0.1, 0.91, 0.13, 22),
    label("rewards-hint", "Legenda", "As confirmações abaixo são apenas prévias locais.", 0.5, 0.2, 0.9, 0.08, 12, colors.muted),
    ...[["daily", "DIÁRIA", "100 moedas", 0.205], ["weekly", "SEMANAL", "500 moedas", 0.5], ["quests", "MISSÕES", "50 XP", 0.795]].map(([key, title, amount, xpos]) =>
      frame("reward-" + key, String(title), Number(xpos), 0.49, 0.27, 0.43, colors.raised, [
        label("reward-" + key + "-title", "Título", String(title), 0.5, 0.17, 0.95, 0.17, 16, colors.gold),
        label("reward-" + key + "-amount", "Recompensa", String(amount), 0.5, 0.43, 0.92, 0.16, 15),
        button("reward-" + key + "-button", "Prévia de resgate", "Visualizar", 0.5, 0.78, 0.84, 0.22, colors.panel)
      ])),
    label("reward-status", "Estado de prévia", "Nenhuma recompensa foi concedida.", 0.5, 0.85, 0.88, 0.12, 13, colors.muted)
  ]);
  return { root, interactions: [
    interact("reward-daily-button", "reward-status", "setText", "Prévia diária selecionada (sem resgate)."),
    interact("reward-weekly-button", "reward-status", "setText", "Prévia semanal selecionada (sem resgate)."),
    interact("reward-quests-button", "reward-status", "setText", "Prévia de missões selecionada (sem resgate).")
  ] };
}
function itemSlot(id: string, x: number, y: number, text: string): UiNode {
  return frame(id, "Slot " + text, x, y, 0.21, 0.4, colors.raised, [
    label(id + "-title", "Rótulo", text, 0.5, 0.5, 0.92, 0.62, 15, colors.text)
  ]);
}
function inventory(): PresetBundle {
  const items = frame("inventory-items", "Página de itens", 0.5, 0.63, 0.93, 0.55, colors.panel, [
    ...["Poção", "Espada", "Escudo", "Chave"].map((name, i) => itemSlot("item-" + i, 0.137 + i * 0.242, 0.35, name)),
    label("inv-items-note", "Nota", "Itens demonstrativos · integração de dados externa.", 0.5, 0.79, 0.94, 0.2, 12, colors.muted)
  ]);
  const creatures = frame("inventory-creatures", "Página de criaturas", 0.5, 0.63, 0.93, 0.55, colors.panel, [
    ...["Criatura A", "Criatura B", "Criatura C"].map((name, i) => itemSlot("creature-" + i, 0.256 + i * 0.244, 0.38, name)),
    label("inv-creatures-note", "Nota", "Criaturas de exemplo sem ownership.", 0.5, 0.82, 0.94, 0.16, 12, colors.muted)
  ]);
  creatures.properties.Visible = false;
  const root = frame("inventory-root", "InventoryPanel", 0.5, 0.5, 0.7, 0.78, colors.base, [
    label("inventory-heading", "Título", "INVENTÁRIO", 0.5, 0.1, 0.88, 0.14, 22),
    button("inventory-items-tab", "Aba Itens", "Itens", 0.33, 0.26, 0.28, 0.12),
    button("inventory-creatures-tab", "Aba Criaturas", "Criaturas", 0.67, 0.26, 0.28, 0.12),
    items, creatures
  ]);
  return { root, interactions: [
    interact("inventory-items-tab", "inventory-items", "show"),
    interact("inventory-items-tab", "inventory-creatures", "hide"),
    interact("inventory-creatures-tab", "inventory-items", "hide"),
    interact("inventory-creatures-tab", "inventory-creatures", "show")
  ] };
}
function abilities(): PresetBundle {
  const names = ["Raio", "Escudo", "Impulso"];
  const root = frame("abilities-root", "AbilityDashboard", 0.5, 0.5, 0.7, 0.72, colors.base, [
    label("ability-title", "Título", "HABILIDADES", 0.5, 0.12, 0.9, 0.18, 23),
    ...names.map((name, i) => frame("ability-" + i, "Habilidade " + name, 0.205 + i * 0.295, 0.5, 0.27, 0.47, colors.raised, [
      label("ability-" + i + "-title", "Nome", name, 0.5, 0.22, 0.9, 0.2, 18, colors.gold),
      label("ability-" + i + "-desc", "Descrição", "Nível " + (i + 1), 0.5, 0.47, 0.9, 0.12, 13, colors.muted),
      button("ability-" + i + "-button", "Selecionar", "Selecionar", 0.5, 0.77, 0.84, 0.24, colors.panel)
    ])),
    label("ability-status", "Habilidade selecionada", "Escolha uma habilidade para visualizar.", 0.5, 0.88, 0.94, 0.12, 13, colors.muted)
  ]);
  return { root, interactions: names.map((name, i) => interact("ability-" + i + "-button", "ability-status", "setText", "Prévia selecionada: " + name + " (sem gameplay).")) };
}
function progression(): PresetBundle {
  const root = frame("progression-root", "ProgressionTracker", 0.5, 0.5, 0.63, 0.66, colors.base, [
    label("progression-title", "Título", "PROGRESSÃO", 0.5, 0.13, 0.91, 0.18, 23),
    label("progression-level", "Nível", "NÍVEL 12", 0.5, 0.33, 0.9, 0.12, 21, colors.gold),
    frame("progression-track", "Barra de experiência", 0.5, 0.5, 0.86, 0.08, colors.raised, [
      frame("progression-fill", "Experiência atual", 0.34, 0.5, 0.68, 0.95, colors.accent)
    ]),
    label("progression-xp", "Experiência", "6.800 / 10.000 XP", 0.5, 0.62, 0.88, 0.1, 14, colors.muted),
    button("progression-show", "Mostrar marcos", "Marcos", 0.5, 0.74, 0.44, 0.13),
    frame("progression-milestones", "Marcos", 0.5, 0.89, 0.85, 0.13, colors.raised, [
      label("progression-next", "Próxima recompensa", "Próximo marco: nível 15", 0.5, 0.5, 0.94, 0.8, 13)
    ])
  ]);
  root.children.find((item) => item.id === "progression-milestones")!.properties.Visible = false;
  return { root, interactions: [interact("progression-show", "progression-milestones", "toggleVisible")] };
}
function hud(): PresetBundle {
  const root = frame("hud-root", "GameHUD", 0.5, 0.5, 1, 1, colors.base, [
    frame("hud-health", "Indicador de vida", 0.15, 0.12, 0.27, 0.16, colors.panel, [
      label("hud-health-label", "Vida", "VIDA  850 / 1.000", 0.5, 0.27, 0.92, 0.31, 16, colors.accent),
      frame("hud-health-track", "Barra de vida", 0.5, 0.73, 0.87, 0.21, colors.raised, [
        frame("hud-health-fill", "Preenchimento de vida", 0.425, 0.5, 0.85, 0.95, colors.accent)
      ])
    ]),
    frame("hud-gold", "Moedas", 0.86, 0.1, 0.25, 0.12, colors.panel, [
      label("hud-gold-amount", "Quantidade", "MOEDAS  ·  2.500", 0.5, 0.5, 0.93, 0.7, 16, colors.gold)
    ]),
    frame("hud-objective", "Objetivo", 0.19, 0.83, 0.34, 0.2, colors.panel, [
      label("hud-objective-name", "Objetivo atual", "MISSÃO ATUAL", 0.5, 0.29, 0.89, 0.23, 15, colors.gold),
      button("hud-objective-button", "Mostrar detalhes", "Ver detalhes", 0.5, 0.7, 0.8, 0.34, colors.raised)
    ]),
    frame("hud-objective-details", "Detalhes da missão", 0.61, 0.83, 0.35, 0.2, colors.panel, [
      label("hud-objective-text", "Descrição", "Explore o mapa · 0/3 locais visitados", 0.5, 0.5, 0.92, 0.76, 14)
    ])
  ], 1);
  root.children.find((item) => item.id === "hud-objective-details")!.properties.Visible = false;
  return { root, interactions: [interact("hud-objective-button", "hud-objective-details", "toggleVisible")] };
}


function rebirth(): PresetBundle {
  const confirmation = frame("rebirth-confirm", "Diálogo de confirmação", 0.5, 0.55, 0.74, 0.5, colors.raised, [
    label("rebirth-confirm-title", "Título de confirmação", "CONFIRMAR RENASCIMENTO?", 0.5, 0.19, 0.93, 0.17, 19, colors.gold),
    label("rebirth-confirm-description", "Alerta de progressão", "Este é um exemplo visual. Renascimento real exige validação e transação no servidor.", 0.5, 0.44, 0.9, 0.27, 13, colors.text),
    button("rebirth-cancel", "Cancelar confirmação", "Cancelar", 0.29, 0.78, 0.35, 0.2, colors.panel),
    button("rebirth-accept", "Confirmar demonstração", "Confirmar prévia", 0.71, 0.78, 0.45, 0.2, colors.accent)
  ]);
  confirmation.properties.Visible = false;
  const root = frame("rebirth-root", "RebirthPanel", 0.5, 0.5, 0.69, 0.85, colors.base, [
    label("rebirth-heading", "Título", "RENASCIMENTO", 0.5, 0.09, 0.9, 0.13, 24, colors.gold),
    label("rebirth-subheading", "Descrição", "Recomece mais forte. Confira os requisitos antes de continuar.", 0.5, 0.19, 0.91, 0.1, 13, colors.muted),
    frame("rebirth-current", "Estado atual", 0.265, 0.42, 0.41, 0.29, colors.raised, [
      label("rebirth-current-caption", "Estado atual título", "ATUAL", 0.5, 0.2, 0.88, 0.15, 13, colors.muted),
      label("rebirth-current-level", "Nível atual", "Nível 100", 0.5, 0.5, 0.9, 0.25, 20),
      label("rebirth-current-count", "Renascimentos atuais", "0 renascimentos", 0.5, 0.79, 0.92, 0.15, 12)
    ]),
    frame("rebirth-after", "Estado previsto", 0.735, 0.42, 0.41, 0.29, colors.raised, [
      label("rebirth-next-caption", "Próximo título", "DEPOIS", 0.5, 0.2, 0.88, 0.15, 13, colors.accent),
      label("rebirth-next-level", "Nível depois", "Nível 1", 0.5, 0.5, 0.9, 0.25, 20),
      label("rebirth-next-count", "Novo renascimento", "1 renascimento", 0.5, 0.79, 0.92, 0.15, 12, colors.gold)
    ]),
    label("rebirth-benefit", "Bônus ilustrativo", "Bônus ilustrativo: +10% de poder", 0.5, 0.62, 0.9, 0.08, 15, colors.accent),
    label("rebirth-requirement", "Requisito ilustrativo", "Requisito ilustrativo: nível 100", 0.5, 0.7, 0.9, 0.08, 13, colors.muted),
    button("rebirth-open", "Abrir confirmação", "RENASCER", 0.5, 0.81, 0.62, 0.12, colors.raised),
    label("rebirth-status", "Resultado local", "Nenhum renascimento executado.", 0.5, 0.94, 0.9, 0.08, 11, colors.muted),
    confirmation
  ]);
  return { root, interactions: [
    interact("rebirth-open", "rebirth-confirm", "show"),
    interact("rebirth-cancel", "rebirth-confirm", "hide"),
    interact("rebirth-accept", "rebirth-status", "setText", "Prévia confirmada. Sem alteração dos dados do jogador."),
    interact("rebirth-accept", "rebirth-confirm", "hide")
  ] };
}

function notifications(): PresetBundle {
  const makeToast = (id: string, caption: string, message: string, tint: string, y: number, visible: boolean): UiNode => {
    const toast = frame(id, caption, 0.73, y, 0.44, 0.19, colors.panel, [
      frame(id + "-marker", "Cor da notificação", 0.03, 0.5, 0.025, 0.8, tint),
      label(id + "-caption", "Categoria", caption, 0.39, 0.27, 0.58, 0.2, 14, tint),
      label(id + "-message", "Mensagem", message, 0.43, 0.65, 0.66, 0.36, 12, colors.text),
      button(id + "-dismiss", "Fechar notificação", "×", 0.91, 0.27, 0.1, 0.3, colors.raised)
    ]);
    toast.properties.Visible = visible;
    return toast;
  };
  const root = frame("notification-root", "NotificationCenter", 0.5, 0.5, 1, 1, colors.base, [
    label("notification-title", "Título do sistema", "CENTRAL DE NOTIFICAÇÕES", 0.28, 0.1, 0.5, 0.13, 22),
    label("notification-description", "Descrição", "Experimente as mensagens. Integração com eventos do jogo é externa.", 0.29, 0.21, 0.5, 0.09, 13, colors.muted),
    frame("notification-controls", "Painel de demonstração", 0.25, 0.45, 0.44, 0.33, colors.panel, [
      label("notification-controls-title", "Escolha de notificação", "Tipo de notificação", 0.5, 0.19, 0.9, 0.18, 15),
      button("notification-success-button", "Exibir sucesso", "Sucesso", 0.23, 0.63, 0.27, 0.28, colors.raised),
      button("notification-warning-button", "Exibir aviso", "Aviso", 0.5, 0.63, 0.23, 0.28, colors.raised),
      button("notification-error-button", "Exibir erro", "Erro", 0.77, 0.63, 0.24, 0.28, colors.raised)
    ]),
    makeToast("notification-success", "SUCESSO", "A ação foi concluída.", colors.accent, 0.26, true),
    makeToast("notification-warning", "AVISO", "Verifique os requisitos.", colors.gold, 0.49, false),
    makeToast("notification-error", "ERRO", "Tente novamente.", "#e8958c", 0.72, false),
    label("notification-hint", "Nota de implementação", "Exibição demonstrativa: não há fila nem timeout automático.", 0.3, 0.85, 0.52, 0.11, 12, colors.muted)
  ], 1);
  return { root, interactions: [
    interact("notification-success-button", "notification-success", "show"),
    interact("notification-success-button", "notification-warning", "hide"),
    interact("notification-success-button", "notification-error", "hide"),
    interact("notification-warning-button", "notification-success", "hide"),
    interact("notification-warning-button", "notification-warning", "show"),
    interact("notification-warning-button", "notification-error", "hide"),
    interact("notification-error-button", "notification-success", "hide"),
    interact("notification-error-button", "notification-warning", "hide"),
    interact("notification-error-button", "notification-error", "show"),
    interact("notification-success-dismiss", "notification-success", "hide"),
    interact("notification-warning-dismiss", "notification-warning", "hide"),
    interact("notification-error-dismiss", "notification-error", "hide")
  ] };
}

function loading(): PresetBundle {
  const enter = button("loading-enter", "Concluir demonstração", "ENTRAR", 0.5, 0.82, 0.31, 0.095, colors.accent);
  enter.properties.Visible = false;
  const root = frame("loading-root", "LoadingScreen", 0.5, 0.5, 1, 1, colors.base, [
    label("loading-brand", "Título do jogo", "SEU UNIVERSO", 0.5, 0.2, 0.83, 0.13, 32, colors.accent),
    label("loading-subtitle", "Mensagem de boas-vindas", "Preparando sua aventura...", 0.5, 0.34, 0.82, 0.09, 17),
    frame("loading-track", "Trilho de progresso", 0.5, 0.51, 0.68, 0.044, colors.raised, [
      frame("loading-fill", "Preenchimento da barra", 0.21, 0.5, 0.42, 0.92, colors.accent)
    ]),
    label("loading-percent", "Porcentagem de exemplo", "42% · PROGRESSO ILUSTRATIVO", 0.5, 0.6, 0.83, 0.08, 14, colors.muted),
    label("loading-steps", "Etapas de exemplo", "Recursos  ·  Cenário  ·  Interface", 0.5, 0.69, 0.86, 0.1, 15),
    button("loading-ready", "Simular finalização", "Simular conclusão", 0.5, 0.82, 0.36, 0.095, colors.raised),
    enter,
    label("loading-disclaimer", "Nota de carregamento", "Este modelo não mede o carregamento real da experiência.", 0.5, 0.92, 0.88, 0.07, 12, colors.muted)
  ]);
  return { root, interactions: [
    interact("loading-ready", "loading-percent", "setText", "PRONTO · PRÉVIA"),
    interact("loading-ready", "loading-ready", "hide"),
    interact("loading-ready", "loading-enter", "show"),
    interact("loading-enter", "loading-root", "hide")
  ] };
}

const factories: Record<GameUiPresetId, () => PresetBundle> = { stats, rewards, inventory, abilities, progression, hud, rebirth, notifications, loading };

export function insertGameUiPreset(document: UiDocument, parentId: string, presetId: GameUiPresetId, createId: () => string): { document: UiDocument; rootId: string } {
  const factory = factories[presetId];
  if (!factory) throw new Error("Modelo de jogo desconhecido.");
  const parent = findNode(document.root, parentId);
  if (!parent || (parent.className !== "ScreenGui" && !getComponentProperties(parent.className).some((property) => property.name === "Size"))) {
    throw new Error("Selecione uma ScreenGui ou um contêiner compatível com GuiObjects.");
  }
  const preset = factory();
  const used = new Set<string>();
  const traverse = (current: UiNode) => { used.add(current.id); current.children.forEach(traverse); };
  traverse(document.root);
  const remap = new Map<string, string>();
  const clone = (current: UiNode): UiNode => {
    let newId: string | undefined;
    for (let attempt = 0; attempt < 1000; attempt++) {
      const candidate = createId();
      if (/^[a-zA-Z0-9_-]{1,100}$/.test(candidate) && !used.has(candidate)) { newId = candidate; break; }
    }
    if (!newId) throw new Error("Não foi possível gerar IDs únicos para o modelo.");
    used.add(newId);
    remap.set(current.id, newId);
    return { ...current, id: newId, children: current.children.map(clone) };
  };
  const root = clone(preset.root);
  const next = addChild(document, parentId, root);
  const interactions = preset.interactions.map((action) => ({
    ...action, nodeId: remap.get(action.nodeId)!, targetId: remap.get(action.targetId)!
  }));
  const candidate: UiDocument = { ...next, interactions: [...(next.interactions ?? []), ...interactions] };
  const result = UiDocumentSchema.safeParse(candidate);
  if (!result.success) throw new Error("Modelo incompatível: " + result.error.issues[0]?.message);
  return { document: result.data, rootId: root.id };
}
