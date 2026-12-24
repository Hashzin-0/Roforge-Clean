import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { createDefaultDocument } from "@/lib/ui/editor-document";
import { POST } from "./route";

function req(body: unknown) {
  return new NextRequest("http://localhost/api/v2/ui/operations", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
  });
}
describe("POST /api/v2/ui/operations", () => {
  it("aceita um lote de criação + transformação de propriedades", async () => {
    const response = await POST(req({
      document: createDefaultDocument(),
      operations: [
        { op: "addNode", parentId: "screen-root", id: "panel", className: "Frame" },
        { op: "setProperty", nodeId: "panel", property: "Visible", value: false }
      ]
    }));
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.data.root.children[0].properties.Visible).toBe(false);
    expect(payload.meta.operationsApplied).toBe(2);
  });
  it("retorna erro estruturado, sem documento parcial", async () => {
    const response = await POST(req({
      document: createDefaultDocument(),
      operations: [
        { op: "addNode", parentId: "screen-root", id: "panel", className: "Frame" },
        { op: "removeNode", nodeId: "screen-root" }
      ]
    }));
    expect(response.status).toBe(422);
    const payload = await response.json();
    expect(payload).not.toHaveProperty("data");
    expect(payload.error.details.operationIndex).toBe(1);
  });
  it("rejeita payloads com profundidade excessiva", async () => {
    let data: unknown = "x";
    for (let i = 0; i < 55; i++) data = [data];
    const response = await POST(req(data));
    expect(response.status).toBe(413);
  });
});
