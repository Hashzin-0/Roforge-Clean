"use client";

import type { UiDocument, UiNode } from "@/lib/ui/schema";
import type { RobloxPropertyValue } from "@/lib/ui/roblox-values";
import { addChild, createNodeForClass, removeNode, updateNode, updateNodeProperty } from "@/lib/ui/editor-document";
import { createPresetAction } from "@/lib/ui/motion-presets";
import { strokeColor3 } from "@/lib/ui/graphic-strokes";
import { planGraphicCompilation } from "@/lib/ui/graphic-capabilities";
import { GraphicAppearanceStudio } from "./graphic-appearance-studio";
import { applyGraphicEffectPreset } from "@/lib/ui/graphic-effect-presets";
import { GraphicEffectLibrary } from "./graphic-effect-library";
import { releaseVectorOperation } from "@/lib/ui/vector-boolean-operation";
import { applyApiOperations } from "@/lib/ui/api-operations";

type NativeModifier = "UIShadow" | "UIBlur";

// Low-volume synthesized confirmation; no external assets, identifiers or downloads.
function effectFeedback(enabled: boolean): void {
  if (typeof window === "undefined" || typeof window.AudioContext === "undefined") return;
  try {
    const context = new window.AudioContext();
    const tone = context.createOscillator();
    const volume = context.createGain();
    const now = context.currentTime;
    tone.type = "sine";
    tone.frequency.setValueAtTime(enabled ? 760 : 520, now);
    tone.frequency.exponentialRampToValueAtTime(enabled ? 980 : 390, now + 0.085);
    volume.gain.setValueAtTime(0.012, now);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
    tone.connect(volume);
    volume.connect(context.destination);
    tone.onended = () => { void context.close(); };
    tone.start(now);
    tone.stop(now + 0.11);
  } catch {
    // Audio feedback is optional if the browser has not unlocked audio.
  }
}


const hex = (value: RobloxPropertyValue | undefined): string => {
  if (typeof value !== "object" || value.type !== "Color3") return "#ffffff";
  return "#" + [value.r, value.g, value.b].map(channel =>
    Math.round(channel * 255).toString(16).padStart(2, "0")).join("");
};
const number = (value: RobloxPropertyValue | undefined, fallback: number): number =>
  typeof value === "number" ? value : fallback;
const offset = (value: RobloxPropertyValue | undefined, axis: "x" | "y"): number =>
  typeof value === "object" && value.type === "UDim2" ? value[axis].offset : 0;

export function GraphicEffectsStudio({ selected, document, commit, selectedIds, onSelect, onDelete }: {
  selected: UiNode; document: UiDocument; commit: (next: UiDocument) => void;
  selectedIds?: string[]; onSelect?: (id: string) => void; onDelete?: () => void;
}) {
  if (!selected.properties.Position || !selected.properties.Size) return null;
  const shadow = selected.children.find(child => child.className === "UIShadow");
  const blur = selected.children.find(child => child.className === "UIBlur");
  const update = (node: UiNode | undefined, name: string, value: RobloxPropertyValue) => {
    if (node) commit(updateNodeProperty(document, node.id, name, value));
  };
  const toggle = (kind: NativeModifier) => {
    const existing = kind === "UIShadow" ? shadow : blur;
    if (existing) {
      const enabled = existing.properties.Enabled === false;
      commit(updateNodeProperty(document, existing.id, "Enabled", enabled));
      effectFeedback(enabled);
      return;
    }
    const id = "graphic-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
    const base = createNodeForClass(kind, id);
    const properties = { ...base.properties,
      ...(kind === "UIBlur" ? { Strength: { type: "EnumItem" as const, enumType: "UIBlurStrength", value: "Heavy" } } :
        { BlurRadius: { type: "UDim" as const, scale: 0, offset: 12 }, Transparency: 0.4,
          Offset: { type: "UDim2" as const, x: { scale: 0, offset: 0 }, y: { scale: 0, offset: 4 } } })
    };
    commit(addChild(document, selected.id, { ...base, properties }));
    effectFeedback(true);
  };
  const effects = [
    { id: "shine", label: "Brilho deslizante" },
    { id: "shimmer", label: "Cintilação" },
    { id: "light-sweep", label: "Feixe de luz" },
    { id: "glow-pulse", label: "Pulso de contorno" }
  ] as const;
  const toggleMotion = (id: typeof effects[number]["id"]) => {
    const existing = document.motion?.some(action => action.nodeId === selected.id && action.preset === id);
    if (existing) {
      const generatedGlow = id === "glow-pulse" ? selected.children.find(child => child.name === "__RoforgeGlowStroke") : undefined;
      const next = generatedGlow ? removeNode(document, generatedGlow.id) : document;
      commit({ ...next, motion: document.motion?.filter(action => !(action.nodeId === selected.id && action.preset === id)) });
      effectFeedback(false);
      return;
    }
    let next = document;
    if (id === "glow-pulse" && !selected.children.some(child => child.className === "UIStroke")) {
      const native = createNodeForClass("UIStroke", "graphic-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)));
      next = addChild(next, selected.id, { ...native, name: "__RoforgeGlowStroke",
        properties: { ...native.properties,
          Color: strokeColor3(selected.editorData?.graphicStroke?.color ?? "#a9ee8b"),
          Thickness: selected.editorData?.graphicStroke?.width || 2,
          ApplyStrokeMode: { type: "EnumItem", enumType: "ApplyStrokeMode", value: "Border" },
          BorderStrokePosition: { type: "EnumItem", enumType: "BorderStrokePosition", value: "Inner" } }
      });
    }
    commit({ ...next, motion: [...(next.motion ?? []), createPresetAction(selected.id, id)] });
    effectFeedback(true);
  };
  const updateShadowOffset = (axis: "x" | "y", value: number) => {
    if (!shadow) return;
    const input = shadow.properties.Offset;
    const base = typeof input === "object" && input.type === "UDim2" ? input : {
      type: "UDim2" as const, x: { scale: 0, offset: 0 }, y: { scale: 0, offset: 0 }
    };
    update(shadow, "Offset", { ...base, [axis]: { ...base[axis], offset: value } });
  };
  const shadowBlur = shadow?.properties.BlurRadius;
  const blurRadius = typeof shadowBlur === "object" && shadowBlur.type === "UDim" ? shadowBlur.offset : 0;
  const blurStrength = blur?.properties.Strength;
  const blurValue = typeof blurStrength === "object" && blurStrength.type === "EnumItem" ? blurStrength.value : "Heavy";
  return <><GraphicAppearanceStudio document={document} selected={selected} commit={commit} /><section className="roforge-inspector-section">
    <div className="roforge-section-title">Efeitos gráficos</div>
    <p className="roforge-inspector-description">Edite o visual; o motor cria e controla automaticamente as instâncias nativas e os scripts.</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={Boolean(shadow && shadow.properties.Enabled !== false)}
        onClick={() => toggle("UIShadow")}>Sombra {shadow?.properties.Enabled !== false && shadow ? "ativa" : "desligada"}</button>
      <button type="button" aria-pressed={Boolean(blur && blur.properties.Enabled !== false)}
        onClick={() => toggle("UIBlur")}>Desfoque {blur?.properties.Enabled !== false && blur ? "ativo" : "desligado"}</button>
    </div>
    {shadow && shadow.properties.Enabled !== false ? <>
      <div className="roforge-property-row"><span>Cor da sombra</span><div><input type="color" aria-label="Cor da sombra"
        value={hex(shadow.properties.Color)} onChange={event => update(shadow, "Color", strokeColor3(event.target.value))} /></div></div>
      <div className="roforge-property-row"><span>Suavidade</span><div><input type="number" aria-label="Suavidade da sombra"
        min="0" max="48" step="1" value={blurRadius} onChange={event => update(shadow, "BlurRadius", {
          type: "UDim", scale: 0, offset: Math.min(48, Math.max(0, Number(event.target.value) || 0))
        })} /></div></div>
      <div className="roforge-property-row"><span>Opacidade</span><div><input type="range" aria-label="Opacidade da sombra"
        min="0" max="1" step="0.05" value={1 - number(shadow.properties.Transparency, 0.4)}
        onChange={event => update(shadow, "Transparency", 1 - Number(event.target.value))} /></div></div>
      <div className="roforge-property-row"><span>Expansão</span><div><input type="number" aria-label="Expansão da sombra"
        min="-24" max="48" step="1" value={offset(shadow.properties.Spread, "x")}
        onChange={event => {
          const value = Math.min(48, Math.max(-24, Number(event.target.value) || 0));
          update(shadow, "Spread", {
            type: "UDim2", x: { scale: 0, offset: value }, y: { scale: 0, offset: value }
          });
        }} /></div></div>
      <div className="roforge-property-row"><span>Sombra interna</span><div><input type="checkbox"
        aria-label="Sombra interna" checked={shadow.properties.Inset === true}
        onChange={event => update(shadow, "Inset", event.target.checked)} /></div></div>
      <div className="roforge-property-row"><span>Deslocamento X/Y</span><div className="flex gap-2">
        {(["x", "y"] as const).map(axis => <input key={axis} type="number" style={{ width: "50%" }}
          aria-label={"Deslocamento " + axis.toUpperCase() + " da sombra"} value={offset(shadow.properties.Offset, axis)}
          onChange={event => updateShadowOffset(axis, Number(event.target.value) || 0)} />)}
      </div></div>
    </> : null}
    {blur && blur.properties.Enabled !== false ? <>
      <p className="roforge-inspector-description">UIBlur: recurso beta do Roblox Studio. Desfoca o fundo, não os filhos.</p>
      <div className="roforge-property-row"><span>Intensidade</span><div><select aria-label="Intensidade do desfoque"
        value={blurValue} onChange={event => update(blur, "Strength", {
          type: "EnumItem", enumType: "UIBlurStrength", value: event.target.value
        })}>
        <option value="Light">Leve</option><option value="Medium">Média</option><option value="Heavy">Forte</option>
      </select></div></div>
      <div className="roforge-property-row"><span>Matiz</span><div><input type="color"
        aria-label="Cor do desfoque" value={hex(blur.properties.Color)}
        onChange={event => update(blur, "Color", strokeColor3(event.target.value))} /></div></div>
      <div className="roforge-property-row"><span>Transparência da matiz</span><div><input type="range"
        aria-label="Transparência da matiz" min="0" max="1" step="0.05"
        value={number(blur.properties.Transparency, 0)}
        onChange={event => update(blur, "Transparency", Number(event.target.value))} /></div></div>
    </> : null}
    {!selected.editorData?.vectorShape && selected.className !== "TextBox" ?
      <GraphicEffectLibrary key={selected.id} appearance={selected.editorData?.graphicAppearance} onApply={id => {
        const appearance = applyGraphicEffectPreset(selected.editorData?.graphicAppearance, id);
        commit(updateNode(document, selected.id, node => ({ ...node, editorData: { ...node.editorData, graphicAppearance: appearance } })));
        effectFeedback(true);
      }} /> : null}
    <div className="roforge-section-title">Luz e movimento</div>
    <div className="flex flex-wrap gap-2">
      {effects.map(effect => {
        const active = Boolean(document.motion?.some(action => action.nodeId === selected.id && action.preset === effect.id));
        return <button type="button" key={effect.id} aria-pressed={active}
          onClick={() => toggleMotion(effect.id)} title={active ? "Desativar efeito" : "Adicionar efeito animado"}>
          {effect.label} {active ? "✓" : "+"}
        </button>;
      })}
    </div>
    <p className="roforge-inspector-description">Ajuste velocidade, direção, easing e áudio na aba Motion. Os efeitos usam o controlador Luau já existente.</p>
    {selected.editorData?.vectorShape ? <div className="space-y-2">
      <div className="roforge-section-title">Ferramentas de formas</div>
      <button type="button" onClick={onDelete} disabled={!onDelete}>Excluir forma selecionada</button>
      <p className="roforge-inspector-description">Selecione duas formas com Shift para unir ou operar sobre suas áreas.</p>
    </div> : null}
    {selected.editorData?.booleanSources ? <div className="space-y-2">
      <div className="roforge-section-title">Forma composta</div>
      <button type="button" onClick={() => {
        try {
          const original = selected.editorData!.booleanSources!.ids[0];
          commit(releaseVectorOperation(document, selected.id)); onSelect?.(original); effectFeedback(true);
        } catch { effectFeedback(false); }
      }}>Desunir · restaurar formas</button>
    </div> : null}
    {selected.editorData?.vectorShape && selectedIds?.length === 2 ? <div className="space-y-2">
      <div className="roforge-section-title">Operações vetoriais · duas formas</div>
      <p className="roforge-inspector-description">União, interseção, subtração e exclusão preservam as duas formas originais, ocultando-as. O resultado continua editável.</p>
      <div className="flex flex-wrap gap-2">
        {(["union", "intersection", "subtract", "exclude"] as const).map(mode => <button key={mode}
          type="button" onClick={() => {
            const sourceId = selectedIds.find(id => id !== selected.id);
            if (!sourceId) return;
            const resultId = "graphic-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
            try {
              const result = applyApiOperations(document, [{
                op: "booleanVector", nodeId: selected.id, sourceId, resultId, mode
              }], "2d");
              commit(result); onSelect?.(resultId); effectFeedback(true);
            } catch (error) {
              // The preview remains non-destructive when shapes have incompatible parents.
              console.warn(error instanceof Error ? error.message : "Operação vetorial inválida.");
              effectFeedback(false);
            }
          }}>{mode === "union" ? "Unir" : mode === "intersection" ? "Interseção" :
            mode === "subtract" ? "Subtrair" : "Excluir sobreposição"}</button>)}
      </div>
    </div> : null}
    <details>
      <summary>Como o Roblox vai reproduzir?</summary>
      {planGraphicCompilation(selected).map(decision =>
        <p className="roforge-inspector-description" key={decision.feature}>
          {decision.feature}: {decision.strategy === "native" ? "nativo" :
            decision.strategy === "procedural" ? "por script" : "textura"} — {decision.target}.
          {decision.caveat ? " " + decision.caveat : ""}
        </p>)}
    </details>
  </section></>;
}
