"use client";
import {FloatingField} from "@/components/ui/floating-field";

import { useState } from "react";
import type { UiMotionAction } from "@/lib/ui/schema";
import { MOTION_EASINGS, MOTION_DIRECTIONS } from "@/lib/ui/motion-engine";

type Props = {
  action: UiMotionAction;
  onChange: (action: UiMotionAction) => void;
  onPreview: () => void;
  onResetPreview: () => void;
  progress: number;
  setProgress: (value: number) => void;
  sourceValue: number;
};

export function MotionTimeline({ action, onChange, onPreview, onResetPreview, progress, setProgress, sourceValue }: Props) {
  const [selectedKeyframe, setSelectedKeyframe] = useState(0);
  const points = action.keyframes ?? [{ time: 0, value: sourceValue }, { time: 1, value: action.value }];
  const selected = points[Math.min(selectedKeyframe, points.length - 1)];
  const transparency = ["BackgroundTransparency", "TextTransparency", "ImageTransparency", "StrokeTransparency", "Opacity"].includes(action.property);
  const minimum = transparency || action.property === "Scale" || action.property === "StrokeThickness" ? 0 : -360;
  const maximum = transparency ? 1 : action.property === "Scale" ? 10 : action.property === "StrokeThickness" ? 32 : 360;
  const isKeyframes = !action.mode || action.mode === "keyframes";
  const changeFrames = (frames: typeof points) => {
    const sorted = [...frames].sort((a, b) => a.time - b.time);
    onChange({ ...action, keyframes: sorted, value: sorted[sorted.length - 1].value });
  };
  return <section className="roforge-motion-timeline" aria-label="Timeline de animação">
    <div className="roforge-section-title">Timeline · keyframes</div>
    {isKeyframes ? <>
    <div className="roforge-motion-timeline-track" role="group" aria-label="Quadros-chave">
      {points.map((point, index) => <button type="button" key={index} className={selectedKeyframe === index ? "active" : ""}
        style={{ left: point.time * 100 + "%" }} aria-label={"Keyframe " + (index + 1) + ", " + Math.round(point.time * 100) + "%"}
        onClick={() => setSelectedKeyframe(index)} title={Math.round(point.time * 100) + "%: " + point.value} />)}
    </div>
    <div className="roforge-composition-inline">
      <FloatingField label="Tempo (0–1)" type="number" min="0" max="1" step="0.05" disabled={selectedKeyframe === 0 || selectedKeyframe >= points.length - 1} value={selected.time} onChange={(event) => {
          const time = Number(event.target.value);
          const prev = points[selectedKeyframe - 1];
          const next = points[selectedKeyframe + 1];
          if (!Number.isFinite(time) || !prev || !next || time <= prev.time || time >= next.time) return;
          changeFrames(points.map((point, index) => index === selectedKeyframe ? { ...point, time } : point));
        }}/>
      <FloatingField label="Valor" type="number" step={transparency ? "0.05" : "1"} min={minimum} max={maximum} value={selected.value} onChange={(event) => {
          const value = Number(event.target.value);
          if (!Number.isFinite(value) || value < minimum || value > maximum) return;
          changeFrames(points.map((point, index) => index === selectedKeyframe ? { ...point, value } : point));
        }}/>
    </div>
    <div className="roforge-composition-inline">
      <button type="button" disabled={points.length >= 16} onClick={() => {
        const nextTime = points.findIndex((item, index) => index > 0 && item.time - points[index - 1].time > 0.01);
        if (nextTime < 1) return;
        const before = points[nextTime - 1], after = points[nextTime];
        changeFrames([...points, { time: (before.time + after.time) / 2, value: (before.value + after.value) / 2 }]);
        setSelectedKeyframe(nextTime);
      }}>+ Keyframe</button>
      <button type="button" disabled={selectedKeyframe === 0 || selectedKeyframe >= points.length - 1}
        onClick={() => { changeFrames(points.filter((_, index) => index !== selectedKeyframe)); setSelectedKeyframe(0); }}>Remover</button>
    </div>
    </> : <p className="roforge-inspector-description">Este modo usa a função matemática nativa do preset. O tempo controla um ciclo completo; não necessita keyframes.</p>}
    <label>Modo<select aria-label="Modo de motion" value={action.mode ?? "keyframes"} onChange={(event) => onChange({ ...action, mode: event.target.value as UiMotionAction["mode"], keyframes: undefined, preset: undefined })}>
      <option value="keyframes">Keyframes</option><option value="loop">Loop procedural</option>
      <option value="pointer">Cursor dinâmico</option><option value="orbit">Órbita</option><option value="shine">Brilho direcional</option>
    </select></label>
    <label>Repetir <input aria-label="Repetir animação" type="checkbox" checked={action.repeat ?? false} onChange={(event) => onChange({ ...action, repeat: event.target.checked })} /></label>
    {action.mode === "loop" ? <label>Forma de onda<select value={action.settings?.wave ?? "sine"} onChange={(event) => onChange({ ...action, settings: { ...action.settings, wave: event.target.value as "sine" | "saw" | "bounce" | "heartbeat" } })}>
      <option value="sine">Senoidal</option><option value="saw">Progressiva</option><option value="bounce">Bounce</option><option value="heartbeat">Heartbeat</option>
    </select></label> : null}
    {action.mode === "pointer" ? <>
      <FloatingField label="Força" aria-label="Força de atração" type="number" min="-2" max="2" step="0.05" value={action.settings?.strength ?? 0.65} onChange={(event) => onChange({ ...action, settings: { ...action.settings, strength: Number(event.target.value) } })}/>
      <FloatingField label="Raio (px)" aria-label="Raio de influência" type="number" min="1" max="2000" value={action.settings?.radius ?? 140} onChange={(event) => onChange({ ...action, settings: { ...action.settings, radius: Number(event.target.value) } })}/>
      <label>Resposta <input aria-label="Velocidade de resposta" type="range" min="0.01" max="1" step="0.01" value={action.settings?.speed ?? 0.45} onChange={(event) => onChange({ ...action, settings: { ...action.settings, speed: Number(event.target.value) } })} /></label>
    </> : null}
    {action.mode === "shine" ? <>
      <FloatingField label="Ângulo (°)" aria-label="Direção do brilho" type="number" min="-360" max="360" value={action.settings?.angle ?? 35} onChange={(event) => onChange({ ...action, settings: { ...action.settings, angle: Number(event.target.value) } })}/>
      <label>Largura <input aria-label="Largura do brilho" type="range" min="0.01" max="1" step="0.01" value={action.settings?.width ?? 0.18} onChange={(event) => onChange({ ...action, settings: { ...action.settings, width: Number(event.target.value) } })} /></label>
      <label>Opacidade <input aria-label="Intensidade do brilho" type="range" min="0" max="1" step="0.01" value={action.settings?.opacity ?? 0.7} onChange={(event) => onChange({ ...action, settings: { ...action.settings, opacity: Number(event.target.value) } })} /></label>
    </> : null}
    <label>Easing<select aria-label="Easing" value={action.easing ?? "Quad"} onChange={(event) => onChange({ ...action, easing: event.target.value as UiMotionAction["easing"] })}>
      {MOTION_EASINGS.map((option) => <option key={option} value={option}>{option}</option>)}
    </select></label>
    <label>Direção<select aria-label="Direção do easing" value={action.direction ?? "Out"} onChange={(event) => onChange({ ...action, direction: event.target.value as UiMotionAction["direction"] })}>
      {MOTION_DIRECTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
    </select></label>
    <FloatingField label="Atraso (s)" type="number" min="0" max="30" step="0.05" value={action.delay ?? 0} onChange={(event) =>
      onChange({ ...action, delay: Number(event.target.value) })}/>
    <label>Prévia · {Math.round(progress * 100)}%<input aria-label="Posição da prévia" type="range" min="0" max="1" step="0.01" value={progress}
      onChange={(event) => setProgress(Number(event.target.value))} /></label>
    <div className="roforge-composition-inline">
      <button type="button" onClick={onPreview}>Reproduzir prévia</button>
      <button type="button" onClick={onResetPreview}>Limpar prévia</button>
    </div>
    <p className="roforge-inspector-description">Prévia não destrutiva. A exportação usa o mesmo contrato de tempo, easing e parâmetros no controlador Luau; diferenças de rasterização devem ser verificadas no Studio.</p>
  </section>;
}
