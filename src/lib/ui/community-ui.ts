import { cloneNodeWithFreshIds, addChild } from "./editor-document";
import { remapMotionActions } from "./motion-clipboard";
import { remapUiInteractions } from "./game-ui-interactions";
import { UiDocumentSchema, type UiDocument } from "./schema";

export const COMMUNITY_UI_MAX_BYTES = 8 * 1024 * 1024;
export const isCommunityUiImage = (path: string) => /\.(png|jpe?g|webp|gif|avif)$/i.test(path);
export const isCommunityUiDocument = (path: string) => /\.json$/i.test(path);

// Only validated, editable document data is copied. No scripts are executed.
export function importCommunityUiDocument(destination: UiDocument, input: unknown, createId: () => string): {
  document: UiDocument; selectedIds: string[];
} {
  const parsed = UiDocumentSchema.safeParse(input);
  if (!parsed.success) throw new Error("O JSON não é um documento de interface Roforge válido.");
  const source = parsed.data;
  if (!source.root.children.length) throw new Error("Esta interface não contém elementos para importar.");
  const originals = source.root.children;
  const copies = originals.map(node => cloneNodeWithFreshIds(node, createId));
  let next = destination;
  for (const node of copies) next = addChild(next, destination.root.id, node);
  next = { ...next,
    motion: [...(next.motion ?? []), ...remapMotionActions(originals, copies, source.motion ?? [])],
    interactions: [...(next.interactions ?? []), ...remapUiInteractions(originals, copies, source.interactions ?? [])]
  };
  const validated = UiDocumentSchema.safeParse(next);
  if (!validated.success) throw new Error("A interface ultrapassa os limites do documento ou contém propriedades incompatíveis.");
  return { document: validated.data, selectedIds: copies.map(node => node.id) };
}

export async function readCommunityUiFile(url: string, path: string): Promise<File> {
  if (!/^https:\/\//i.test(url)) throw new Error("URL de arquivo inválida.");
  const response = await fetch(url, { credentials: "omit" });
  if (!response.ok || !response.body) throw new Error("Não foi possível baixar o arquivo.");
  if (Number(response.headers.get("content-length") || 0) > COMMUNITY_UI_MAX_BYTES) {
    await response.body.cancel();
    throw new Error("O arquivo excede 8 MB.");
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > COMMUNITY_UI_MAX_BYTES) throw new Error("O arquivo excede 8 MB.");
      chunks.push(new Uint8Array(value));
    }
  } finally { await reader.cancel().catch(() => {}); }
  return new File(chunks, path.split("/").pop() || "interface");
}
