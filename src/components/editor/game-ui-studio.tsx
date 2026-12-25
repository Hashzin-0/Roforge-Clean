"use client";
import {FloatingField} from "@/components/ui/floating-field";

import { useState } from "react";
import { GAME_UI_PRESETS, type GameUiPresetId } from "@/lib/ui/game-ui-presets";
import { UiDocumentSchema, type UiDocument, type UiInteractionAction, type UiNode } from "@/lib/ui/schema";

type Props = {
  document: UiDocument;
  selected: UiNode | undefined;
  onInsert: (presetId: GameUiPresetId) => void;
  onCommit: (document: UiDocument) => void;
  previewEnabled: boolean;
  onPreviewChange: (enabled: boolean) => void;
  onResetPreview: () => void;
};

function allNodes(root: UiNode): UiNode[] {
  return [root, ...root.children.flatMap(allNodes)];
}

export function GameUiStudio({ document, selected, onInsert, onCommit, previewEnabled, onPreviewChange, onResetPreview }: Props) {
  const [kind, setKind] = useState<UiInteractionAction["kind"]>("toggleVisible");
  const [targetId, setTargetId] = useState("");
  const [text, setText] = useState("Prévia de estado local");
  const [feedback, setFeedback] = useState("");
  const nodes = allNodes(document.root);
  const sources = nodes.filter((node) => ["TextButton", "ImageButton"].includes(node.className));
  const targets = nodes.filter((node) => kind === "setText"
    ? ["TextLabel", "TextButton", "TextBox"].includes(node.className)
    : node.className !== "ScreenGui" && Boolean(node.properties.Position && node.properties.Size));
  const effectiveTarget = targets.some((node) => node.id === targetId) ? targetId : targets[0]?.id ?? "";
  const actions = (document.interactions ?? []).map((action, index) => ({ action, index }));

  const addAction = () => {
    if (!selected || !sources.some((node) => node.id === selected.id)) {
      setFeedback("Selecione um TextButton ou ImageButton antes de definir a interação.");
      return;
    }
    if (!effectiveTarget) { setFeedback("Adicione um elemento de destino compatível."); return; }
    const action: UiInteractionAction = { nodeId: selected.id, targetId: effectiveTarget, kind,
      ...(kind === "setText" ? { text } : {}) };
    const next: UiDocument = { ...document, interactions: [...(document.interactions ?? []), action] };
    const result = UiDocumentSchema.safeParse(next);
    if (!result.success) {
      setFeedback(result.error.issues[0]?.message ?? "Interação inválida.");
      return;
    }
    onCommit(result.data);
    setFeedback("Interação local adicionada ao documento e à exportação.");
  };

  return <div className="roforge-motion-panel roforge-game-studio">
    <div className="roforge-panel-heading">Game UI Studio <span>{GAME_UI_PRESETS.length} modelos</span></div>
    <p className="roforge-inspector-description">Interfaces de jogo com hierarquia Roblox nativa e elementos editáveis. O conteúdo inicial é ilustrativo; não concede itens, moeda, XP ou recompensas.</p>
    <div className="roforge-game-presets">
      {GAME_UI_PRESETS.map((preset) => <article className="roforge-game-card" key={preset.id}>
        <div><span>{preset.category}</span><strong>{preset.name}</strong><p>{preset.description}</p></div>
        <button type="button" onClick={() => { onInsert(preset.id); setFeedback(""); }} aria-label={"Inserir " + preset.name}>+ Inserir</button>
      </article>)}
    </div>
    <div className="roforge-section-title">Interações de apresentação</div>
    <p className="roforge-inspector-description">Ações locais via GuiButton.Activated, sem remotes nem dados de gameplay. Funcionam na prévia e no LocalScript exportado.</p>
    <div className="roforge-composition-inline">
      <button type="button" onClick={() => { onPreviewChange(!previewEnabled); setFeedback(""); }}>
        {previewEnabled ? "Sair do teste" : "Testar interações"}
      </button>
      <button type="button" onClick={onResetPreview}>Reiniciar teste</button>
    </div>
    <p className="roforge-inspector-description">{previewEnabled ? "Modo teste: clique ou pressione Enter/Espaço nos botões do canvas." : "Modo edição: selecione um botão nas camadas para adicionar uma ação."}</p>
    <label>Botão de origem
      <span className="roforge-game-selection">{sources.some((node) => node.id === selected?.id) ? selected?.name : "Selecione um TextButton ou ImageButton"}</span>
    </label>
    <label>Ação
      <select aria-label="Ação do botão" value={kind} onChange={(event) => { setKind(event.target.value as UiInteractionAction["kind"]); setTargetId(""); }}>
        <option value="toggleVisible">Alternar visibilidade</option>
        <option value="show">Mostrar</option>
        <option value="hide">Ocultar</option>
        <option value="setText">Atualizar texto local</option>
      </select>
    </label>
    <label>Destino
      <select aria-label="Destino da interação" value={effectiveTarget} onChange={(event) => setTargetId(event.target.value)}>
        {!targets.length ? <option value="">Nenhum destino compatível</option> : null}
        {targets.map((node) => <option value={node.id} key={node.id}>{node.name} · {node.className}</option>)}
      </select>
    </label>
    {kind === "setText" ? <FloatingField label="Texto de prévia" aria-label="Texto da interação" maxLength={120} value={text} onChange={(event) => setText(event.target.value)}/> : null}
    <button type="button" className="roforge-image-import" disabled={!sources.some((node) => node.id === selected?.id) || !effectiveTarget} onClick={addAction}>
      Adicionar ação local
    </button>
    {feedback ? <p role="status" className="roforge-inspector-description">{feedback}</p> : null}
    <div className="roforge-section-title">Ações vinculadas <span>{actions.length}</span></div>
    {!actions.length ? <p className="roforge-inspector-description">Nenhuma interação cadastrada.</p> : null}
    {actions.map(({ action, index }) => <div className="roforge-motion-action" key={index}>
      <strong>{nodes.find((node) => node.id === action.nodeId)?.name ?? action.nodeId}</strong>
      <small>{action.kind} → {nodes.find((node) => node.id === action.targetId)?.name ?? action.targetId}</small>
      <button type="button" onClick={() => {
        onCommit({ ...document, interactions: document.interactions?.filter((_, itemIndex) => itemIndex !== index) });
        setFeedback("Ação removida.");
      }}>Remover ação</button>
    </div>)}
  </div>;
}
