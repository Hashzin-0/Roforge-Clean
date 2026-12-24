import type { UiDocument, UiNode } from "./schema";
import { DEFAULT_GAMEPLAY_CAMERA, DEFAULT_SPATIAL3D } from "./editor3d";

export type StudioExportTarget = "2d" | "3d";

/** Produce an export copy. Changing the target never changes the working document. */
export function studioExportDocument(document: UiDocument, target: StudioExportTarget): UiDocument {
  if (target === "3d") {
    const spatial3d = document.spatial3d ?? {
      ...DEFAULT_SPATIAL3D,
      ...(document.spatialTarget === "hud" ? { position: { x: 0, y: 0, z: 0 } } : {})
    };
    return {
      ...document, spatial3d,
      gameplayCamera: document.gameplayCamera ?? { ...DEFAULT_GAMEPLAY_CAMERA, enabled: true },
      spatialMode: document.spatialParts?.length ? "advanced" : "normal",
      spatialTarget: document.spatialTarget ?? "world"
    };
  }
  const flat: UiDocument = { ...document };
  delete flat.spatial3d;
  delete flat.spatialMode;
  delete flat.spatialTarget;
  delete flat.spatialParts;
  delete flat.gameplayCamera;
  delete flat.hudDistance;
  const ids = new Set<string>();
  const visit = (node: UiNode) => { ids.add(node.id); node.children.forEach(visit); };
  visit(flat.root);
  return {
    ...flat,
    ...(flat.motion ? { motion: flat.motion.filter(action => ids.has(action.nodeId)) } : {}),
    ...(flat.responsive ? { responsive: flat.responsive.filter(rule => ids.has(rule.nodeId)) } : {}),
    ...(flat.interactions ? { interactions: flat.interactions.filter(action => ids.has(action.nodeId) && ids.has(action.targetId)) } : {})
  };
}
