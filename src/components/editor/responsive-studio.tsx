"use client";

import { useState } from "react";
import { UiDocumentSchema, type UiDocument, type UiNode, type UiResponsiveRule } from "@/lib/ui/schema";
import { DEVICE_PRESETS, supportedResponsiveProperty } from "@/lib/ui/responsive-engine";
import type { RobloxPropertyValue } from "@/lib/ui/roblox-values";

type Props = {
  document: UiDocument;
  selected: UiNode | undefined;
  preset: string;
  onPreset: (preset: string) => void;
  onCommit: (doc: UiDocument) => void;
  hidePreset?: boolean;
};

type AdaptiveProperty = keyof UiResponsiveRule["properties"];
const ADAPTIVE_PROPERTIES: AdaptiveProperty[] = ["Size", "Position", "AnchorPoint", "Visible"];

function baseValue(node: UiNode | undefined, property: AdaptiveProperty): RobloxPropertyValue {
  const current = node?.properties[property];
  if (current !== undefined) return current;
  if (property === "Visible") return true;
  if (property === "AnchorPoint") return { type: "Vector2", x: 0.5, y: 0.5 };
  return {
    type: "UDim2",
    x: { scale: property === "Position" ? 0.5 : 0.25, offset: 0 },
    y: { scale: property === "Position" ? 0.5 : 0.25, offset: 0 }
  };
}

function initialRuleProperties(node: UiNode | undefined, property: AdaptiveProperty): UiResponsiveRule["properties"] {
  const source = baseValue(node, property);
  if (property === "Visible") return { Visible: source === true };
  if (property === "AnchorPoint" && typeof source === "object" && source.type === "Vector2") return { AnchorPoint: source };
  if (property === "Position" && typeof source === "object" && source.type === "UDim2") return { Position: source };
  if (property === "Size" && typeof source === "object" && source.type === "UDim2") return { Size: source };
  return {};
}

export function ResponsiveStudio({ document, selected, preset, onPreset, onCommit, hidePreset }: Props) {
  const [minWidth, setMinWidth] = useState(0);
  const [maxWidth, setMaxWidth] = useState(600);
  const [orientation, setOrientation] = useState<UiResponsiveRule["orientation"]>("any");
  const [feedback, setFeedback] = useState("");
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [ruleProperty, setRuleProperty] = useState<AdaptiveProperty>("Size");
  const [draft, setDraft] = useState<UiResponsiveRule["properties"]>(() => initialRuleProperties(selected, "Size"));

  const selectedRules = (document.responsive ?? []).map((rule, index) => ({ rule, index }))
    .filter(({ rule }) => rule.nodeId === selected?.id);
  const dimension = ruleProperty === "Position" ? draft.Position : ruleProperty === "Size" ? draft.Size : undefined;
  const anchor = draft.AnchorPoint;

  const save = () => {
    if (!selected || selected.className === "ScreenGui") { setFeedback("Selecione um elemento visual."); return; }
    if (!supportedResponsiveProperty(selected.className, ruleProperty)) {
      setFeedback("Propriedade incompatível com o elemento selecionado."); return;
    }
    const rule: UiResponsiveRule = { nodeId: selected.id, minWidth, maxWidth, orientation, properties: draft };
    const existing = document.responsive ?? [];
    if (editIndex !== null && existing[editIndex]?.nodeId !== selected.id) {
      setFeedback("Selecione uma regra pertencente ao elemento atual."); return;
    }
    const next = { ...document, responsive: editIndex !== null
      ? existing.map((item, index) => index === editIndex ? rule : item)
      : [...existing, rule] };
    const parsed = UiDocumentSchema.safeParse(next);
    if (!parsed.success) { setFeedback(parsed.error.issues[0]?.message ?? "Regra inválida."); return; }
    onCommit(parsed.data);
    setFeedback("Regra responsiva salva.");
    setEditIndex(null);
  };

  const changeProperty = (name: AdaptiveProperty) => {
    setRuleProperty(name);
    setDraft(initialRuleProperties(selected, name));
    setEditIndex(null);
    setFeedback("");
  };

  const updateDimension = (axis: "x" | "y", part: "scale" | "offset", input: string) => {
    if (!dimension || (ruleProperty !== "Position" && ruleProperty !== "Size")) return;
    const number = Number(input);
    if (!Number.isFinite(number)) return;
    const next = { ...dimension, [axis]: { ...dimension[axis], [part]: number } };
    setDraft(ruleProperty === "Position" ? { Position: next } : { Size: next });
  };

  const edit = (rule: UiResponsiveRule, index: number) => {
    const property = Object.keys(rule.properties)[0] as AdaptiveProperty | undefined;
    if (!property) return;
    setMinWidth(rule.minWidth);
    setMaxWidth(rule.maxWidth);
    setOrientation(rule.orientation);
    setRuleProperty(property);
    setDraft(rule.properties);
    setEditIndex(index);
    setFeedback("");
  };

  return <div className="roforge-motion-panel">
    <div className="roforge-panel-heading">Responsive Studio <span>{document.responsive?.length ?? 0}</span></div>
    <p className="roforge-inspector-description">Breakpoints independentes do layout original. A simulação usa tamanhos de tela de referência, não reproduz as áreas seguras do Roblox Studio.</p>
    {!hidePreset && <label>Dispositivo de prévia
      <select aria-label="Dispositivo de prévia" value={preset} onChange={(event) => onPreset(event.target.value)}>
        {DEVICE_PRESETS.map((device) => <option key={device.id} value={device.id}>{device.label}</option>)}
      </select>
    </label>}
    <label>Largura mínima (px)<input type="number" min="0" max="8192" step="1" value={minWidth}
      onChange={(event) => setMinWidth(Number(event.target.value))} /></label>
    <label>Largura máxima (px)<input type="number" min="1" max="8192" step="1" value={maxWidth}
      onChange={(event) => setMaxWidth(Number(event.target.value))} /></label>
    <label>Orientação
      <select value={orientation} onChange={(event) => setOrientation(event.target.value as UiResponsiveRule["orientation"])}>
        <option value="any">Qualquer</option><option value="portrait">Retrato</option><option value="landscape">Paisagem</option>
      </select>
    </label>
    <label>Propriedade
      <select aria-label="Propriedade responsiva" value={ruleProperty} onChange={(event) => changeProperty(event.target.value as AdaptiveProperty)}>
        {ADAPTIVE_PROPERTIES.filter((name) => selected && supportedResponsiveProperty(selected.className, name))
          .map((name) => <option value={name} key={name}>{name}</option>)}
      </select>
    </label>
    {dimension ? <div className="roforge-responsive-dimensions">
      {(["x", "y"] as const).map((axis) => <fieldset key={axis}>
        <legend>{axis.toUpperCase()}</legend>
        {(["scale", "offset"] as const).map((part) => <label key={part}>
          {part === "scale" ? "Scale" : "Offset"}
          <input aria-label={"Regra " + ruleProperty + " " + axis.toUpperCase() + " " + part}
            type="number" step="any" value={dimension[axis][part]}
            onChange={(event) => updateDimension(axis, part, event.target.value)} />
        </label>)}
      </fieldset>)}
    </div> : null}
    {ruleProperty === "AnchorPoint" && anchor ? <div className="roforge-responsive-dimensions">
      {(["x", "y"] as const).map((axis) => <label key={axis}>AnchorPoint {axis.toUpperCase()}
        <input type="number" min="0" max="1" step="0.05" value={anchor[axis]}
          onChange={(event) => {
            const value = Number(event.target.value);
            if (!Number.isFinite(value)) return;
            setDraft({ AnchorPoint: { ...anchor, [axis]: value } });
          }} />
      </label>)}
    </div> : null}
    {ruleProperty === "Visible" ? <label>
      <input type="checkbox" checked={draft.Visible ?? true}
        onChange={(event) => setDraft({ Visible: event.target.checked })} /> Visível neste breakpoint
    </label> : null}
    {feedback ? <p role="status" className="roforge-inspector-description">{feedback}</p> : null}
    <div className="roforge-composition-inline">
      <button type="button" disabled={!selected || selected.className === "ScreenGui"} onClick={save}>
        {editIndex === null ? "Adicionar breakpoint" : "Atualizar breakpoint"}
      </button>
      {editIndex !== null ? <button type="button" onClick={() => {
        setEditIndex(null); setDraft(initialRuleProperties(selected, ruleProperty)); setFeedback("");
      }}>Cancelar edição</button> : null}
    </div>
    {selectedRules.map(({ rule, index }) => <div className="roforge-motion-action" key={index}>
      <strong>{rule.minWidth}–{rule.maxWidth}px · {rule.orientation}</strong>
      <small>{Object.entries(rule.properties).map(([name, value]) =>
        name + (typeof value === "boolean" ? ": " + String(value) : "")).join(", ")}</small>
      <div>
        <button type="button" onClick={() => edit(rule, index)}>Editar</button>
        <button type="button" onClick={() => {
          onCommit({ ...document, responsive: document.responsive?.filter((_, i) => i !== index) });
          setEditIndex(null); setFeedback("Breakpoint removido.");
        }}>Remover</button>
      </div>
    </div>)}
  </div>;
}
