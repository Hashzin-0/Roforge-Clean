import type { UiMotionAction } from "./schema";

type Trigger = UiMotionAction["trigger"];
type Property = UiMotionAction["property"];
type Mode = NonNullable<UiMotionAction["mode"]>;
type Settings = NonNullable<UiMotionAction["settings"]>;

export type MotionPreset = {
  id: string;
  label: string;
  category: "Cursor" | "Luz" | "Contínuo" | "Entrada" | "Saída" | "Interação";
  mode: Mode;
  property: Property;
  trigger: Trigger;
  duration: number;
  value: number;
  keyframes?: { time: number; value: number }[];
  settings?: Settings;
  repeat?: boolean;
};

const tween = (id: string, label: string, category: MotionPreset["category"], property: Property,
  value: number, trigger: Trigger = "Auto", duration = 0.55,
  points?: number[]): MotionPreset => ({
    id, label, category, mode: "keyframes", property, trigger, duration, value: points ? points[points.length - 1] : value,
    ...(points ? { keyframes: points.map((v, i) => ({ time: i / (points.length - 1), value: v })) } : {})
  });
const loop = (id: string, label: string, property: Property, amplitude: number,
  duration: number, settings: Settings = {}): MotionPreset =>
  ({ id, label, category: "Contínuo", mode: "loop", property, trigger: "Auto", duration,
    value: amplitude, repeat: true, settings });
const pointer = (id: string, label: string, property: Property, settings: Settings): MotionPreset =>
  ({ id, label, category: "Cursor", mode: "pointer", property, trigger: "PointerMove",
    duration: 0.4, value: 0, repeat: true, settings });
const shine = (id: string, label: string, settings: Settings, duration: number): MotionPreset =>
  ({ id, label, category: "Luz", mode: "shine", property: "BackgroundTransparency",
    trigger: "Auto", duration, value: 0.7, repeat: true, settings });

export const MOTION_PRESETS: MotionPreset[] = [
  pointer("magnetic", "Magnetic · atração", "PositionX", { strength: 0.65, radius: 140, speed: 0.45 }),
  pointer("repel", "Repel · repulsão", "PositionX", { strength: -0.65, radius: 140, speed: 0.45 }),
  pointer("cursor-follow", "Follow Cursor", "PositionX", { strength: 1, radius: 240, speed: 0.8 }),
  pointer("tilt", "Tilt · inclinação", "Rotation", { strength: 0.6, radius: 140, speed: 0.5, angle: 18 }),
  pointer("parallax", "Parallax", "PositionX", { strength: 0.24, radius: 200, speed: 0.3 }),
  pointer("cursor-scale", "Cursor Scale", "Scale", { strength: 0.24, radius: 140, speed: 0.6 }),
  pointer("cursor-drift", "Cursor Drift", "PositionX", { strength: 0.12, radius: 180, speed: 0.2 }),
  shine("shine", "Shine · brilho", { angle: 35, width: 0.18, opacity: 0.7 }, 2),
  shine("shimmer", "Shimmer", { angle: 15, width: 0.28, opacity: 0.4 }, 1.4),
  shine("light-sweep", "Light Sweep", { angle: 65, width: 0.12, opacity: 0.9 }, 2.8),
  shine("reverse-shine", "Reverse Shine", { angle: 145, width: 0.2, opacity: 0.65 }, 1.6),
  shine("soft-sheen", "Soft Sheen", { angle: 90, width: 0.4, opacity: 0.25 }, 3.5),
  tween("glow-pulse", "Glow Pulse", "Luz", "StrokeThickness", 5, "Auto", 1.2, [1, 5, 1]),
  tween("border-flash", "Border Flash", "Luz", "StrokeTransparency", 1, "Activated", 0.6, [1, 0, 1]),
  loop("float", "Float", "PositionY", 9, 2.6),
  loop("bounce", "Bounce", "PositionY", 17, 0.8, { wave: "bounce" }),
  loop("swing", "Swing", "Rotation", 12, 2),
  loop("shake", "Shake", "PositionX", 11, 0.18),
  loop("wobble", "Wobble", "Rotation", 7, 0.65),
  { id: "orbit", label: "Orbit", category: "Contínuo", mode: "orbit", property: "PositionX",
    trigger: "Auto", duration: 3, value: 14, repeat: true },
  loop("pendulum", "Pendulum", "Rotation", 20, 2.8),
  loop("spin", "Spin", "Rotation", 360, 3, { wave: "saw" }),
  loop("breathing", "Breathing", "Scale", 0.055, 3.2),
  loop("heartbeat", "Heartbeat", "Scale", 0.13, 1.1, { wave: "heartbeat" }),
  loop("pulse", "Pulse", "Scale", 0.1, 1.8),
  loop("jitter", "Jitter", "PositionX", 3, 0.12),
  loop("levitate", "Levitate", "PositionY", 18, 4),
  loop("micro-tilt", "Micro Tilt", "Rotation", 3, 4),
  tween("fade-in", "Fade In", "Entrada", "Opacity", 1, "Auto", 0.65, [0, 1]),
  tween("slide-in-left", "Slide In Left", "Entrada", "PositionX", 0, "Auto", 0.55, [-120, 0]),
  tween("slide-in-right", "Slide In Right", "Entrada", "PositionX", 0, "Auto", 0.55, [120, 0]),
  tween("slide-in-top", "Slide In Top", "Entrada", "PositionY", 0, "Auto", 0.55, [-90, 0]),
  tween("slide-in-bottom", "Slide In Bottom", "Entrada", "PositionY", 0, "Auto", 0.55, [90, 0]),
  tween("zoom-in", "Zoom In", "Entrada", "Scale", 1, "Auto", 0.55, [0.4, 1]),
  tween("rotate-in", "Rotate In", "Entrada", "Rotation", 0, "Auto", 0.6, [-45, 0]),
  tween("pop-in", "Pop In", "Entrada", "Scale", 1, "Auto", 0.6, [0.3, 1.16, 1]),
  tween("spring-in", "Spring In", "Entrada", "Scale", 1, "Auto", 0.75, [0.4, 1.25, 0.94, 1]),
  tween("fade-out", "Fade Out", "Saída", "Opacity", 0, "Activated", 0.5, [1, 0]),
  tween("slide-out-left", "Slide Out Left", "Saída", "PositionX", -120, "Activated", 0.55, [0, -120]),
  tween("slide-out-right", "Slide Out Right", "Saída", "PositionX", 120, "Activated", 0.55, [0, 120]),
  tween("slide-out-up", "Slide Out Up", "Saída", "PositionY", -90, "Activated", 0.55, [0, -90]),
  tween("slide-out-down", "Slide Out Down", "Saída", "PositionY", 90, "Activated", 0.55, [0, 90]),
  tween("zoom-out", "Zoom Out", "Saída", "Scale", 0.25, "Activated", 0.55, [1, 0.25]),
  tween("rotate-out", "Rotate Out", "Saída", "Rotation", 90, "Activated", 0.6, [0, 90]),
  tween("shrink-away", "Shrink Away", "Saída", "Scale", 0, "Activated", 0.5, [1, 0]),
  tween("hover-lift", "Hover Lift", "Interação", "PositionY", -12, "MouseEnter", 0.2),
  tween("press-down", "Press Down", "Interação", "Scale", 0.92, "Activated", 0.22, [1, 0.92, 1]),
  tween("elastic-press", "Elastic Press", "Interação", "Scale", 1, "Activated", 0.45, [1, 0.82, 1.13, 1]),
  tween("grow-on-hover", "Grow on Hover", "Interação", "Scale", 1.12, "MouseEnter", 0.2),
  tween("shrink-on-hover", "Shrink on Hover", "Interação", "Scale", 0.9, "MouseEnter", 0.2),
  tween("tap-pop", "Tap Pop", "Interação", "Scale", 1, "Activated", 0.35, [1, 1.2, 1]),
  tween("fade-on-hover", "Fade on Hover", "Interação", "Opacity", 0.5, "MouseEnter", 0.3),
  tween("wiggle-on-hover", "Wiggle on Hover", "Interação", "Rotation", 0, "MouseEnter", 0.5, [0, -10, 10, -5, 0])
];

export function motionPresetById(id: string): MotionPreset | undefined {
  return MOTION_PRESETS.find((preset) => preset.id === id);
}

export function createPresetAction(nodeId: string, id: string): UiMotionAction {
  const preset = motionPresetById(id);
  if (!preset) throw new Error("Preset de motion desconhecido: " + id);
  return {
    nodeId,
    preset: preset.id,
    trigger: preset.trigger,
    mode: preset.mode,
    property: preset.property,
    duration: preset.duration,
    value: preset.value,
    repeat: preset.repeat ?? false,
    ...(preset.settings ? { settings: { ...preset.settings } } : {}),
    ...(preset.keyframes ? { keyframes: preset.keyframes.map((frame) => ({ ...frame })) } : {})
  };
}
