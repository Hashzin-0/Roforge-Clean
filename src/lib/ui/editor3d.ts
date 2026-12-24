import type { UiSpatial3D, UiSpatialPart, UiGameplayCamera } from "./schema";
import { createNodeForClass } from "./editor-document";

export const DEFAULT_SPATIAL3D: UiSpatial3D = {
  partName: "PanelPart",
  face: "Front",
  position: { x: 0, y: 4, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  size: { x: 12, y: 6.75, z: 0.5 },
  pixelsPerStud: 80,
  anchored: true,
  canCollide: false,
  transparency: 0,
  alwaysOnTop: false,
  lightInfluence: 0
};

export function surfaceDimensions(config: UiSpatial3D): { width: number; height: number; studsWidth: number; studsHeight: number } {
  const { x, y, z } = config.size;
  const isSide = config.face === "Left" || config.face === "Right";
  const isTop = config.face === "Top" || config.face === "Bottom";
  const studsWidth = isSide ? z : x;
  const studsHeight = isTop ? z : y;
  return {
    studsWidth, studsHeight,
    width: Math.max(1, Math.round(studsWidth * config.pixelsPerStud)),
    height: Math.max(1, Math.round(studsHeight * config.pixelsPerStud))
  };
}

export const SURFACE_FACES = ["Front", "Back", "Left", "Right", "Top", "Bottom"] as const;

export function faceTransform(config: UiSpatial3D, scale: number): string {
  const half = (axis: "x" | "y" | "z") => config.size[axis] * scale / 2;
  switch (config.face) {
    case "Front": return "translateZ(" + half("z") + "px)";
    case "Back": return "rotateY(180deg) translateZ(" + half("z") + "px)";
    case "Right": return "rotateY(90deg) translateZ(" + half("x") + "px)";
    case "Left": return "rotateY(-90deg) translateZ(" + half("x") + "px)";
    case "Top": return "rotateX(-90deg) translateZ(" + half("y") + "px)";
    case "Bottom": return "rotateX(90deg) translateZ(" + half("y") + "px)";
  }
}


export const DEFAULT_GAMEPLAY_CAMERA: UiGameplayCamera = {
  enabled: false,
  offset: { x: 0, y: 0, z: 16 },
  rotation: { x: 0, y: 0, z: 0 },
  fieldOfView: 70,
  transition: 0.45,
  parallax: { enabled: true, intensity: 0.7, smoothing: 0.16, speed: 1 },
  tilt: { enabled: false, intensity: 0.4, smoothing: 0.18, speed: 1 },
  idleSway: { enabled: false, intensity: 0.1, smoothing: 0.2, speed: 0.7 },
  clickImpulse: { enabled: false, intensity: 0.2, smoothing: 0.15, speed: 2 },
  dynamicFov: { enabled: false, intensity: 1, smoothing: 0.2, speed: 1 }
};

export function createSpatialPart(index: number, position = { x: 0, y: 1, z: -0.8 }): UiSpatialPart {
  return {
    id: "part-" + index,
    name: "ReliefPart" + index,
    position,
    rotation: { x: 0, y: 0, z: 0 },
    size: { x: 7, y: 1.35, z: 0.32 },
    face: "Front",
    pixelsPerStud: 80,
    anchored: true,
    canCollide: false,
    transparency: 0,
    alwaysOnTop: false,
    lightInfluence: 0,
    color: "#69865b",
    label: "BANNER " + index,
    nodes: [{ ...createNodeForClass("TextLabel", "spatial-text-" + index), name: "BannerText",
      properties: { ...createNodeForClass("TextLabel", "unused").properties, Text: "BANNER " + index,
        BackgroundTransparency: 1, TextScaled: true, TextWrapped: true,
        Position: { type: "UDim2", x: { scale: 0.05, offset: 0 }, y: { scale: 0.12, offset: 0 } },
        Size: { type: "UDim2", x: { scale: 0.9, offset: 0 }, y: { scale: 0.76, offset: 0 } } } }]
  };
}

/** Secondary Part offsets are expressed in the primary Part local coordinate system. */
export function rotateSpatialOffset(offset: { x: number; y: number; z: number },
  rotation: { x: number; y: number; z: number }): { x: number; y: number; z: number } {
  const rx = rotation.x * Math.PI / 180, ry = rotation.y * Math.PI / 180, rz = rotation.z * Math.PI / 180;
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(rx), Math.cos(rx), Math.sin(ry), Math.cos(ry), Math.sin(rz), Math.cos(rz)];
  const x = offset.x, y = offset.y, z = offset.z;
  // Rx -> Ry -> Rz; exported Roblox CFrame uses the same order.
  const ax = x, ay = cx * y - sx * z, az = sx * y + cx * z;
  const bx = cy * ax + sy * az, by = ay, bz = -sy * ax + cy * az;
  return { x: cz * bx - sz * by, y: sz * bx + cz * by, z: bz };
}

export function spatialWorldPosition(primary: UiSpatial3D, child: UiSpatialPart) {
  const offset = rotateSpatialOffset(child.position, primary.rotation);
  return { x: primary.position.x + offset.x, y: primary.position.y + offset.y, z: primary.position.z + offset.z };
}

export function clampSpatialSize(value: number): number {
  // Maximum SurfaceGui resolution remains 4096 px; the physical Z thickness is handled independently.
  return Math.min(512, Math.max(0.05, Math.round(value * 20) / 20));
}
