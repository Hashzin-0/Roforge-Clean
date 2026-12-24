import { describe, it, expect } from "vitest";
import { remapMotionActions } from "./motion-clipboard";
import { createNodeForClass } from "./editor-document";
import type { UiMotionAction } from "./schema";

describe("Motion clipboard", () => {
  it("clones actions of nested children with their new IDs", () => {
    const original = createNodeForClass("Frame", "frame-1");
    original.children = [createNodeForClass("TextButton", "button-1")];
    const clone = createNodeForClass("Frame", "frame-2");
    clone.children = [createNodeForClass("TextButton", "button-2")];
    const actions: UiMotionAction[] = [
      { nodeId: "button-1", trigger: "Activated", property: "Rotation", value: 12, duration: 0.2, soundId: "123" },
      { nodeId: "outside", trigger: "MouseEnter", property: "Rotation", value: 2, duration: 0.2 }
    ];
    expect(remapMotionActions([original], [clone], actions)).toEqual([{ ...actions[0], nodeId: "button-2" }]);
  });
});
