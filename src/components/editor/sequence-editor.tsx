"use client";

import { Plus, Trash2 } from "lucide-react";
import type { RobloxPropertyValue } from "@/lib/ui/roblox-values";

type SequenceValue = Extract<RobloxPropertyValue, { type: "ColorSequence" | "NumberSequence" }>;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function SequencePropertyEditor({ value, onChange }: {
  value: SequenceValue;
  onChange: (value: SequenceValue) => void;
}) {
  if (value.type === "ColorSequence") {
    const updateStop = (index: number, patch: Partial<(typeof value.keypoints)[number]>) => {
      const keypoints = value.keypoints.map((point, pointIndex) => pointIndex === index ? { ...point, ...patch } : point);
      onChange({ type: "ColorSequence", keypoints });
    };
    const addStop = () => {
      if (value.keypoints.length >= 20) return;
      let gapIndex = 0, largestGap = 0;
      for (let index = 0; index < value.keypoints.length - 1; index += 1) {
        const gap = value.keypoints[index + 1].time - value.keypoints[index].time;
        if (gap > largestGap) { largestGap = gap; gapIndex = index; }
      }
      const a = value.keypoints[gapIndex], b = value.keypoints[gapIndex + 1];
      const mix = (left: number, right: number) => (left + right) / 2;
      const keypoints = [...value.keypoints, {
        time: (a.time + b.time) / 2,
        color: { r: mix(a.color.r, b.color.r), g: mix(a.color.g, b.color.g), b: mix(a.color.b, b.color.b) }
      }].sort((left, right) => left.time - right.time);
      onChange({ type: "ColorSequence", keypoints });
    };
    return <div className="roforge-sequence-editor">
      {value.keypoints.map((point, index) => (
        <div className="roforge-sequence-stop" key={index}>
          <input type="color" aria-label={"Cor do ponto " + (index + 1)}
            value={"#" + [point.color.r, point.color.g, point.color.b].map((channel) => Math.round(channel * 255).toString(16).padStart(2, "0")).join("")}
            onChange={(event) => {
              const hex = event.target.value.slice(1);
              updateStop(index, { color: { r: parseInt(hex.slice(0, 2), 16) / 255, g: parseInt(hex.slice(2, 4), 16) / 255, b: parseInt(hex.slice(4, 6), 16) / 255 } });
            }} />
          <input type="range" min={index === 0 ? 0 : value.keypoints[index - 1].time + 0.01}
            max={index === value.keypoints.length - 1 ? 1 : value.keypoints[index + 1].time - 0.01}
            step="0.01" value={point.time} disabled={index === 0 || index === value.keypoints.length - 1}
            aria-label={"Posição do ponto " + (index + 1)} onChange={(event) => updateStop(index, { time: Number(event.target.value) })} />
          <span>{Math.round(point.time * 100)}%</span>
          <button type="button" title="Remover ponto" disabled={index === 0 || index === value.keypoints.length - 1}
            onClick={() => onChange({ type: "ColorSequence", keypoints: value.keypoints.filter((_, pointIndex) => pointIndex !== index) })}><Trash2 size={11} /></button>
        </div>
      ))}
      <button type="button" className="roforge-sequence-add" disabled={value.keypoints.length >= 20} onClick={addStop}><Plus size={12} /> Adicionar cor</button>
    </div>;
  }

  const updateStop = (index: number, patch: Partial<(typeof value.keypoints)[number]>) => {
    const keypoints = value.keypoints.map((point, pointIndex) => pointIndex === index ? { ...point, ...patch } : point);
    onChange({ type: "NumberSequence", keypoints });
  };
  const addStop = () => {
    if (value.keypoints.length >= 20) return;
    let gapIndex = 0, largestGap = 0;
    for (let index = 0; index < value.keypoints.length - 1; index += 1) {
      const gap = value.keypoints[index + 1].time - value.keypoints[index].time;
      if (gap > largestGap) { largestGap = gap; gapIndex = index; }
    }
    const a = value.keypoints[gapIndex], b = value.keypoints[gapIndex + 1];
    const keypoints = [...value.keypoints, {
      time: (a.time + b.time) / 2, value: (a.value + b.value) / 2, envelope: (a.envelope + b.envelope) / 2
    }].sort((left, right) => left.time - right.time);
    onChange({ type: "NumberSequence", keypoints });
  };
  return <div className="roforge-sequence-editor">
    {value.keypoints.map((point, index) => (
      <div className="roforge-sequence-stop roforge-number-stop" key={index}>
        <span>{Math.round(point.time * 100)}%</span>
        <input type="range" min="0" max="1" step="0.01" value={clamp(point.value, 0, 1)}
          aria-label={"Valor do ponto " + (index + 1)} onChange={(event) => updateStop(index, { value: Number(event.target.value) })} />
        <span>{Math.round(point.value * 100)}%</span>
        <button type="button" title="Remover ponto" disabled={index === 0 || index === value.keypoints.length - 1}
          onClick={() => onChange({ type: "NumberSequence", keypoints: value.keypoints.filter((_, pointIndex) => pointIndex !== index) })}><Trash2 size={11} /></button>
      </div>
    ))}
    <button type="button" className="roforge-sequence-add" disabled={value.keypoints.length >= 20} onClick={addStop}><Plus size={12} /> Adicionar ponto</button>
  </div>;
}
