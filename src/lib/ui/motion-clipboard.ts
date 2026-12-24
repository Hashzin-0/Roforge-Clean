import type { UiMotionAction, UiNode } from "./schema";

// Preserve behavioral actions when a subtree is copied or duplicated with new IDs.
// Mapping by recursive structural position works with cloneNodeWithFreshIds.
export function remapMotionActions(sources: UiNode[], copies: UiNode[], actions: UiMotionAction[]): UiMotionAction[] {
  const idMap = new Map<string, string>();
  const walk = (source: UiNode, copy: UiNode) => {
    idMap.set(source.id, copy.id);
    source.children.forEach((child, index) => {
      if (copy.children[index]) walk(child, copy.children[index]);
    });
  };
  sources.forEach((source, index) => {
    if (copies[index]) walk(source, copies[index]);
  });
  return actions.flatMap((action) => {
    const newId = idMap.get(action.nodeId);
    return newId ? [{ ...action, nodeId: newId }] : [];
  });
}
