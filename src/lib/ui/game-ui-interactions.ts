import type { UiDocument, UiInteractionAction, UiNode } from "./schema";

export type UiPreviewPatch = { Visible?: boolean; Text?: string };
export type UiPreviewPatches = ReadonlyMap<string, UiPreviewPatch>;

function findNodeById(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children) {
    const result = findNodeById(child, id);
    if (result) return result;
  }
  return undefined;
}

export function applyUiInteractions(
  document: UiDocument, patches: UiPreviewPatches, sourceId: string
): Map<string, UiPreviewPatch> {
  const result = new Map(patches);
  for (const action of document.interactions ?? []) {
    if (action.nodeId !== sourceId) continue;
    const target = findNodeById(document.root, action.targetId);
    if (!target) continue;
    const current = result.get(action.targetId) ?? {};
    const visible = current.Visible ?? (typeof target.properties.Visible === "boolean" ? target.properties.Visible : true);
    const patch: UiPreviewPatch = action.kind === "show" ? { Visible: true }
      : action.kind === "hide" ? { Visible: false }
      : action.kind === "toggleVisible" ? { Visible: !visible }
      : { Text: action.text ?? "" };
    result.set(action.targetId, { ...current, ...patch });
  }
  return result;
}

// The web preview is ephemeral; the UiDocument remains the only persisted source of truth.
export function overlayUiInteractions(node: UiNode, patches: UiPreviewPatches): UiNode {
  const patch = patches.get(node.id);
  return {
    ...node,
    properties: patch ? { ...node.properties, ...patch } : node.properties,
    children: node.children.map((child) => overlayUiInteractions(child, patches))
  };
}

export function remapUiInteractions(
  sourceNodes: UiNode[], destinationNodes: UiNode[], actions: UiInteractionAction[]
): UiInteractionAction[] {
  const mapping = new Map<string, string>();
  const walk = (source: UiNode, destination: UiNode): void => {
    mapping.set(source.id, destination.id);
    for (let i = 0; i < source.children.length; i++) {
      if (destination.children[i]) walk(source.children[i], destination.children[i]);
    }
  };
  sourceNodes.forEach((node, index) => {
    if (destinationNodes[index]) walk(node, destinationNodes[index]);
  });
  return actions.flatMap((action) => {
    const nodeId = mapping.get(action.nodeId), targetId = mapping.get(action.targetId);
    return nodeId && targetId ? [{ ...action, nodeId, targetId }] : [];
  });
}
