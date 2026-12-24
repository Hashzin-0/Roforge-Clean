"use client";

import { useState } from "react";
import type { GraphicAppearance, GraphicFill, GraphicFilter } from "@/lib/ui/graphic-appearance";
import { defaultGraphicAppearance } from "@/lib/ui/graphic-appearance";
import { previewGraphicAppearance, nativeGraphicBackground } from "@/lib/ui/graphic-appearance-preview";
import type { UiDocument, UiNode } from "@/lib/ui/schema";
import { updateNode } from "@/lib/ui/editor-document";
import { GraphicMaskEditor } from "./graphic-mask-editor";

const basicStops = [
  { at: 0, color: "#aecf8f", opacity: 1 },
  { at: 1, color: "#263f35", opacity: 1 }
];
const addFill = (kind: GraphicFill["kind"]): GraphicFill => {
  if (kind === "solid") return { kind, color: "#aecf8f", opacity: 1 };
  if (kind === "linear" || kind === "conic") return { kind, angle: 45, stops: basicStops, opacity: 1 };
  if (kind === "radial") return { kind, centerX: 0.5, centerY: 0.5, stops: basicStops, opacity: 1 };
  return { kind, pattern: "dots", color: "#aecf8f", background: "#263f35", spacing: 12, opacity: 1 };
};
const addFilter = (kind: GraphicFilter["kind"]): GraphicFilter => {
  if (kind === "blur") return { kind, radius: 6 };
  if (kind === "glow") return { kind, color: "#a3ee9f", radius: 12, strength: 0.75 };
  if (kind === "glitch") return { kind, amount: 0.65, bands: 18, seed: 7 };
  if (kind === "bevel") return { kind, depth: 4, highlight: "#ffffff", shadow: "#182c23", angle: 45 };
  return { kind, amount: 0.2, scale: 3 };
};

export function GraphicAppearanceStudio({ document, selected, commit }: {
  document: UiDocument; selected: UiNode; commit: (document: UiDocument) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const appearance = selected.editorData?.graphicAppearance ?? defaultGraphicAppearance();
  const canUseAlphaMask = selected.editorData?.uploadedImage?.mimeType === "image/png";
  const apply = (next: GraphicAppearance) =>
    commit(updateNode(document, selected.id, node => ({
      ...node, editorData: { ...node.editorData, graphicAppearance: next }
    })));
  const updateFill = (index: number, next: GraphicFill) => apply({
    ...appearance, fills: appearance.fills.map((fill, i) => i === index ? next : fill)
  });
  const updateFilter = (index: number, next: GraphicFilter) => apply({
    ...appearance, filters: appearance.filters.map((filter, i) => i === index ? next : filter)
  });
  const move = <T,>(items: T[], index: number, direction: -1 | 1): T[] => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return items;
    const result = [...items];
    [result[target], result[index]] = [result[index], result[target]];
    return result;
  };
  const numberInput = (label: string, value: number, onChange: (value: number) => void,
    min: number, max: number, step = 1) =>
    <label className="flex items-center justify-between gap-2 text-xs">
      <span>{label}</span><input aria-label={label} type="number" min={min} max={max} step={step}
        value={value} className="w-20" onChange={event => onChange(Math.min(max, Math.max(min, Number(event.target.value) || 0)))} />
    </label>;
  const colorInput = (label: string, value: string, onChange: (color: string) => void) =>
    <label className="flex items-center justify-between gap-2 text-xs"><span>{label}</span>
      <input type="color" aria-label={label} value={value} onChange={event => onChange(event.target.value)} />
    </label>;
  const fillRows = (fill: GraphicFill, index: number) => <div className="space-y-2 py-2" key={"fill-" + index}>
    <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
      <span>{index + 1}. {fill.kind}</span>
      <div className="flex gap-1">
        <button type="button" aria-label={"Elevar preenchimento " + (index + 1)} onClick={() => apply({ ...appearance, fills: move(appearance.fills, index, -1) })}>↑</button>
        <button type="button" aria-label={"Baixar preenchimento " + (index + 1)} onClick={() => apply({ ...appearance, fills: move(appearance.fills, index, 1) })}>↓</button>
        <button type="button" aria-label={"Remover preenchimento " + (index + 1)}
          onClick={() => apply({ ...appearance, fills: appearance.fills.filter((_, i) => i !== index) })}>Remover</button>
      </div>
    </div>
    {fill.kind === "solid" ? colorInput("Cor", fill.color, color => updateFill(index, { ...fill, color })) : null}
    {fill.kind === "pattern" ? <>
      <label className="flex items-center justify-between gap-2 text-xs">Padrão
        <select aria-label="Padrão gráfico" value={fill.pattern} onChange={event =>
          updateFill(index, { ...fill, pattern: event.target.value as typeof fill.pattern })}>
          {["dots", "lines", "grid", "checker", "noise"].map(pattern => <option key={pattern}>{pattern}</option>)}
        </select>
      </label>
      {colorInput("Primeiro plano", fill.color, color => updateFill(index, { ...fill, color }))}
      {colorInput("Fundo", fill.background, background => updateFill(index, { ...fill, background }))}
      {numberInput("Espaçamento", fill.spacing, spacing => updateFill(index, { ...fill, spacing }), 2, 64)}
    </> : null}
    {(fill.kind === "linear" || fill.kind === "conic") ?
      numberInput("Ângulo", fill.angle, angle => updateFill(index, { ...fill, angle }), -360, 360) : null}
    {fill.kind === "radial" ? <>
      {numberInput("Centro horizontal", fill.centerX, centerX => updateFill(index, { ...fill, centerX }), 0, 1, 0.01)}
      {numberInput("Centro vertical", fill.centerY, centerY => updateFill(index, { ...fill, centerY }), 0, 1, 0.01)}
    </> : null}
    {fill.kind !== "solid" && fill.kind !== "pattern" ? <>
      {fill.stops.map((stop, stopIndex) => <div key={stopIndex} className="flex items-center gap-1 text-xs">
        <span>{Math.round(stop.at * 100)}%</span>
        <input type="color" aria-label={"Cor do ponto " + (stopIndex + 1)} value={stop.color}
          onChange={event => updateFill(index, { ...fill, stops: fill.stops.map((item, i) =>
            i === stopIndex ? { ...item, color: event.target.value } : item) })} />
        <input type="range" aria-label={"Opacidade do ponto " + (stopIndex + 1)} min="0" max="1" step="0.05" value={stop.opacity}
          onChange={event => updateFill(index, { ...fill, stops: fill.stops.map((item, i) =>
            i === stopIndex ? { ...item, opacity: Number(event.target.value) } : item) })} />
        {stopIndex > 0 && stopIndex < fill.stops.length - 1 ?
          <button type="button" onClick={() => updateFill(index, { ...fill, stops: fill.stops.filter((_, i) => i !== stopIndex) })}>×</button> : null}
      </div>)}
      {fill.stops.length < 12 ? <button type="button" onClick={() => {
        const stops = [...fill.stops];
        const indexToSplit = Math.max(0, Math.floor((stops.length - 1) / 2));
        const left = stops[indexToSplit], right = stops[indexToSplit + 1];
        stops.splice(indexToSplit + 1, 0, { at: (left.at + right.at) / 2, color: left.color, opacity: left.opacity });
        updateFill(index, { ...fill, stops });
      }}>Adicionar ponto de gradiente</button> : null}
    </> : null}
    {numberInput("Opacidade", fill.opacity, opacity => updateFill(index, { ...fill, opacity }), 0, 1, 0.05)}
  </div>;

  const filterRows = (filter: GraphicFilter, index: number) => <div key={"filter-" + index} className="space-y-2 py-2">
    <div className="flex items-center justify-between gap-2 text-xs"><span>{filter.kind}</span>
      <button type="button" onClick={() => apply({ ...appearance, filters: appearance.filters.filter((_, i) => i !== index) })}>Remover</button>
    </div>
    {filter.kind === "blur" ? numberInput("Raio", filter.radius, radius => updateFilter(index, { ...filter, radius }), 0, 48) : null}
    {filter.kind === "glow" ? <>
      {colorInput("Cor do brilho", filter.color, color => updateFilter(index, { ...filter, color }))}
      {numberInput("Raio", filter.radius, radius => updateFilter(index, { ...filter, radius }), 0, 48)}
      {numberInput("Intensidade", filter.strength, strength => updateFilter(index, { ...filter, strength }), 0, 1, 0.05)}
    </> : null}
    {filter.kind === "bevel" ? <>
      {numberInput("Profundidade", filter.depth, depth => updateFilter(index, { ...filter, depth }), 0, 24)}
      {colorInput("Realce", filter.highlight, highlight => updateFilter(index, { ...filter, highlight }))}
      {colorInput("Sombra", filter.shadow, shadow => updateFilter(index, { ...filter, shadow }))}
      {numberInput("Direção", filter.angle, angle => updateFilter(index, { ...filter, angle }), -360, 360)}
    </> : null}
    {filter.kind === "glitch" ? <>
      {numberInput("Intensidade glitch", filter.amount, amount => updateFilter(index, { ...filter, amount }), 0, 1, 0.05)}
      {numberInput("Faixas glitch", filter.bands, bands => updateFilter(index, { ...filter, bands: Math.round(bands) }), 2, 64)}
      {numberInput("Semente glitch", filter.seed, seed => updateFilter(index, { ...filter, seed: Math.round(seed) }), 0, 65535)}
    </> : null}
    {filter.kind === "grain" ? <>
      {numberInput("Intensidade", filter.amount, amount => updateFilter(index, { ...filter, amount }), 0, 1, 0.05)}
      {numberInput("Escala", filter.scale, scale => updateFilter(index, { ...filter, scale }), 1, 32)}
    </> : null}
  </div>;

  return <section className="roforge-inspector-section" aria-label="Composição gráfica">
    <div className="flex items-center justify-between gap-2">
      <strong className="roforge-section-title">Aparência gráfica avançada</strong>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? "Recolher" : "Expandir"}</button>
    </div>
    {expanded ? <>
      <div aria-hidden="true" className="h-10 w-full rounded-sm"
        style={previewGraphicAppearance(appearance, selected.editorData?.uploadedImage?.dataUrl, nativeGraphicBackground(selected))} />
      <p className="roforge-inspector-description">Camadas não destrutivas; o compilador escolhe propriedades Roblox ou uma textura apenas para o efeito.</p>
      <div className="flex items-center justify-between gap-2">
        <strong className="text-xs">Preenchimentos ({appearance.fills.length}/8)</strong>
        <select aria-label="Adicionar preenchimento gráfico" value="" disabled={appearance.fills.length >= 8}
          onChange={event => { if (event.target.value) apply({ ...appearance, fills: [...appearance.fills, addFill(event.target.value as GraphicFill["kind"])] }); }}>
          <option value="">Adicionar…</option>
          <option value="solid">Cor sólida</option><option value="linear">Linear</option>
          <option value="radial">Radial</option><option value="conic">Cônico</option><option value="pattern">Padrão</option>
        </select>
      </div>
      <div className="divide-y divide-white/10">{appearance.fills.map(fillRows)}</div>
      <div className="flex items-center justify-between gap-2">
        <strong className="text-xs">Filtros ({appearance.filters.length}/8)</strong>
        <select aria-label="Adicionar filtro gráfico" value="" disabled={appearance.filters.length >= 8}
          onChange={event => { if (event.target.value) apply({ ...appearance, filters: [...appearance.filters, addFilter(event.target.value as GraphicFilter["kind"])] }); }}>
          <option value="">Adicionar…</option><option value="blur">Desfoque</option>
          <option value="glow">Brilho</option><option value="bevel">Relevo</option><option value="grain">Granulação</option><option value="glitch">Glitch RGB</option>
        </select>
      </div>
      <div className="divide-y divide-white/10">{appearance.filters.map(filterRows)}</div>
      {numberInput("Opacidade da aparência", appearance.opacity, opacity => apply({ ...appearance, opacity }), 0, 1, 0.05)}
      <label className="flex items-center justify-between gap-2 text-xs">Mesclagem
        <select value={appearance.blendMode} aria-label="Modo de mesclagem"
          onChange={event => apply({ ...appearance, blendMode: event.target.value as GraphicAppearance["blendMode"] })}>
          {["normal", "multiply", "screen", "overlay", "darken", "lighten"].map(mode => <option key={mode}>{mode}</option>)}
        </select>
      </label>
      <label className="flex items-center justify-between gap-2 text-xs">Máscara
        <select value={appearance.mask} aria-label="Máscara de aparência"
          onChange={event => apply({ ...appearance, mask: event.target.value as GraphicAppearance["mask"] })}>
          <option value="none">Nenhuma</option><option value="shape">Máscara vetorial</option><option value="alpha" disabled={!canUseAlphaMask}>Canal alfa do PNG importado</option>
        </select>
      </label>
      {appearance.mask === "alpha" ? <p className="roforge-inspector-description" role="status">
        {canUseAlphaMask ? "A transparência do PNG importado será aplicada como máscara ao efeito, sem rasterizar o texto ou botão." :
          "Máscara alfa indisponível: importe primeiro uma imagem PNG transparente neste elemento."}
      </p> : null}
      {appearance.mask === "shape" ? <div className="space-y-2">
        <p className="roforge-inspector-description">Máscara vetorial: recorte preciso por contornos, editável e com furos.</p>
        <button type="button" onClick={() => apply({ ...appearance,
          maskPath: { points: [
            { x: 0.1, y: 0.1 }, { x: 0.9, y: 0.1 }, { x: 0.9, y: 0.9 }, { x: 0.1, y: 0.9 }
          ], contours: [] }
        })}>Criar máscara retangular</button>
        {appearance.maskPath ? <>
          <GraphicMaskEditor path={appearance.maskPath} onChange={maskPath => apply({ ...appearance, maskPath })} />
          <button type="button" onClick={() => apply({ ...appearance, maskPath: undefined })}>Limpar contornos da máscara</button>
          {appearance.maskPath.points.map((point, index) => <div key={index} className="flex items-center gap-1 text-xs">
            <span>P{index+1}</span>
            <input aria-label={"Máscara X " + (index+1)} type="number" min="0" max="1" step=".01"
              className="w-16" value={point.x} onChange={event => apply({ ...appearance, maskPath: {
                ...appearance.maskPath!, points: appearance.maskPath!.points.map((p,i) => i === index
                  ? { ...p, x: Math.min(1,Math.max(0,Number(event.target.value)||0)) } : p) } })} />
            <input aria-label={"Máscara Y " + (index+1)} type="number" min="0" max="1" step=".01"
              className="w-16" value={point.y} onChange={event => apply({ ...appearance, maskPath: {
                ...appearance.maskPath!, points: appearance.maskPath!.points.map((p,i) => i === index
                  ? { ...p, y: Math.min(1,Math.max(0,Number(event.target.value)||0)) } : p) } })} />
          </div>)}
          <button type="button" onClick={() => {
            const path = appearance.maskPath!;
            const inner = [
              { x: .35, y: .35 }, { x: .65, y: .35 }, { x: .65, y: .65 }, { x: .35, y: .65 }
            ];
            apply({ ...appearance, maskPath: { ...path, contours: [...path.contours, inner].slice(0,32) } });
          }} disabled={appearance.maskPath.contours.length >= 32}>Adicionar furo interno</button>
          {appearance.maskPath.contours.map((loop,i) => <details key={i} className="space-y-2">
            <summary>Contorno interno {i+1} ({loop.length} pontos)</summary>
            <button type="button" onClick={() => apply({ ...appearance, maskPath: { ...appearance.maskPath!,
              contours: appearance.maskPath!.contours.filter((_,j)=>i!==j) } })}>
              Remover contorno
            </button>
            {loop.map((point,j) => <div key={j} className="flex items-center gap-1 text-xs">
              <span>P{j+1}</span>
              {(["x","y"] as const).map(axis => <input key={axis} type="number" min="0" max="1" step=".01"
                aria-label={`Contorno ${i+1} ponto ${j+1} ${axis.toUpperCase()}`} className="w-16"
                value={point[axis]} onChange={event => apply({ ...appearance, maskPath: { ...appearance.maskPath!,
                  contours: appearance.maskPath!.contours.map((existing,k) => k !== i ? existing :
                    existing.map((p,l) => l === j ? { ...p, [axis]: Math.max(0,Math.min(1,Number(event.target.value)||0)) } : p))
                } })} />)}
            </div>)}
          </details>)}
        </> : null}
      </div> : null}
      <label className="flex items-center justify-between gap-2 text-xs">Recortar conteúdo
        <input type="checkbox" checked={appearance.clipChildren}
          onChange={event => apply({ ...appearance, clipChildren: event.target.checked })} />
      </label>
      <button type="button" onClick={() => apply(defaultGraphicAppearance())}>Redefinir aparência</button>
    </> : null}
  </section>;
}
