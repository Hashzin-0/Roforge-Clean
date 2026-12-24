import type { UiDocument, UiMotionAction, UiNode } from "./schema";
import { motionSourceValue, motionValuesAtTime, type MotionPointer, type MotionPreviewValue } from "./motion-engine";

export type TestMotionEvent = UiMotionAction["trigger"];
export type TestMotionStatus = "pending" | "running" | "ok" | "error";
export type TestMotionResult = { status: TestMotionStatus; message?: string };
export type TestMotionRun = {
  index: number;
  startedAt: number;
  pointer: MotionPointer;
  completed: boolean;
};
export type TestMotionState = {
  runs: Map<number, TestMotionRun>;
  results: Map<number, TestMotionResult>;
};
export function newMotionTest(document: UiDocument, now: number): TestMotionState {
  const state: TestMotionState = {
    runs: new Map(), results: new Map((document.motion ?? []).map((_, index) => [index, { status: "pending" }]))
  };
  for (const [index, action] of (document.motion ?? []).entries()) {
    if (action.trigger === "Auto") startMotionTestAction(state, index, now);
  }
  return state;
}
export function startMotionTestAction(state: TestMotionState, index: number, now: number,
  pointer: MotionPointer = { x: 0, y: 0 }): void {
  if (!state.results.has(index)) return;
  state.runs.set(index, { index, startedAt: now, pointer, completed: false });
  state.results.set(index, { status: "running" });
}
export function dispatchMotionTestEvent(state: TestMotionState, actions: UiMotionAction[],
  nodeId: string, trigger: TestMotionEvent, now: number, pointer: MotionPointer = { x: 0, y: 0 }): void {
  actions.forEach((action, index) => {
    if (trigger === "MouseLeave" && action.nodeId === nodeId && action.trigger === "MouseEnter") {
      state.runs.delete(index);
      if (state.results.get(index)?.status === "running") state.results.set(index, { status: "pending" });
    }
    if (trigger === "MouseLeave" && action.nodeId === nodeId && action.trigger === "PointerMove") {
      const run = state.runs.get(index);
      if (run) run.pointer = { x: 0, y: 0 };
    }
    if (action.nodeId !== nodeId || action.trigger !== trigger) return;
    if (trigger === "PointerMove" && state.runs.has(index)) {
      state.runs.get(index)!.pointer = pointer;
      return;
    }
    startMotionTestAction(state, index, now, pointer);
  });
}
export function motionTestSummary(results: Map<number, TestMotionResult>): "empty" | "pending" | "error" | "ok" {
  if (!results.size) return "empty";
  if ([...results.values()].some((result) => result.status === "error")) return "error";
  if ([...results.values()].every((result) => result.status === "ok")) return "ok";
  return "pending";
}
function flatten(node: UiNode, index: Map<string, UiNode>): void {
  index.set(node.id, node);
  node.children.forEach((child) => flatten(child, index));
}
function isValid(values: MotionPreviewValue): boolean {
  return Object.values(values).every((value) => typeof value === "number" && Number.isFinite(value));
}
/**
 * Evaluates all active motions on a single clock. Never changes the saved UI document.
 * A repeating effect passes after its first complete cycle but remains active visually.
 * Errors are recorded instead of pretending an animation ran successfully.
 */
export function advanceMotionTest(document: UiDocument, state: TestMotionState, now: number,
  reducedMotion = false): Map<string, MotionPreviewValue> {
  const nodes = new Map<string, UiNode>();
  flatten(document.root, nodes);
  document.spatialParts?.forEach((part) => part.nodes.forEach((node) => flatten(node, nodes)));
  const overrides = new Map<string, MotionPreviewValue>();
  const priorities = new Map<string, Map<string, { startedAt: number; index: number }>>();
  for (const [index, run] of state.runs) {
    const action = document.motion?.[index];
    const node = action ? nodes.get(action.nodeId) : undefined;
    if (!action || !node) {
      state.results.set(index, { status: "error", message: "Elemento ou ação não encontrado." });
      state.runs.delete(index);
      continue;
    }
    try {
      const delay = Math.max(0, action.delay ?? 0) * 1000;
      const elapsed = now - run.startedAt - delay;
      if (elapsed < 0) continue;
      const duration = Math.max(1, action.duration * 1000);
      const cycles = elapsed / duration;
      const continuous = action.mode === "pointer";
      const repeated = action.repeat === true || continuous;
      const progress = reducedMotion ? 1 : repeated ? cycles % 1 : Math.min(1, cycles);
      const value = motionValuesAtTime(action, progress, motionSourceValue(node, action.property), run.pointer);
      if (!isValid(value)) throw new Error("A animação produziu valores inválidos.");
      const previous = overrides.get(action.nodeId) ?? {};
      const winners = priorities.get(action.nodeId) ?? new Map<string, { startedAt: number; index: number }>();
      for (const [property, channelValue] of Object.entries(value)) {
        const winner = winners.get(property);
        if (!winner || run.startedAt > winner.startedAt || (run.startedAt === winner.startedAt && index > winner.index)) {
          Object.assign(previous, { [property]: channelValue });
          winners.set(property, { startedAt: run.startedAt, index });
        }
      }
      priorities.set(action.nodeId, winners);
      overrides.set(action.nodeId, previous);
      if (reducedMotion || cycles >= 1 || (continuous && elapsed >= 100)) {
        state.results.set(index, { status: "ok" });
        run.completed = true;
      }
      if (!repeated && (reducedMotion || cycles >= 1)) {
        // Keep the final visual state until test mode is reset or retriggered.
        run.completed = true;
      }
    } catch (error) {
      state.results.set(index, { status: "error", message: error instanceof Error ? error.message : "Falha de execução." });
      state.runs.delete(index);
    }
  }
  return overrides;
}
