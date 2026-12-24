import { describe, expect, it } from "vitest";
import { addChild, createDefaultDocument, createNodeForClass } from "./editor-document";
import { importCommunityUiDocument, isCommunityUiDocument, isCommunityUiImage } from "./community-ui";

describe("community UI import", () => {
  it("copies editable nodes with fresh IDs without changing the source", () => {
    const source = addChild(createDefaultDocument(), "screen-root", createNodeForClass("Frame", "source-frame"));
    const destination = createDefaultDocument();
    let id = 0;
    const result = importCommunityUiDocument(destination, source, () => "import-" + ++id);
    expect(result.selectedIds).toEqual(["import-1"]);
    expect(result.document.root.children[0].className).toBe("Frame");
    expect(source.root.children[0].id).toBe("source-frame");
    expect(destination.root.children).toHaveLength(0);
    expect(importCommunityUiDocument(result.document, source, () => "import-" + ++id).document.root.children).toHaveLength(2);
  });
  it("rejects invalid or empty documents and recognizes supported files", () => {
    expect(() => importCommunityUiDocument(createDefaultDocument(), { script: "bad" }, () => "id")).toThrow();
    expect(() => importCommunityUiDocument(createDefaultDocument(), createDefaultDocument(), () => "id")).toThrow();
    expect(isCommunityUiDocument("ui.JSON")).toBe(true);
    expect(isCommunityUiImage("icons/gem.webp")).toBe(true);
    expect(isCommunityUiImage("script.lua")).toBe(false);
  });
});
