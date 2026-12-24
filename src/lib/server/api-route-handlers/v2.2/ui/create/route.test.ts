import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
describe("POST /api/v2.2/ui/create", () => {
  it("cria documento espacial a partir de name", async () => {
    const response = await POST(new NextRequest("http://localhost/api/v2.2/ui/create", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Hologram" })
    }));
    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.data.spatial3d.partName).toBe("PanelPart");
    expect(json.data.root.className).toBe("ScreenGui");
  });
});
