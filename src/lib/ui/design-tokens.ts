import { components, getComponentProperties } from "@/lib/registry/components";
import { matchesRobloxPropertyType } from "./roblox-values";
import { findNode, updateNode } from "./editor-document";
import type { RobloxPropertyValue } from "./roblox-values";
import type { UiDesignToken, UiDocument, UiNode } from "./schema";

function propertySupported(node: UiNode, property: string, value: RobloxPropertyValue): boolean {
  if (!components.some((entry) => entry.className === node.className)) return false;
  const definition = getComponentProperties(node.className).find((item) => item.name === property);
  return Boolean(definition && matchesRobloxPropertyType(definition.type, value));
}
export function createDesignToken(document: UiDocument, token: UiDesignToken): UiDocument {
  if ((document.tokens ?? []).some((item) => item.id === token.id)) return document;
  return { ...document, tokens: [...(document.tokens ?? []), token] };
}
export function bindDesignToken(document: UiDocument, nodeId: string, property: string, tokenId: string): UiDocument {
  const node = findNode(document.root, nodeId);
  const token = document.tokens?.find((item) => item.id === tokenId);
  if (!node || !token || !propertySupported(node, property, token.value)) return document;
  return updateNode(document, nodeId, (current) => ({
    ...current,
    properties: { ...current.properties, [property]: token.value },
    editorData: { ...current.editorData, tokenBindings: { ...current.editorData?.tokenBindings, [property]: tokenId } }
  }));
}
export function unbindDesignToken(document: UiDocument, nodeId: string, property: string): UiDocument {
  return updateNode(document, nodeId, (node) => {
    if (!node.editorData?.tokenBindings?.[property]) return node;
    const bindings = { ...node.editorData.tokenBindings };
    delete bindings[property];
    const editorData = { ...node.editorData, tokenBindings: Object.keys(bindings).length ? bindings : undefined };
    return { ...node, editorData };
  });
}
export function updateDesignToken(document: UiDocument, tokenId: string, value: RobloxPropertyValue): UiDocument {
  const current = document.tokens?.find((item) => item.id === tokenId);
  if (!current) return document;
  const supported = (node: UiNode): boolean =>
    Object.entries(node.editorData?.tokenBindings ?? {}).every(([property, id]) =>
      id !== tokenId || propertySupported(node, property, value)) && node.children.every(supported);
  if (!supported(document.root) || document.componentDefinitions?.some((definition) => definition.variants.some((variant) => !supported(variant.root)))) return document;
  const visit = (node: UiNode): UiNode => ({
    ...node,
    properties: Object.fromEntries(Object.entries(node.properties).map(([name, previous]) =>
      [name, node.editorData?.tokenBindings?.[name] === tokenId ? value : previous])),
    children: node.children.map(visit)
  });
  return {
    ...document,
    tokens: document.tokens?.map((token) => token.id === tokenId ? { ...token, value } : token),
    root: visit(document.root),
    componentDefinitions: document.componentDefinitions?.map((definition) => ({ ...definition,
      variants: definition.variants.map((variant) => ({ ...variant, root: visit(variant.root) })) }))
  };
}
export function deleteDesignToken(document: UiDocument, tokenId: string): UiDocument {
  const visit = (node: UiNode): UiNode => {
    const bindings = Object.fromEntries(Object.entries(node.editorData?.tokenBindings ?? {}).filter(([, id]) => id !== tokenId));
    return {
      ...node,
      editorData: node.editorData?.tokenBindings
        ? { ...node.editorData, tokenBindings: Object.keys(bindings).length ? bindings : undefined }
        : node.editorData,
      children: node.children.map(visit)
    };
  };
  return { ...document, tokens: document.tokens?.filter((token) => token.id !== tokenId), root: visit(document.root),
    componentDefinitions: document.componentDefinitions?.map((definition) => ({ ...definition,
      variants: definition.variants.map((variant) => ({ ...variant, root: visit(variant.root) })) })) };
}
