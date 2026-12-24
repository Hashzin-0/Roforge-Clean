import type { UiDocument, UiMotionAction, UiNode } from "./schema";

export const MOTION_PROPERTIES = ["BackgroundTransparency", "ImageTransparency", "TextTransparency", "Rotation", "Scale", "PositionX", "PositionY", "StrokeThickness", "StrokeTransparency", "Opacity"] as const;
export const MOTION_EASINGS = ["Linear", "Sine", "Quad", "Cubic", "Quart", "Quint", "Back", "Bounce", "Elastic"] as const;
export const MOTION_DIRECTIONS = ["In", "Out", "InOut"] as const;
export const MOTION_TRIGGERS = ["Activated", "MouseEnter", "MouseLeave", "Auto", "PointerMove"] as const;

export type MotionProperty = (typeof MOTION_PROPERTIES)[number];
export type MotionKeyframe = { time: number; value: number };
export type MotionSequence = { keyframes: MotionKeyframe[]; duration: number; easing: (typeof MOTION_EASINGS)[number]; direction: (typeof MOTION_DIRECTIONS)[number] };

export function keyframesForAction(action: UiMotionAction, sourceValue: number): MotionKeyframe[] {
  return action.keyframes ?? [{ time: 0, value: sourceValue }, { time: 1, value: action.value }];
}

function easeIn(style: MotionSequence["easing"], x: number): number {
  if (style === "Linear") return x;
  if (style === "Sine") return 1 - Math.cos(x * Math.PI / 2);
  if (style === "Quad") return x * x;
  if (style === "Cubic") return x ** 3;
  if (style === "Quart") return x ** 4;
  if (style === "Quint") return x ** 5;
  if (style === "Back") return 2.70158 * x ** 3 - 1.70158 * x * x;
  if (style === "Bounce") {
    const bounceOut = (value: number): number => {
      if (value < 1 / 2.75) return 7.5625 * value * value;
      if (value < 2 / 2.75) return 7.5625 * (value -= 1.5 / 2.75) * value + 0.75;
      if (value < 2.5 / 2.75) return 7.5625 * (value -= 2.25 / 2.75) * value + 0.9375;
      return 7.5625 * (value -= 2.625 / 2.75) * value + 0.984375;
    };
    return 1 - bounceOut(1 - x);
  }
  return x === 0 ? 0 : x === 1 ? 1 : -(2 ** (10 * x - 10)) * Math.sin((x * 10 - 10.75) * (2 * Math.PI) / 3);
}

function eased(style: MotionSequence["easing"], direction: MotionSequence["direction"], t: number): number {
  const x = Math.min(1, Math.max(0, t));
  if (direction === "In") return easeIn(style, x);
  if (direction === "Out") return 1 - easeIn(style, 1 - x);
  return x < 0.5 ? easeIn(style, x * 2) / 2 : 1 - easeIn(style, (1 - x) * 2) / 2;
}

export function valueAtTime(action: UiMotionAction, progress: number, sourceValue: number): number {
  const points = keyframesForAction(action, sourceValue);
  const p = Math.max(0, Math.min(1, progress));
  if (p <= points[0].time) return points[0].value;
  for (let index = 1; index < points.length; index++) {
    const end = points[index];
    if (p <= end.time) {
      const start = points[index - 1];
      const span = end.time - start.time;
      const position = span > 0 ? (p - start.time) / span : 1;
      return start.value + (end.value - start.value) * eased(action.easing ?? "Quad", action.direction ?? "Out", position);
    }
  }
  return points[points.length - 1].value;
}

export type MotionPreviewValue = Partial<Record<MotionProperty | "ShineProgress" | "ShineAngle" | "ShineWidth" | "ShineOpacity", number>>;
export type MotionPointer = { x: number; y: number };

export function motionSourceValue(node: UiNode, property: MotionProperty): number {
  if (property === "Opacity") return 1;
  if (property === "Scale") {
    const scale = node.children.find((child) => child.className === "UIScale");
    return typeof scale?.properties.Scale === "number" ? scale.properties.Scale : 1;
  }
  if (property === "PositionX" || property === "PositionY") return 0;
  if (property === "StrokeThickness") {
    const stroke = node.children.find((child) => child.className === "UIStroke");
    return typeof stroke?.properties.Thickness === "number" ? stroke.properties.Thickness : 1;
  }
  if (property === "StrokeTransparency") {
    const stroke = node.children.find((child) => child.className === "UIStroke");
    return typeof stroke?.properties.Transparency === "number" ? stroke.properties.Transparency : 0;
  }
  const value = node.properties[property];
  return typeof value === "number" ? value : 0;
}

function waveAtTime(phase: number, wave: string): number {
  if (wave === "saw") return phase;
  if (wave === "bounce") return Math.abs(Math.sin(phase * Math.PI));
  if (wave === "heartbeat") return Math.exp(-(((phase - 0.18) / 0.09) ** 2)) +
    0.5 * Math.exp(-(((phase - 0.39) / 0.07) ** 2));
  return Math.sin(phase * 2 * Math.PI);
}

export function motionValuesAtTime(action: UiMotionAction, progress: number, sourceValue: number,
  pointer: MotionPointer = { x: 0, y: 0 }): MotionPreviewValue {
  const mode = action.mode ?? "keyframes";
  const phase = Math.max(0, Math.min(1, progress));
  if (mode === "shine") return {
    ShineProgress: phase, ShineAngle: action.settings?.angle ?? 35,
    ShineWidth: action.settings?.width ?? 0.18,
    ShineOpacity: action.settings?.opacity ?? 0.7
  };
  if (mode === "pointer") {
    const strength = action.settings?.strength ?? 0.65;
    const radius = action.settings?.radius ?? 140;
    const dx = Math.max(-radius, Math.min(radius, pointer.x));
    const dy = Math.max(-radius, Math.min(radius, pointer.y));
    const falloff = Math.max(0, 1 - Math.max(0, Math.hypot(pointer.x, pointer.y) - radius) / radius);
    if (action.property === "Rotation") return { Rotation: sourceValue + dx / radius * (action.settings?.angle ?? 18) * strength * falloff };
    if (action.property === "Scale") return { Scale: sourceValue + (1 - Math.min(1, Math.hypot(dx, dy) / radius)) * strength * falloff };
    return { PositionX: dx * strength * falloff, PositionY: dy * strength * falloff };
  }
  if (mode === "orbit") return {
    PositionX: Math.cos(phase * 2 * Math.PI) * action.value,
    PositionY: Math.sin(phase * 2 * Math.PI) * action.value
  };
  if (mode === "loop") {
    const wave = waveAtTime(phase, action.settings?.wave ?? "sine");
    return { [action.property]: sourceValue + action.value * wave };
  }
  return { [action.property]: valueAtTime(action, phase, sourceValue) };
}

export function motionPreviewOverrides(document: UiDocument, progress: number, actionIndex: number,
  pointer: MotionPointer = { x: 0, y: 0 }): Map<string, MotionPreviewValue> {
  const result = new Map<string, MotionPreviewValue>();
  const action = document.motion?.[actionIndex];
  if (!action) return result;
  const node = findPreviewNode(document.root, action.nodeId);
  if (!node) return result;
  result.set(action.nodeId, motionValuesAtTime(action, progress, motionSourceValue(node, action.property), pointer));
  return result;
}
function findPreviewNode(node: UiNode, id: string): UiNode | undefined {
  return node.id === id ? node : node.children.map((child) => findPreviewNode(child, id)).find(Boolean);
}
