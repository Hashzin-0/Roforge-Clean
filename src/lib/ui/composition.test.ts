import { describe, expect, it } from "vitest";
import { alignNodes, distributeNodes } from "./composition";
import { addChild, createDefaultDocument, createNodeForClass, findNode } from "./editor-document";
import { UiDocumentSchema } from "./schema";

function setup() {
  let doc = createDefaultDocument();
  for (const [id, pos] of [["a", 0.2], ["b", 0.5], ["c", 0.8]] as const) {
    const node = createNodeForClass("Frame", id);
    node.properties.Position = { type: "UDim2", x: { scale: pos, offset: 0 }, y: { scale: 0.5, offset: 0 } };
    node.properties.Size = { type: "UDim2", x: { scale: 0.1, offset: 0 }, y: { scale: 0.2, offset: 0 } };
    doc = addChild(doc, doc.root.id, node);
  }
  return doc;
}
describe("composition", () => {
  it("aligns sibling positions while keeping size and offsets", () => {
    const doc = setup();
    const next = alignNodes(doc, ["a", "b", "c"], "left");
    expect(findNode(next.root, "b")?.properties.Position).toEqual(findNode(next.root, "a")?.properties.Position);
    expect(findNode(next.root, "c")?.properties.Position).toEqual(findNode(next.root, "a")?.properties.Position);
    expect(UiDocumentSchema.safeParse(next).success).toBe(true);
  });
  it("distributes objects and applies user-supplied spacing", () => {
    const doc = setup();
    const spaced = distributeNodes(doc, ["a", "b", "c"], "horizontal", 16);
    const a = findNode(spaced.root, "a")?.properties.Position;
    const b = findNode(spaced.root, "b")?.properties.Position;
    expect(a && typeof a === "object" && a.type === "UDim2" && b && typeof b === "object" && b.type === "UDim2").toBe(true);
    expect(UiDocumentSchema.safeParse(spaced).success).toBe(true);
    expect(distributeNodes(doc, ["a", "b"], "horizontal")).toBe(doc);
    expect(distributeNodes(doc, ["a", "b"], "horizontal", -2)).toBe(doc);
  });
  it("ignores mixed parents to avoid corrupting relative layouts", () => {
    let doc = setup();
    const nested = createNodeForClass("Frame", "nested");
    doc = addChild(doc, "a", nested);
    expect(alignNodes(doc, ["a", "nested"], "left")).toBe(doc);
  });
});
