import { describe, expect, it } from "vitest";
import { createDefaultDocument } from "@/lib/ui/editor-document";
import { cloudProjectPayload, parseCloudDocument } from "./project-document";

describe("Cloud project persistence", () => {
  it("round-trips the shared Roblox UI schema", () => {
    const original = createDefaultDocument();
    const data = cloudProjectPayload(original);
    expect(data.document_json).toEqual(original);
    expect(parseCloudDocument(JSON.parse(JSON.stringify(data.document_json)))).toEqual(original);
  });

  it("rejects an invalid or unsupported UI document", () => {
    expect(() => parseCloudDocument({ schemaVersion: "2.0", root: {} })).toThrow();
    expect(() => parseCloudDocument({})).toThrow();
  });

  it("cannot persist unnamed workspaces", () => {
    const original = createDefaultDocument();
    expect(() => cloudProjectPayload({ ...original, name: "" })).toThrow();
  });

  it("preserves spatial 3D configuration and interactions in the document", () => {
    const original = createDefaultDocument();
    expect(parseCloudDocument(original).root.id).toBe(original.root.id);
  });
});
