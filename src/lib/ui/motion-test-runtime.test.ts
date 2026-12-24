import { describe, expect, it } from "vitest";
import { addChild, createDefaultDocument, createNodeForClass } from "./editor-document";
import { createPresetAction } from "./motion-presets";
import { advanceMotionTest, dispatchMotionTestEvent, motionTestSummary, newMotionTest } from "./motion-test-runtime";
import { moveVectorControl } from "./vector-control-edit";
import type { VectorShape } from "./schema";

function example() {
  const document = addChild(createDefaultDocument(), "screen-root", createNodeForClass("TextButton", "btn"));
  document.motion = [
    { nodeId: "btn", trigger: "Activated", property: "Rotation", value: 90, duration: 0.2 },
    { nodeId: "btn", trigger: "MouseEnter", property: "Scale", value: 1.2, duration: 0.2 },
    { nodeId: "btn", trigger: "MouseLeave", property: "Rotation", value: -15, duration: 0.2 },
    createPresetAction("btn", "magnetic")
  ];
  return document;
}
describe("interactive UI motion test", () => {
  it("only marks OK after the actual button click animation finishes", () => {
    const doc = example();
    const state = newMotionTest(doc, 0);
    expect(motionTestSummary(state.results)).toBe("pending");
    expect(state.results.get(0)?.status).toBe("pending");
    dispatchMotionTestEvent(state, doc.motion!, "btn", "Activated", 100);
    const middle = advanceMotionTest(doc, state, 200);
    expect(middle.get("btn")?.Rotation).toBeGreaterThan(0);
    expect(middle.get("btn")?.Rotation).toBeLessThan(90);
    expect(state.results.get(0)?.status).toBe("running");
    expect(advanceMotionTest(doc, state, 300).get("btn")?.Rotation).toBe(90);
    expect(state.results.get(0)?.status).toBe("ok");
    expect(motionTestSummary(state.results)).toBe("pending");
  });

  it("dispatches hover, leave and pointer effects individually, preserving other pending actions", () => {
    const doc = example();
    const state = newMotionTest(doc, 0);
    dispatchMotionTestEvent(state, doc.motion!, "btn", "MouseEnter", 20);
    advanceMotionTest(doc, state, 220);
    expect(state.results.get(1)?.status).toBe("ok");
    expect(state.results.get(2)?.status).toBe("pending");
    dispatchMotionTestEvent(state, doc.motion!, "btn", "MouseLeave", 230);
    advanceMotionTest(doc, state, 430);
    expect(state.results.get(2)?.status).toBe("ok");
    dispatchMotionTestEvent(state, doc.motion!, "btn", "PointerMove", 450, { x: 50, y: 10 });
    const effects = advanceMotionTest(doc, state, 600);
    expect(effects.get("btn")?.PositionX).toBeCloseTo(32.5);
    expect(state.results.get(3)?.status).toBe("ok");
    dispatchMotionTestEvent(state, doc.motion!, "btn", "Activated", 620);
    advanceMotionTest(doc, state, 830);
    expect(motionTestSummary(state.results)).toBe("ok");
  });

  it("stops hover effects when leaving and prioritizes the newest motion on a shared property", () => {
    const doc = example();
    doc.motion = [
      { nodeId: "btn", trigger: "MouseEnter", property: "Rotation", value: 40, duration: 0.2 },
      { nodeId: "btn", trigger: "Activated", property: "Rotation", value: 90, duration: 0.2 }
    ];
    const state = newMotionTest(doc, 0);
    dispatchMotionTestEvent(state, doc.motion, "btn", "MouseEnter", 10);
    advanceMotionTest(doc, state, 210);
    expect(state.results.get(0)?.status).toBe("ok");
    dispatchMotionTestEvent(state, doc.motion, "btn", "Activated", 300);
    const middle = advanceMotionTest(doc, state, 400).get("btn");
    expect(middle?.Rotation).toBeGreaterThan(0);
    expect(middle?.Rotation).toBeLessThan(90);
    expect(advanceMotionTest(doc, state, 500).get("btn")?.Rotation).toBe(90);
    dispatchMotionTestEvent(state, doc.motion, "btn", "MouseLeave", 520);
    expect(state.runs.has(0)).toBe(false);
    expect(state.results.get(0)?.status).toBe("ok");
  });

  it("does not pass an untested pointer effect merely because the pointer left", () => {
    const doc = example();
    const state = newMotionTest(doc, 0);
    dispatchMotionTestEvent(state, doc.motion!, "btn", "MouseLeave", 100);
    advanceMotionTest(doc, state, 400);
    expect(state.results.get(3)?.status).toBe("pending");
    expect(state.runs.has(3)).toBe(false);
  });

  it("does not report success for missing targets, invalid output or an empty test", () => {
    const doc = example();
    const state = newMotionTest(doc, 0);
    dispatchMotionTestEvent(state, doc.motion!, "btn", "Activated", 0);
    doc.motion![0].nodeId = "not-found";
    advanceMotionTest(doc, state, 500);
    expect(state.results.get(0)?.status).toBe("error");
    expect(motionTestSummary(state.results)).toBe("error");
    expect(motionTestSummary(new Map())).toBe("empty");
  });

  it("restarts a repeated click motion instead of falsely keeping the previous completion", () => {
    const doc = example();
    const state = newMotionTest(doc, 0);
    dispatchMotionTestEvent(state, doc.motion!, "btn", "Activated", 0);
    advanceMotionTest(doc, state, 210);
    expect(state.results.get(0)?.status).toBe("ok");
    dispatchMotionTestEvent(state, doc.motion!, "btn", "Activated", 250);
    expect(state.results.get(0)?.status).toBe("running");
    expect(advanceMotionTest(doc, state, 300).get("btn")?.Rotation).toBeGreaterThanOrEqual(0);
  });
});

const shape: VectorShape = {
  kind: "path",
  closed: true,
  fill: "#ffffff",
  stroke: "#000000",
  strokeWidth: 1,
  points: [
    { x: 0.2, y: 0.2, inHandle: { x: 0.1, y: 0.1 }, outHandle: { x: 0.3, y: 0.3 } },
    { x: 0.8, y: 0.2 },
    { x: 0.8, y: 0.8 },
    { x: 0.2, y: 0.8 }
  ]
};
describe("independent vertex editing", () => {
  it("moves only the requested vertex and its own Bézier handles", () => {
    const updated = moveVectorControl(shape, 0, "vertex", { x: 0.4, y: 0.45 });
    expect(updated.points[0].x).toBeCloseTo(0.4);
    expect(updated.points[0].y).toBeCloseTo(0.45);
    expect(updated.points[0].inHandle?.x).toBeCloseTo(0.3);
    expect(updated.points[0].inHandle?.y).toBeCloseTo(0.35);
    expect(updated.points[0].outHandle?.x).toBeCloseTo(0.5);
    expect(updated.points[0].outHandle?.y).toBeCloseTo(0.55);
    expect(updated.points.slice(1)).toEqual(shape.points.slice(1));
    expect(shape.points[0].x).toBe(0.2);
    const second = moveVectorControl(updated, 2, "vertex", { x: 0.65, y: 0.7 });
    expect(second.points[0]).toEqual(updated.points[0]);
    expect(second.points[1]).toEqual(updated.points[1]);
    expect(second.points[3]).toEqual(updated.points[3]);
  });
  it("lets a single Bézier handle move independently without dragging the anchor", () => {
    const moved = moveVectorControl(shape, 0, "inHandle", { x: 0.05, y: 0.32 });
    expect(moved.points[0].x).toBe(0.2);
    expect(moved.points[0].outHandle).toEqual(shape.points[0].outHandle);
    expect(moved.points[0].inHandle).toEqual({ x: 0.05, y: 0.32 });
    expect(moved.points.slice(1)).toEqual(shape.points.slice(1));
  });
  it("clamps only the moved point and refuses non-finite coordinates", () => {
    const moved = moveVectorControl(shape, 1, "vertex", { x: 4, y: -1 });
    expect(moved.points[1]).toEqual({ x: 1, y: 0 });
    expect(moved.points[0]).toEqual(shape.points[0]);
    expect(moveVectorControl(shape, 0, "vertex", { x: NaN, y: 0.5 })).toBe(shape);
  });
});
