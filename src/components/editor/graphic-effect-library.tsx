"use client";

import { useMemo, useState } from "react";
import { GRAPHIC_EFFECT_PRESETS, applyGraphicEffectPreset } from "@/lib/ui/graphic-effect-presets";
import { fillCss } from "@/lib/ui/graphic-appearance-preview";
import type { GraphicAppearance } from "@/lib/ui/graphic-appearance";

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const PAGE_SIZE = 12;
const families = Array.from(new Set(GRAPHIC_EFFECT_PRESETS.map(preset => preset.family)));

export function GraphicEffectLibrary({ appearance, onApply }: {
  appearance?: GraphicAppearance; onApply: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const filtered = useMemo(() => {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    return GRAPHIC_EFFECT_PRESETS.filter(preset => (!family || preset.family === family) &&
      terms.every(term => normalize(preset.label + " " + preset.family + " " + preset.id).includes(term)));
  }, [query, family]);
  const current = appearance ? JSON.stringify([appearance.fills, appearance.filters]) : "";
  return <div className="space-y-2">
    <div className="roforge-section-title">Biblioteca de efeitos · {GRAPHIC_EFFECT_PRESETS.length}</div>
    <p className="roforge-inspector-description">Escolha um acabamento para o fundo. Aplicar substitui os preenchimentos e filtros atuais.</p>
    <input type="search" aria-label="Buscar efeitos" placeholder="Buscar efeito..." value={query}
      onChange={event => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} />
    <select aria-label="Categoria de efeitos" value={family}
      onChange={event => { setFamily(event.target.value); setLimit(PAGE_SIZE); }}>
      <option value="">Todas as categorias</option>
      {families.map(item => <option key={item} value={item}>{item}</option>)}
    </select>
    <p className="roforge-inspector-description" aria-live="polite">{Math.min(limit, filtered.length)} de {filtered.length} efeitos</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))", gap: 6 }}>
      {filtered.slice(0, limit).map(preset => {
        const normalized = applyGraphicEffectPreset(undefined, preset.id);
        const active = current === JSON.stringify([normalized.fills, normalized.filters]);
        return <button type="button" key={preset.id} aria-pressed={active} title={preset.family + " · " + preset.label}
          onClick={() => onApply(preset.id)} style={{ textAlign: "left", minWidth: 0 }}>
          <span aria-hidden="true" style={{ display: "block", height: 30, borderRadius: 4,
            background: preset.fills.map(fillCss).join(","), border: active ? "2px solid currentColor" : "1px solid #8886" }} />
          <span style={{ display: "block", fontSize: 11 }}>{preset.label}{active ? " ✓" : ""}</span>
        </button>;
      })}
    </div>
    {filtered.length === 0 ? <p className="roforge-inspector-description">Nenhum efeito encontrado.</p> : null}
    {limit < filtered.length ? <button type="button" onClick={() => setLimit(n => n + PAGE_SIZE)}>Mostrar mais</button> : null}
  </div>;
}
