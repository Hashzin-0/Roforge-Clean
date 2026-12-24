import { z } from "zod";
import { UiComponentDefinitionSchema, UiDesignTokenSchema, UiDocumentSchema } from "./schema";
import type { UiDocument, UiNode } from "./schema";

// Portable JSON never carries executable scripts. Import is validated before
// merging; collisions are remapped, and the destination document remains intact.
const PortableLibrarySchema = z.object({
  format: z.literal("Roforge-ComponentLibrary-v1"),
  tokens: z.array(UiDesignTokenSchema).max(100),
  components: z.array(UiComponentDefinitionSchema).max(25)
}).strict();

export function exportPortableLibrary(document: UiDocument): string {
  return JSON.stringify({
    format: "Roforge-ComponentLibrary-v1",
    tokens: document.tokens ?? [],
    components: document.componentDefinitions ?? []
  }, null, 2);
}

export function importPortableLibrary(document: UiDocument, input: unknown, createId: () => string): UiDocument {
  const parsed = PortableLibrarySchema.safeParse(input);
  if (!parsed.success) throw new Error("Biblioteca incompatível ou inválida: " + parsed.error.issues[0]?.message);
  const library = parsed.data;
  if ((document.tokens?.length ?? 0) + library.tokens.length > 100 ||
      (document.componentDefinitions?.length ?? 0) + library.components.length > 25) {
    throw new Error("Biblioteca ultrapassa o limite de componentes ou tokens do documento.");
  }
  const usedTokens = new Set((document.tokens ?? []).map((token) => token.id));
  const usedDefinitions = new Set((document.componentDefinitions ?? []).map((definition) => definition.id));
  const unique = (used: Set<string>, id: string): string => {
    if (!used.has(id)) { used.add(id); return id; }
    for (let index = 0; index < 100; index++) {
      const candidate = createId();
      if (candidate.length > 0 && candidate.length <= 100 && !used.has(candidate)) {
        used.add(candidate);
        return candidate;
      }
    }
    throw new Error("Não foi possível atribuir identificadores únicos à biblioteca.");
  };
  const tokenIds = new Map(library.tokens.map((token) => [token.id, unique(usedTokens, token.id)]));
  const componentIds = new Map(library.components.map((definition) => [definition.id, unique(usedDefinitions, definition.id)]));
  const remapNode = (node: UiNode): UiNode => {
    const bindings = node.editorData?.tokenBindings;
    const componentRef = node.editorData?.componentRef;
    return {
      ...node,
      editorData: node.editorData ? {
        ...node.editorData,
        ...(bindings ? { tokenBindings: Object.fromEntries(Object.entries(bindings)
          .map(([property, tokenId]) => [property, tokenIds.get(tokenId) ?? tokenId])) } : {}),
        ...(componentRef ? { componentRef: { ...componentRef,
          definitionId: componentIds.get(componentRef.definitionId) ?? componentRef.definitionId } } : {})
      } : undefined,
      children: node.children.map(remapNode)
    };
  };
  const next: UiDocument = {
    ...document,
    tokens: [...(document.tokens ?? []), ...library.tokens.map((token) => ({ ...token, id: tokenIds.get(token.id)! }))],
    componentDefinitions: [...(document.componentDefinitions ?? []),
      ...library.components.map((definition) => ({
        ...definition, id: componentIds.get(definition.id)!,
        variants: definition.variants.map((variant) => ({ ...variant, root: remapNode(variant.root) }))
      }))]
  };
  const result = UiDocumentSchema.safeParse(next);
  if (!result.success) throw new Error("Biblioteca não é compatível com o documento: " + result.error.issues[0]?.message);
  return result.data;
}
