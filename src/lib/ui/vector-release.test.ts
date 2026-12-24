import { expect, it } from "vitest";
import { createDefaultDocument } from "./editor-document";
import { applyApiOperations } from "./api-operations";
import { releaseVectorOperation } from "./vector-boolean-operation";
import { UiDocumentSchema } from "./schema";

it("restaura as formas originais depois de desunir", () => {
  const shape = { kind: "polygon" as const, closed: true, fill: "#ffffff", stroke: "#000000", strokeWidth: 0,
    points: [{ x: 0.1, y: 0.1 }, { x: 0.8, y: 0.1 }, { x: 0.8, y: 0.8 }, { x: 0.1, y: 0.8 }] };
  const doc = applyApiOperations(createDefaultDocument(), [
    { op: "addNode", parentId: "screen-root", id: "a", className: "ImageLabel" },
    { op: "addNode", parentId: "screen-root", id: "b", className: "ImageLabel" },
    { op: "setVectorShape", nodeId: "a", vectorShape: shape },
    { op: "setVectorShape", nodeId: "b", vectorShape: shape },
    { op: "booleanVector", nodeId: "a", sourceId: "b", resultId: "result", mode: "union" }
  ], "2d");
  const restored = releaseVectorOperation(doc, "result");
  expect(restored.root.children.map(n => n.id)).toEqual(["a", "b"]);
  expect(restored.root.children.every(n => n.properties.Visible !== false)).toBe(true);
  expect(UiDocumentSchema.safeParse(restored).success).toBe(true);
});
