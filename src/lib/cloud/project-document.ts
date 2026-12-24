import { UiDocumentSchema, type UiDocument } from "@/lib/ui/schema";

// Keep headroom for PostgreSQL JSONB normalization and Data API request size.
export const MAX_CLOUD_DOCUMENT_BYTES = 12_000_000;

export function parseCloudDocument(input: unknown): UiDocument {
  const result = UiDocumentSchema.safeParse(input);
  if (!result.success) {
    throw new Error(result.error.issues[0]?.message || "Documento Roblox inválido.");
  }
  if (new TextEncoder().encode(JSON.stringify(result.data)).byteLength > MAX_CLOUD_DOCUMENT_BYTES) {
    throw new Error("Documento muito grande para salvar na nuvem (limite de 12 MB).");
  }
  return result.data;
}

export function cloudProjectPayload(input: unknown) {
  const document = parseCloudDocument(input);
  const name = document.name.trim();
  if (!name) throw new Error("Defina um nome para salvar o projeto.");
  return { name, document_json: document };
}
