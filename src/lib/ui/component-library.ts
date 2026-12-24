import { addChild, cloneNodeWithFreshIds, findNode, updateNode } from "./editor-document";
import { components, getComponentProperties } from "@/lib/registry/components";
import type { UiComponentDefinition, UiDocument, UiNode } from "./schema";

function removeRef(node: UiNode): UiNode {
  const editorData = { ...node.editorData };
  delete editorData.componentRef;
  return { ...node, editorData: Object.keys(editorData).length ? editorData : undefined };
}
function nestedRef(node: UiNode, definitionId: string, variantId: string): UiNode {
  return { ...node, editorData: { ...node.editorData, componentRef: { definitionId, variantId } } };
}
export function createReusableComponent(document: UiDocument, nodeId: string, definitionId: string, variantId: string, name: string): UiDocument {
  const selected = findNode(document.root, nodeId);
  if (!selected || nodeId === document.root.id || (document.componentDefinitions ?? []).some((item) => item.id === definitionId)) return document;
  const definition: UiComponentDefinition = { id: definitionId, name, variants: [{ id: variantId, name: "Padrão", root: removeRef(selected) }] };
  const next = updateNode(document, nodeId, (node) => nestedRef(node, definitionId, variantId));
  return { ...next, componentDefinitions: [...(document.componentDefinitions ?? []), definition] };
}
export function saveComponentVariant(document: UiDocument, definitionId: string, nodeId: string, variantId: string, name: string): UiDocument {
  const selected = findNode(document.root, nodeId);
  const definition = document.componentDefinitions?.find((item) => item.id === definitionId);
  if (!selected || !definition || selected.className !== definition.variants[0]?.root.className ||
      definition.variants.some((item) => item.id === variantId)) return document;
  return { ...document, componentDefinitions: document.componentDefinitions?.map((item) =>
    item.id === definitionId ? { ...item, variants: [...item.variants, { id: variantId, name, root: removeRef(selected) }] } : item) };
}
function preserveMatchingIds(template: UiNode, previous: UiNode, createId: () => string): UiNode {
  const clone = cloneNodeWithFreshIds(template, createId);
  const reconcile = (node: UiNode, before: UiNode | undefined): UiNode => ({
    ...node,
    id: before && before.className === node.className ? before.id : node.id,
    children: node.children.map((child, index) => reconcile(child, before?.children[index]))
  });
  return reconcile(clone, previous);
}
function replaceSubtree(node: UiNode, nodeId: string, replacement: UiNode): UiNode {
  if (node.id === nodeId) return replacement;
  return { ...node, children: node.children.map((child) => replaceSubtree(child, nodeId, replacement)) };
}
export function instantiateComponent(document: UiDocument, parentId: string, definitionId: string, variantId: string, createId: () => string): { document: UiDocument; nodeId?: string } {
  const definition = document.componentDefinitions?.find((item) => item.id === definitionId);
  const variant = definition?.variants.find((item) => item.id === variantId);
  const parent = findNode(document.root, parentId);
  const child = components.find((entry) => entry.className === variant?.root.className);
  const parentClass = components.find((entry) => entry.className === parent?.className);
  const compatible = parent?.className === "ScreenGui"
    ? getComponentProperties(variant?.root.className ?? "").some((item) => item.name === "Position")
    : Boolean(child && parent && child.parentClasses.some((kind) => kind === parent.className || parentClass?.inherits?.includes(kind)));
  if (!variant || !parent || !compatible) return { document };
  const clone = nestedRef(cloneNodeWithFreshIds(variant.root, createId), definitionId, variantId);
  const next = addChild(document, parentId, clone);
  return { document: next, nodeId: clone.id };
}
export function switchComponentVariant(document: UiDocument, nodeId: string, variantId: string, createId: () => string): UiDocument {
  const previous = findNode(document.root, nodeId);
  const definitionId = previous?.editorData?.componentRef?.definitionId;
  const definition = document.componentDefinitions?.find((item) => item.id === definitionId);
  const variant = definition?.variants.find((item) => item.id === variantId);
  if (!previous || !variant || previous.className !== variant.root.className) return document;
  const clone = nestedRef(preserveMatchingIds(variant.root, previous, createId), definition!.id, variantId);
  // A posição do componente na tela pertence à instância e não à variante.
  if (previous.properties.Position) clone.properties.Position = previous.properties.Position;
  return { ...document, root: replaceSubtree(document.root, nodeId, clone) };
}
export function updateComponentVariantFromInstance(document: UiDocument, nodeId: string, createId: () => string): UiDocument {
  const selected = findNode(document.root, nodeId);
  const ref = selected?.editorData?.componentRef;
  if (!selected || !ref) return document;
  const definition = document.componentDefinitions?.find((item) => item.id === ref.definitionId);
  if (!definition || !definition.variants.some((item) => item.id === ref.variantId)) return document;
  const template = removeRef(selected);
  const updateInstances = (node: UiNode): UiNode => {
    const belongs = node.editorData?.componentRef?.definitionId === ref.definitionId &&
      node.editorData.componentRef.variantId === ref.variantId && node.id !== nodeId;
    if (belongs) {
      const copy = nestedRef(preserveMatchingIds(template, node, createId), ref.definitionId, ref.variantId);
      if (node.properties.Position) copy.properties.Position = node.properties.Position;
      return copy;
    }
    return { ...node, children: node.children.map(updateInstances) };
  };
  return {
    ...document,
    componentDefinitions: document.componentDefinitions?.map((item) => item.id !== ref.definitionId ? item : {
      ...item, variants: item.variants.map((variant) => variant.id === ref.variantId ? { ...variant, root: template } : variant)
    }),
    root: updateInstances(document.root)
  };
}
export function detachComponent(document: UiDocument, nodeId: string): UiDocument {
  return updateNode(document, nodeId, removeRef);
}
