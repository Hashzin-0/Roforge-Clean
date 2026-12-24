import { describe, expect, it } from "vitest";
import { createDefaultDocument, createNodeForClass } from "./editor-document";
import { canConvertFrameToVector, frameToVector } from "./graphy-conversion";
import { UiDocumentSchema } from "./schema";

describe("conversão Graphy", () => {
  it("preserva identidade, geometria e filhos de um Frame opaco", () => {
    const frame = createNodeForClass("Frame", "frame");
    frame.properties.BackgroundTransparency = 0;
    frame.children = [createNodeForClass("TextLabel", "text")];
    const vector = frameToVector(frame);
    expect(vector.id).toBe(frame.id);
    expect(vector.children).toEqual(frame.children);
    expect(vector.properties.Position).toEqual(frame.properties.Position);
    expect(vector.editorData?.vectorShape?.points).toHaveLength(4);
    const doc = createDefaultDocument();
    expect(UiDocumentSchema.safeParse({...doc,root:{...doc.root,children:[vector]}}).success).toBe(true);
  });
  it("não descarta transparência ou aparência personalizada", () => {
    const frame = createNodeForClass("Frame", "frame");
    frame.properties.BackgroundTransparency = .5;
    expect(canConvertFrameToVector(frame)).toBe(false);
    expect(frameToVector(frame)).toBe(frame);
  });
});
